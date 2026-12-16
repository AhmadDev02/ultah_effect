import { useCallback, useEffect, useRef, useState } from 'react';
import { BirthdayAudioPlayer } from './audio/birthdayChime';
import {
  IconCandle,
  IconChevron,
  IconEdit,
  IconGift,
  IconLink,
  IconMessage,
  IconMusic,
  IconPause,
  IconPlay,
  IconReset,
  IconStar,
} from './components/Icons';
import {
  CustomizeModal,
  StoryModal,
  WishModal,
  type StoryModalKind,
} from './components/Modals';
import {
  buildShareUrl,
  readConfigFromUrl,
  type BirthdayConfig,
} from './config/birthday';
import {
  mountBirthdayGameWorld,
  type BirthdayGameController,
  type GameProgressState,
  type StationId,
} from './three/birthdayGameWorld';

const INITIAL_PROGRESS: GameProgressState = {
  starsCollected: 0,
  totalStars: 5,
  giftOpened: false,
  guideTalked: false,
  candleBlown: false,
  nearbyStation: null,
  completed: false,
  playerPos: { x: 0, y: 0, z: 5.8 },
};

const STATION_PROMPTS: Record<StationId, string> = {
  guide: 'Bicara dengan Kelinci Biru (E)',
  gift: 'Buka Kotak Kado Biru (E)',
  cake: 'Tiup Lilin Kue Ulang Tahun (E)',
};

export function App() {
  const [config, setConfig] = useState<BirthdayConfig>(() =>
    readConfigFromUrl(window.location.search)
  );
  const [progress, setProgress] = useState<GameProgressState>(INITIAL_PROGRESS);
  const [storyModal, setStoryModal] = useState<StoryModalKind>(null);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string>(
    'Jelajahi pulau biru, kumpulkan 5 bintang, buka kado, dan tiup lilin kue!'
  );
  const [webglError, setWebglError] = useState<string | null>(null);
  const [motionPaused, setMotionPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<BirthdayGameController | null>(null);
  const audioRef = useRef<BirthdayAudioPlayer | null>(null);

  useEffect(() => {
    const player = new BirthdayAudioPlayer();
    audioRef.current = player;
    return () => {
      player.dispose();
    };
  }, []);

  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    try {
      const controller = mountBirthdayGameWorld(
        container,
        config.headline,
        config.to,
        motionPaused,
        {
          onProgressChange: (next) => {
            setProgress(next);
          },
          onStationTriggered: (station) => {
            if (station === 'cake') {
              audioRef.current?.playVictory();
              setStatusBanner('Selamat ulang tahun! Lilin ditiup dan perayaan terbuka.');
            } else if (station === 'gift') {
              audioRef.current?.playSparkle();
              setStatusBanner('Kado biru berhasil dibuka!');
            } else {
              audioRef.current?.playCollect();
            }
            setStoryModal(station);
          },
          onStarCollected: (collected, total) => {
            audioRef.current?.playCollect();
            setStatusBanner(
              collected === total
                ? `Semua ${total} bintang terkumpul! Menuju kue di plaza utara.`
                : `Bintang terkumpul: ${collected} dari ${total}.`
            );
          },
          onJump: () => {
            audioRef.current?.playJump();
          },
          onBounce: () => {
            audioRef.current?.playBounce();
          },
        }
      );
      gameRef.current = controller;
      setWebglError(null);

      // Expose read-only game state for automated testing
      (window as unknown as { __ULTAH_GAME__?: BirthdayGameController }).__ULTAH_GAME__ =
        controller;

      return () => {
        delete (window as unknown as { __ULTAH_GAME__?: BirthdayGameController }).__ULTAH_GAME__;
        controller.dispose();
        gameRef.current = null;
      };
    } catch {
      setWebglError(
        'Game 3D WebGL tidak dapat dimuat di browser ini. Anda tetap dapat membaca kartu ucapan dan menulis harapan lewat tombol di atas.'
      );
    }
    // Mount game engine once; config & pause sync via effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    gameRef.current?.setMotionPaused(motionPaused);
  }, [motionPaused]);

  useEffect(() => {
    gameRef.current?.updateSignText(config.headline, config.to);
  }, [config.headline, config.to]);

  const handleToggleMusic = useCallback(() => {
    const player = audioRef.current;
    if (!player) return;

    if (musicPlaying) {
      player.stopMusic();
      setMusicPlaying(false);
      setStatusBanner('Musik latar dihentikan.');
    } else {
      const started = player.playMelody(() => {
        setMusicPlaying(false);
      });
      if (started) {
        setMusicPlaying(true);
        setStatusBanner('Memutar melodi ulang tahun.');
      } else {
        setStatusBanner('Browser tidak mendukung audio Web Audio API.');
      }
    }
  }, [musicPlaying]);

  const handleRestartGame = useCallback(() => {
    gameRef.current?.resetGame();
    setStatusBanner('Petualangan diulang dari titik awal.');
  }, []);

  const handleSaveConfig = useCallback((next: BirthdayConfig) => {
    setConfig(next);
    const nextUrl = buildShareUrl(window.location.origin, window.location.pathname, next);
    window.history.replaceState(null, '', nextUrl);
    document.title = `${next.headline} | Game Ultah 3D`;
    setStatusBanner('Papan monumen 3D dan link ucapan diperbarui.');
  }, []);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = buildShareUrl(window.location.origin, window.location.pathname, config);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusBanner('Link game ulang tahun berhasil disalin.');
    } catch {
      setStatusBanner(`Salin link dari address bar: ${shareUrl}`);
    }
  }, [config]);

  const setMoveDir = (x: number, z: number) => {
    gameRef.current?.setVirtualInput(x, z);
  };

  return (
    <div className="app-shell">
      <a href="#game-arena" className="skip-link">
        Langsung ke arena game 3D
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a href="#game-arena" className="brand-mark">
            <span className="brand-icon">
              <IconGift />
            </span>
            <span>
              Ultah Quest 3D · <span className="brand-badge">{config.headline}</span>
            </span>
          </a>

          <nav className="header-actions" aria-label="Menu kartu ucapan dan bagikan">
            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => setStoryModal('card')}
            >
              <IconGift />
              <span>Kartu Ucapan</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => setWishModalOpen(true)}
            >
              <IconMessage />
              <span>Papan Harapan</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => setCustomizeOpen(true)}
            >
              <IconEdit />
              <span>Sesuaikan</span>
            </button>

            <button
              type="button"
              className="btn btn-primary btn-compact"
              onClick={handleCopyShareLink}
            >
              <IconLink />
              <span>Salin Link</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="game-arena" className="game-main">
        <h1 className="sr-only">
          Game Petualangan Ulang Tahun 3D: {config.headline}
        </h1>

        <section className="hud-strip" aria-label="Status misi permainan">
          <div className="quest-pills">
            <div className="quest-pill quest-pill-amber">
              <IconStar />
              <span>
                Bintang: {progress.starsCollected}/{progress.totalStars}
              </span>
            </div>
            <div className="quest-pill">
              <IconGift />
              <span>Kado: {progress.giftOpened ? 'Terbuka' : 'Terkunci'}</span>
            </div>
            <div className="quest-pill">
              <IconCandle />
              <span>Lilin: {progress.candleBlown ? 'Sudah Ditiup' : 'Menyala'}</span>
            </div>
          </div>

          <div className="hud-utility-actions">
            <button
              type="button"
              className="btn btn-secondary btn-compact"
              onClick={handleToggleMusic}
              aria-pressed={musicPlaying}
            >
              <IconMusic />
              <span>{musicPlaying ? 'Stop Musik' : 'Musik'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => setMotionPaused((p) => !p)}
              aria-pressed={motionPaused}
            >
              {motionPaused ? <IconPlay /> : <IconPause />}
              <span>{motionPaused ? 'Lanjut Gerak' : 'Jeda Gerak'}</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => gameRef.current?.resetCamera()}
            >
              <IconReset />
              <span>Reset Kamera</span>
            </button>

            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={handleRestartGame}
            >
              <span>Ulangi Game</span>
            </button>
          </div>
        </section>

        <section className="game-viewport-card" aria-label="Arena game 3D interaktif">
          <div
            ref={stageRef}
            className="game-canvas-host"
            role="application"
            aria-label="Dunia game 3D Pulau Ulang Tahun Biru. Gunakan tombol WASD atau panah untuk bergerak, Spasi untuk melompat, dan E untuk berinteraksi."
          >
            {webglError && (
              <div className="stage-fallback" role="status">
                <p>{webglError}</p>
              </div>
            )}
          </div>

          {progress.nearbyStation && (
            <div className="interact-banner">
              <button
                type="button"
                className="btn btn-accent interact-btn"
                onClick={() => gameRef.current?.triggerInteract()}
              >
                {STATION_PROMPTS[progress.nearbyStation]}
              </button>
            </div>
          )}
        </section>

        <section className="controls-deck" aria-label="Kontrol permainan dan status">
          <div className="dpad-group" role="group" aria-label="Arah gerak karakter">
            <div className="dpad-spacer" aria-hidden="true" />
            <button
              type="button"
              className="btn btn-secondary dpad-btn"
              aria-label="Maju"
              onPointerDown={() => setMoveDir(0, -1)}
              onPointerUp={() => setMoveDir(0, 0)}
              onPointerLeave={() => setMoveDir(0, 0)}
              onPointerCancel={() => setMoveDir(0, 0)}
            >
              <IconChevron dir="up" />
            </button>
            <div className="dpad-spacer" aria-hidden="true" />

            <button
              type="button"
              className="btn btn-secondary dpad-btn"
              aria-label="Belok kiri"
              onPointerDown={() => setMoveDir(-1, 0)}
              onPointerUp={() => setMoveDir(0, 0)}
              onPointerLeave={() => setMoveDir(0, 0)}
              onPointerCancel={() => setMoveDir(0, 0)}
            >
              <IconChevron dir="left" />
            </button>
            <button
              type="button"
              className="btn btn-secondary dpad-btn"
              aria-label="Mundur"
              onPointerDown={() => setMoveDir(0, 1)}
              onPointerUp={() => setMoveDir(0, 0)}
              onPointerLeave={() => setMoveDir(0, 0)}
              onPointerCancel={() => setMoveDir(0, 0)}
            >
              <IconChevron dir="down" />
            </button>
            <button
              type="button"
              className="btn btn-secondary dpad-btn"
              aria-label="Belok kanan"
              onPointerDown={() => setMoveDir(1, 0)}
              onPointerUp={() => setMoveDir(0, 0)}
              onPointerLeave={() => setMoveDir(0, 0)}
              onPointerCancel={() => setMoveDir(0, 0)}
            >
              <IconChevron dir="right" />
            </button>
          </div>

          <div className="deck-status-area">
            <div className="status-banner" role="status" aria-live="polite">
              {statusBanner}
            </div>
            <p className="controls-help">
              Keyboard: WASD atau tombol panah untuk jalan, Spasi untuk lompat, E untuk interaksi, dan seret layar 3D untuk memutar sudut kamera.
            </p>
          </div>

          <div className="action-pad">
            <button
              type="button"
              className="btn btn-primary action-pad-btn"
              onClick={() => gameRef.current?.triggerJump()}
            >
              Lompat (Spasi)
            </button>
            <button
              type="button"
              className="btn btn-accent action-pad-btn"
              disabled={!progress.nearbyStation}
              onClick={() => gameRef.current?.triggerInteract()}
            >
              {progress.nearbyStation ? 'Buka Aksi (E)' : 'Dekati Objek'}
            </button>
          </div>
        </section>
      </main>

      <StoryModal
        kind={storyModal}
        config={config}
        progress={progress}
        onOpenWishes={() => setWishModalOpen(true)}
        onRestartGame={handleRestartGame}
        onClose={() => setStoryModal(null)}
      />

      <WishModal
        isOpen={wishModalOpen}
        onClose={() => setWishModalOpen(false)}
      />

      <CustomizeModal
        isOpen={customizeOpen}
        config={config}
        onSave={handleSaveConfig}
        onClose={() => setCustomizeOpen(false)}
      />
    </div>
  );
}

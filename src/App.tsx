import { useCallback, useEffect, useRef, useState } from 'react';
import { BirthdayAudioPlayer } from './audio/birthdayChime';
import { BirthdayStage3D } from './components/BirthdayStage3D';
import {
  IconCandle,
  IconEdit,
  IconGift,
  IconLink,
  IconMusic,
  IconWave,
} from './components/Icons';
import { CustomizeModal, GiftMessageModal } from './components/Modals';
import { WishBoard } from './components/WishBoard';
import {
  buildShareUrl,
  readConfigFromUrl,
  type BirthdayConfig,
} from './config/birthday';
import type { InteractiveTarget } from './three/buildBirthdayScene';

export function App() {
  const [config, setConfig] = useState<BirthdayConfig>(() =>
    readConfigFromUrl(window.location.search)
  );
  const [candleLit, setCandleLit] = useState(true);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [waveCount, setWaveCount] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [motionPaused, setMotionPaused] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const audioRef = useRef<BirthdayAudioPlayer | null>(null);

  useEffect(() => {
    const player = new BirthdayAudioPlayer();
    audioRef.current = player;
    return () => {
      player.dispose();
    };
  }, []);

  const handleToggleGift = useCallback(() => {
    setGiftOpen((prev) => {
      const next = !prev;
      if (next) {
        audioRef.current?.playSparkle();
        setGiftModalOpen(true);
        setStatusMessage('Kado dibuka. Kartu ucapan siap dibaca.');
      } else {
        setStatusMessage('Kado ditutup kembali.');
      }
      return next;
    });
  }, []);

  const handleToggleCandle = useCallback(() => {
    setCandleLit((prev) => {
      const next = !prev;
      if (!next) {
        audioRef.current?.playSparkle();
        setWaveCount((c) => c + 1);
        setStatusMessage('Lilin ditiup! Selamat ulang tahun.');
      } else {
        setStatusMessage('Lilin dinyalakan kembali.');
      }
      return next;
    });
  }, []);

  const handleWave = useCallback(() => {
    setWaveCount((c) => c + 1);
    setStatusMessage('Karakter 3D melambaikan tangan.');
  }, []);

  const handleToggleMusic = useCallback(() => {
    const player = audioRef.current;
    if (!player) return;

    if (musicPlaying) {
      player.stop();
      setMusicPlaying(false);
      setStatusMessage('Musik dihentikan.');
    } else {
      const started = player.playMelody(() => {
        setMusicPlaying(false);
      });
      if (started) {
        setMusicPlaying(true);
        setStatusMessage('Memutar melodi ulang tahun.');
      } else {
        setStatusMessage('Browser tidak mendukung pemutaran audio Web Audio API.');
      }
    }
  }, [musicPlaying]);

  const handleSceneInteract = useCallback(
    (target: InteractiveTarget) => {
      if (target === 'character') {
        handleWave();
      } else if (target === 'cake') {
        handleToggleCandle();
      } else if (target === 'gift') {
        handleToggleGift();
      } else if (target === 'plaque') {
        setGiftModalOpen(true);
      }
    },
    [handleToggleCandle, handleToggleGift, handleWave]
  );

  const handleSaveConfig = useCallback((next: BirthdayConfig) => {
    setConfig(next);
    const nextUrl = buildShareUrl(window.location.origin, window.location.pathname, next);
    window.history.replaceState(null, '', nextUrl);
    document.title = `${next.headline} | Kado Ulang Tahun 3D`;
    setStatusMessage('Ucapan diperbarui pada panggung 3D dan URL.');
  }, []);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = buildShareUrl(window.location.origin, window.location.pathname, config);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatusMessage('Link ucapan berhasil disalin.');
    } catch {
      setStatusMessage(`Salin link dari address bar: ${shareUrl}`);
    }
  }, [config]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Langsung ke konten utama
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a href="#main-content" className="brand-mark">
            <span className="brand-icon">
              <IconGift />
            </span>
            <span>Ultah Effect 3D</span>
          </a>

          <nav className="header-actions" aria-label="Pengaturan dan bagikan kado">
            <button
              type="button"
              className="btn btn-outline btn-compact"
              onClick={() => setCustomizeOpen(true)}
            >
              <IconEdit />
              <span>Sesuaikan Ucapan</span>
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

      <main id="main-content" className="main-content">
        <div className="celebration-grid">
          <BirthdayStage3D
            headline={config.headline}
            recipient={config.to}
            candleLit={candleLit}
            giftOpen={giftOpen}
            motionPaused={motionPaused}
            waveCount={waveCount}
            onToggleMotion={() => setMotionPaused((p) => !p)}
            onSceneInteract={handleSceneInteract}
          />

          <div className="details-column">
            <section className="greeting-panel" aria-labelledby="greeting-heading">
              <p className="greeting-kicker">
                {config.to ? `Selamat Ulang Tahun, ${config.to}` : 'Selamat Ulang Tahun'}
              </p>
              <h1 id="greeting-heading" className="greeting-title">
                Happy Birthday{' '}
                <span className="greeting-accent-word">{config.headline}</span>
              </h1>
              <p className="greeting-message">{config.note}</p>
              {config.from && (
                <p className="greeting-from">Dari: {config.from}</p>
              )}
            </section>

            <section className="controls-panel" aria-labelledby="controls-heading">
              <h2 id="controls-heading" className="section-heading">
                Aksi Kado 3D
              </h2>

              <div className="controls-grid">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleToggleGift}
                  aria-pressed={giftOpen}
                >
                  <IconGift />
                  <span>{giftOpen ? 'Tutup Kado' : 'Buka Kado'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={handleToggleCandle}
                  aria-pressed={!candleLit}
                >
                  <IconCandle />
                  <span>{candleLit ? 'Tiup Lilin' : 'Nyalakan Lilin'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleWave}
                >
                  <IconWave />
                  <span>Sapa Karakter</span>
                </button>

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleToggleMusic}
                  aria-pressed={musicPlaying}
                >
                  <IconMusic />
                  <span>{musicPlaying ? 'Hentikan Musik' : 'Putar Musik'}</span>
                </button>
              </div>

              {statusMessage && (
                <div className="status-banner" role="status" aria-live="polite">
                  {statusMessage}
                </div>
              )}
            </section>

            <WishBoard />
          </div>
        </div>
      </main>

      <footer className="site-footer">
        Navigasi keyboard: gunakan Tab untuk berpindah tombol, Enter atau Space untuk memilih, dan Escape untuk menutup dialog.
      </footer>

      <GiftMessageModal
        isOpen={giftModalOpen}
        config={config}
        onClose={() => setGiftModalOpen(false)}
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

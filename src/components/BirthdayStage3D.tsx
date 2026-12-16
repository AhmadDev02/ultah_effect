import { useEffect, useRef, useState } from 'react';
import {
  mountBirthdayScene,
  type BirthdaySceneController,
  type InteractiveTarget,
} from '../three/buildBirthdayScene';
import { IconPause, IconPlay, IconReset } from './Icons';

interface BirthdayStage3DProps {
  headline: string;
  recipient: string;
  candleLit: boolean;
  giftOpen: boolean;
  motionPaused: boolean;
  waveCount: number;
  onToggleMotion: () => void;
  onSceneInteract: (target: InteractiveTarget) => void;
}

const HOVER_HINTS: Record<InteractiveTarget, string> = {
  character: 'Klik karakter untuk melambaikan tangan',
  cake: 'Klik kue untuk meniup atau menyalakan lilin',
  gift: 'Klik kado untuk membuka kejutan',
  plaque: 'Klik papan ucapan untuk membaca kartu',
};

export function BirthdayStage3D({
  headline,
  recipient,
  candleLit,
  giftOpen,
  motionPaused,
  waveCount,
  onToggleMotion,
  onSceneInteract,
}: BirthdayStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<BirthdaySceneController | null>(null);
  const interactRef = useRef(onSceneInteract);
  interactRef.current = onSceneInteract;

  const [hoveredTarget, setHoveredTarget] = useState<InteractiveTarget | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const controller = mountBirthdayScene(
        container,
        headline,
        recipient,
        motionPaused,
        {
          onInteract: (target) => interactRef.current(target),
          onHoverTarget: (target) => setHoveredTarget(target),
        }
      );
      controllerRef.current = controller;
      setWebglError(null);

      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglError(
        'Tampilan 3D tidak dapat dimuat di perangkat ini. Anda tetap bisa membaca ucapan dan mengirim harapan lewat tombol di samping.'
      );
    }
    // Mount WebGL canvas once; dynamic props sync via dedicated effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    controllerRef.current?.setCandleLit(candleLit);
  }, [candleLit]);

  useEffect(() => {
    controllerRef.current?.setGiftOpen(giftOpen);
  }, [giftOpen]);

  useEffect(() => {
    controllerRef.current?.setMotionPaused(motionPaused);
  }, [motionPaused]);

  useEffect(() => {
    if (waveCount > 0) {
      controllerRef.current?.triggerWave();
    }
  }, [waveCount]);

  useEffect(() => {
    controllerRef.current?.updateSignText(headline, recipient);
  }, [headline, recipient]);

  const hintText = hoveredTarget
    ? HOVER_HINTS[hoveredTarget]
    : 'Seret untuk putar sudut, atau klik karakter, kado, dan kue';

  return (
    <section className="stage-card" aria-label="Panggung kado ulang tahun 3D">
      <div
        ref={mountRef}
        className="stage-viewport"
        role="img"
        aria-label={`Adegan ulang tahun 3D bertema biru dengan karakter berpesta, kue berapi lilin, kotak kado, dan papan bertuliskan ${headline}`}
      >
        {webglError && (
          <div className="stage-fallback" role="status">
            <p>{webglError}</p>
          </div>
        )}
      </div>

      <div className="stage-toolbar">
        <div className="stage-hint" aria-live="polite">
          {hintText}
        </div>

        <div className="stage-utility-group">
          <button
            type="button"
            className="btn btn-outline btn-compact"
            onClick={onToggleMotion}
            aria-pressed={motionPaused}
          >
            {motionPaused ? <IconPlay /> : <IconPause />}
            <span>{motionPaused ? 'Lanjutkan Gerak' : 'Jeda Gerak'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline btn-compact"
            onClick={() => controllerRef.current?.resetCamera()}
          >
            <IconReset />
            <span>Reset Sudut</span>
          </button>
        </div>
      </div>
    </section>
  );
}

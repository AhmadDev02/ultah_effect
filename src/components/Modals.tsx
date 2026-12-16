import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  DEFAULT_BIRTHDAY_CONFIG,
  type BirthdayConfig,
} from '../config/birthday';
import type { GameProgressState, StationId } from '../three/birthdayGameWorld';
import { IconClose } from './Icons';
import { WishBoard } from './WishBoard';

export type StoryModalKind = StationId | 'card' | null;

interface StoryModalProps {
  kind: StoryModalKind;
  config: BirthdayConfig;
  progress: GameProgressState;
  onOpenWishes: () => void;
  onRestartGame: () => void;
  onClose: () => void;
}

export function StoryModal({
  kind,
  config,
  progress,
  onOpenWishes,
  onRestartGame,
  onClose,
}: StoryModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!kind) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [kind, onClose]);

  if (!kind) return null;

  const titleMap: Record<Exclude<StoryModalKind, null>, string> = {
    guide: 'Halo dari Pemandu Kelinci Biru',
    gift: `Kejutan Kado: ${config.headline}`,
    cake: `Selamat Ulang Tahun: ${config.headline}`,
    card: `Kartu Ucapan: ${config.headline}`,
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="story-modal-title"
      >
        <div className="modal-header">
          <h2 id="story-modal-title" className="modal-title">
            {titleMap[kind]}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-outline btn-compact"
            onClick={onClose}
            aria-label="Tutup dialog"
          >
            <IconClose />
          </button>
        </div>

        {kind === 'guide' && (
          <div>
            <p className="greeting-message">
              Selamat datang di Pulau Ulang Tahun Biru! Jelajahi pulau ini untuk membuka seluruh kejutan:
            </p>
            <ul className="quest-list">
              <li>Kumpulkan 5 bintang emas di jalur pulau dan balok pijakan ({progress.starsCollected}/5).</li>
              <li>Buka kotak kado biru di sisi kiri pulau ({progress.giftOpened ? 'Sudah terbuka' : 'Belum dibuka'}).</li>
              <li>Naik ke plaza utara dan tiup lilin kue raksasa di depan papan {config.headline} ({progress.candleBlown ? 'Sudah ditiup' : 'Masih menyala'}).</li>
            </ul>
          </div>
        )}

        {kind === 'gift' && (
          <div>
            {config.to && <p className="greeting-kicker">Untuk {config.to}</p>}
            <p className="greeting-message">
              Kotak kado biru berhasil dibuka! Catatan khusus untukmu:
            </p>
            <blockquote className="gift-quote">{config.note}</blockquote>
            <p className="greeting-message">
              Sekarang lanjutkan ke kue ulang tahun di plaza utara untuk meniup lilinnya.
            </p>
          </div>
        )}

        {(kind === 'cake' || kind === 'card') && (
          <div>
            {config.to && <p className="greeting-kicker">Untuk {config.to}</p>}
            <p className="greeting-message">{config.note}</p>
            {config.from && <p className="greeting-from">Dari: {config.from}</p>}
            <div className="wish-state-box">
              Progres petualangan: {progress.starsCollected}/{progress.totalStars} bintang terkumpul ·{' '}
              {progress.giftOpened ? 'Kado terbuka' : 'Kado belum dibuka'} ·{' '}
              {progress.candleBlown ? 'Lilin sudah ditiup' : 'Lilin masih menyala'}
            </div>
          </div>
        )}

        <div className="modal-actions">
          {(kind === 'cake' || kind === 'card') && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  onClose();
                  onOpenWishes();
                }}
              >
                Tulis Harapan
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  onRestartGame();
                  onClose();
                }}
              >
                Main Lagi
              </button>
            </>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Lanjut Bermain
          </button>
        </div>
      </div>
    </div>
  );
}

interface WishModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WishModal({ isOpen, onClose }: WishModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wish-modal-title"
      >
        <div className="modal-header">
          <h2 id="wish-modal-title" className="modal-title">
            Papan Harapan Ulang Tahun
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-outline btn-compact"
            onClick={onClose}
            aria-label="Tutup papan harapan"
          >
            <IconClose />
          </button>
        </div>

        <WishBoard />
      </div>
    </div>
  );
}

interface CustomizeModalProps {
  isOpen: boolean;
  config: BirthdayConfig;
  onSave: (next: BirthdayConfig) => void;
  onClose: () => void;
}

export function CustomizeModal({
  isOpen,
  config,
  onSave,
  onClose,
}: CustomizeModalProps) {
  const [to, setTo] = useState(config.to);
  const [headline, setHeadline] = useState(config.headline);
  const [note, setNote] = useState(config.note);
  const [from, setFrom] = useState(config.from);
  const [error, setError] = useState<string | null>(null);
  const firstInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTo(config.to);
    setHeadline(config.headline);
    setNote(config.note);
    setFrom(config.from);
    setError(null);

    const previousFocus = document.activeElement as HTMLElement | null;
    firstInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, config, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!headline.trim()) {
      setError('Judul utama pada papan 3D tidak boleh kosong.');
      return;
    }
    if (!note.trim()) {
      setError('Pesan ucapan tidak boleh kosong.');
      return;
    }

    onSave({
      to: to.trim(),
      headline: headline.trim(),
      note: note.trim(),
      from: from.trim(),
    });
    onClose();
  };

  const handleResetDefault = () => {
    setTo(DEFAULT_BIRTHDAY_CONFIG.to);
    setHeadline(DEFAULT_BIRTHDAY_CONFIG.headline);
    setNote(DEFAULT_BIRTHDAY_CONFIG.note);
    setFrom(DEFAULT_BIRTHDAY_CONFIG.from);
    setError(null);
  };

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customize-modal-title"
      >
        <div className="modal-header">
          <h2 id="customize-modal-title" className="modal-title">
            Sesuaikan Ucapan & Link
          </h2>
          <button
            type="button"
            className="btn btn-outline btn-compact"
            onClick={onClose}
            aria-label="Tutup pengaturan ucapan"
          >
            <IconClose />
          </button>
        </div>

        <form className="wish-form" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="cfg-to" className="field-label">
              Nama penerima (opsional)
            </label>
            <input
              ref={firstInputRef}
              id="cfg-to"
              type="text"
              className="text-input"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              maxLength={40}
              placeholder="Contoh: Rina"
            />
          </div>

          <div>
            <label htmlFor="cfg-headline" className="field-label">
              Kata utama di papan 3D
            </label>
            <input
              id="cfg-headline"
              type="text"
              className="text-input"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={24}
              placeholder="Thanks"
            />
          </div>

          <div>
            <label htmlFor="cfg-note" className="field-label">
              Pesan ucapan
            </label>
            <textarea
              id="cfg-note"
              className="text-area"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={260}
              placeholder="Tulis pesan ulang tahun di sini..."
            />
          </div>

          <div>
            <label htmlFor="cfg-from" className="field-label">
              Dari (opsional)
            </label>
            <input
              id="cfg-from"
              type="text"
              className="text-input"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              maxLength={40}
              placeholder="Nama pengirim"
            />
          </div>

          {error && (
            <p className="form-feedback form-feedback-error" role="alert">
              {error}
            </p>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetDefault}
            >
              Reset Default
            </button>
            <button type="submit" className="btn btn-primary">
              Terapkan ke Game 3D
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

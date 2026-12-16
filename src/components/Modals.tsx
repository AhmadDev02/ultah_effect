import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  DEFAULT_BIRTHDAY_CONFIG,
  type BirthdayConfig,
} from '../config/birthday';
import { IconClose } from './Icons';

interface GiftMessageModalProps {
  isOpen: boolean;
  config: BirthdayConfig;
  onClose: () => void;
}

export function GiftMessageModal({ isOpen, config, onClose }: GiftMessageModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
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
        aria-labelledby="gift-modal-title"
      >
        <div className="modal-header">
          <h2 id="gift-modal-title" className="modal-title">
            Kado Terbuka: {config.headline}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            className="btn btn-outline btn-compact"
            onClick={onClose}
            aria-label="Tutup kartu ucapan"
          >
            <IconClose />
          </button>
        </div>

        {config.to && (
          <p className="greeting-kicker">Untuk {config.to}</p>
        )}
        <p className="greeting-message">{config.note}</p>
        {config.from && (
          <p className="greeting-from">Dari: {config.from}</p>
        )}

        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Kembali ke Panggung 3D
          </button>
        </div>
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
              Terapkan ke Panggung 3D
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

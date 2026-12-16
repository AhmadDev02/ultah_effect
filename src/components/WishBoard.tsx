import { useEffect, useState, type FormEvent } from 'react';

interface WishItem {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

const STORAGE_KEY = 'ultah_effect_wishes_v1';

export function WishBoard() {
  const [wishes, setWishes] = useState<WishItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState<string>('');
  const [author, setAuthor] = useState('');
  const [wishText, setWishText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setWishes(parsed);
        }
      }
      setStatus('ready');
    } catch {
      setStatus('error');
      setLoadError('Catatan harapan tersimpan tidak dapat dibaca dari browser ini.');
    }
  }, []);

  const persistWishes = (next: WishItem[]): boolean => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch {
      setFormError('Gagal menyimpan catatan ke penyimpanan browser.');
      return false;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedWish = wishText.trim();
    const trimmedAuthor = author.trim();

    if (trimmedWish.length < 3) {
      setFormError('Tuliskan harapan minimal 3 karakter sebelum menyimpan.');
      return;
    }

    const newItem: WishItem = {
      id: `${Date.now()}`,
      author: trimmedAuthor || 'Pengirim catatan',
      text: trimmedWish,
      createdAt: new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    };

    const next = [newItem, ...wishes];
    if (persistWishes(next)) {
      setWishes(next);
      setAuthor('');
      setWishText('');
      setFormSuccess('Harapan berhasil disimpan di perangkat ini.');
    }
  };

  const handleDelete = (id: string) => {
    const next = wishes.filter((item) => item.id !== id);
    if (persistWishes(next)) {
      setWishes(next);
    }
  };

  return (
    <section className="wish-panel" aria-labelledby="wish-heading">
      <h2 id="wish-heading" className="section-heading">
        Tulis Harapan Ulang Tahun
      </h2>

      <form className="wish-form" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="wish-author" className="field-label">
            Nama Anda (opsional)
          </label>
          <input
            id="wish-author"
            type="text"
            className="text-input"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            maxLength={40}
            placeholder="Masukkan nama Anda"
          />
        </div>

        <div>
          <label htmlFor="wish-message" className="field-label">
            Harapan atau doa
          </label>
          <textarea
            id="wish-message"
            className="text-area"
            value={wishText}
            onChange={(e) => setWishText(e.target.value)}
            maxLength={240}
            placeholder="Tulis harapan atau ucapan tambahan di sini..."
          />
        </div>

        {formError && (
          <p className="form-feedback form-feedback-error" role="alert">
            {formError}
          </p>
        )}

        {formSuccess && (
          <p className="form-feedback form-feedback-success" role="status">
            {formSuccess}
          </p>
        )}

        <button type="submit" className="btn btn-primary">
          Simpan Harapan
        </button>
      </form>

      {status === 'loading' && (
        <div className="wish-state-box" role="status">
          Memuat catatan harapan tersimpan...
        </div>
      )}

      {status === 'error' && (
        <div className="form-feedback form-feedback-error" role="alert" style={{ marginTop: 14 }}>
          {loadError}
        </div>
      )}

      {status === 'ready' && wishes.length === 0 && (
        <div className="wish-state-box" role="status">
          Belum ada catatan harapan. Isi form di atas untuk menambahkan catatan pertama.
        </div>
      )}

      {status === 'ready' && wishes.length > 0 && (
        <ul className="wish-list" aria-label="Daftar harapan tersimpan">
          {wishes.map((item) => (
            <li key={item.id} className="wish-item">
              <div>
                <p className="wish-item-text">{item.text}</p>
                <p className="wish-item-meta">
                  {item.author} · {item.createdAt}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-outline btn-compact"
                onClick={() => handleDelete(item.id)}
                aria-label={`Hapus catatan dari ${item.author}`}
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

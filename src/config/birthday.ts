export interface BirthdayConfig {
  to: string;
  headline: string;
  note: string;
  from: string;
}

export const DEFAULT_BIRTHDAY_CONFIG: BirthdayConfig = {
  to: '',
  headline: 'Thanks',
  note: 'Selamat ulang tahun! Semoga tahun ini penuh kesehatan, tawa, dan langkah baik ke depan.',
  from: '',
};

/**
 * Reads optional birthday customization from URL query parameters
 * (?to=...&headline=...&note=...&from=...) so the Vercel link can be personalized.
 */
export function readConfigFromUrl(search: string): BirthdayConfig {
  const params = new URLSearchParams(search);
  const to = params.get('to')?.trim().slice(0, 40) ?? '';
  const headline = params.get('headline')?.trim().slice(0, 24) || DEFAULT_BIRTHDAY_CONFIG.headline;
  const note = params.get('note')?.trim().slice(0, 260) || DEFAULT_BIRTHDAY_CONFIG.note;
  const from = params.get('from')?.trim().slice(0, 40) ?? '';

  return { to, headline, note, from };
}

export function buildShareUrl(origin: string, pathname: string, config: BirthdayConfig): string {
  const params = new URLSearchParams();
  if (config.to.trim()) params.set('to', config.to.trim());
  if (config.headline.trim() && config.headline.trim() !== DEFAULT_BIRTHDAY_CONFIG.headline) {
    params.set('headline', config.headline.trim());
  }
  if (config.note.trim() && config.note.trim() !== DEFAULT_BIRTHDAY_CONFIG.note) {
    params.set('note', config.note.trim());
  }
  if (config.from.trim()) params.set('from', config.from.trim());

  const query = params.toString();
  return query ? `${origin}${pathname}?${query}` : `${origin}${pathname}`;
}

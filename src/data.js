/* ==========================================================================
   data.js — who Ganna is (from the website's resume.js, nothing invented)
   and her projects, read-only from the SAME Supabase database as
   gannafares.com with the PUBLIC anon key.
   ========================================================================== */
const URL_ = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const BUCKET = 'projects';

/* links only on the card / in AR (email + phone stay off unless Ganna says so) */
export const PERSON = {
  first: 'Ganna',
  last: 'Fares',
  name: 'Ganna Fares',
  roles: ['UI/UX Designer', 'Digital Creative', 'Content Creator'],
  location: 'Cairo, Egypt',
  links: [
    { id: 'site', label: 'Portfolio', short: 'gannafares.com', url: 'https://gannafares.com' },
    { id: 'vr', label: 'VR portfolio', short: 'vr.gannafares.com', url: 'https://vr.gannafares.com' },
    { id: 'behance', label: 'Behance', short: 'behance.net/gannafares1', url: 'https://www.behance.net/gannafares1' },
    { id: 'linkedin', label: 'LinkedIn', short: 'in/ganna-fares', url: 'https://www.linkedin.com/in/ganna-fares-891aa8280/' },
    { id: 'instagram', label: 'Instagram', short: '@gannaa_faress', url: 'https://www.instagram.com/gannaa_faress/' },
  ],
};

/* where this AR page lives — what the QR code on the card opens */
export const AR_URL = 'https://ar.gannafares.com';

export const COLORS = {
  bg: '#13110f', surface: '#1e1a16', text: '#f2eadc', soft: '#d8cfc0', muted: '#a59b8b', pink: '#f0643c',
};
export const FONTS = {
  display: 'Anton, Impact, sans-serif',
  serif: '"Playfair Display", Georgia, serif',
  body: 'Inter, system-ui, sans-serif',
};

/* "eventry/01.webp" → public Storage URL (full URLs are kept as they are) */
export function imageUrl(path) {
  if (!path) return null;
  const p = String(path).trim();
  if (!p) return null;
  if (/^(https?:|data:|blob:)/i.test(p)) return p;
  const clean = p.replace(/^\/+/, '').replace(new RegExp(`^${BUCKET}/`), '');
  return `${URL_}/storage/v1/object/public/${BUCKET}/${clean.split('/').map(encodeURIComponent).join('/')}`;
}
const httpUrl = (v) => {
  try { const u = new URL(String(v || '').trim()); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
};
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null && x !== '') : []);

export async function loadProjects() {
  const res = await fetch(`${URL_}/rest/v1/projects?select=*`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const rows = await res.json();
  return rows
    .filter((r) => (typeof r.published === 'boolean' ? r.published : r.status ? r.status === 'published' : true))
    .map((r) => ({
      slug: r.slug,
      title: r.title || 'Untitled project',
      category: r.category || r.type || r.project_type || '',
      cover: imageUrl(r.cover_image || r.thumbnail_url),
      page: `https://gannafares.com/project/${r.slug}`,
      video: [r.video_url, ...list(r.videos)]
        .map((v) => { if (typeof v === 'string' && v.trim().startsWith('{')) { try { return JSON.parse(v).url; } catch { return null; } } return typeof v === 'string' ? v : v?.url; })
        .map(httpUrl).find(Boolean) || null,
      sortOrder: Number.isFinite(r.sort_order) ? r.sort_order : (r.featured_order ?? 999),
    }))
    .filter((p) => p.cover)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

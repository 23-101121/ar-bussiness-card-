/* Fills the card with real data: her project screens on the front wall, the
   QR code to the AR page, and her links on the back. */
import QRCode from 'qrcode';
import { AR_URL, PERSON, loadProjects } from '../src/data.js';

const q = new URLSearchParams(location.search);
if (q.has('side')) {
  document.documentElement.classList.add('only');
  document.getElementById(q.get('side') === 'back' ? 'front' : 'back').remove();
}

const $ = (id) => document.getElementById(id) || document.createElement('div'); /* a side may be hidden */
$('roles').innerHTML = PERSON.roles.join('<br />');
$('place').textContent = PERSON.location;
$('links').innerHTML = PERSON.links
  .map((l) => `<li class="k">${l.label === 'VR portfolio' ? 'VR' : l.label}</li><li class="v">${l.short}</li>`)
  .join('');

QRCode.toString(AR_URL, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#13110f', light: '#f2eadc' } })
  .then((svg) => { $('qr').innerHTML = svg; });

/* the wall: 3 columns × 4 of her strongest screens (website order) */
const wall = $('wall');
loadProjects().then(async (projects) => {
  /* load covers in website order, keep the first 12 that really load */
  const loaded = await Promise.all(projects.map((p) => new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img.naturalWidth > 10 ? p : null);
    img.onerror = () => ok(null);
    img.src = p.cover;
  })));
  const picks = loaded.filter(Boolean).slice(0, 12);
  const cols = [[], [], []];
  picks.forEach((p, i) => cols[i % 3].push(p));
  wall.innerHTML = cols
    .map((c) => `<div class="wall__col">${c.map((p) => `<img src="${p.cover}" alt="" crossorigin="anonymous" />`).join('')}</div>`)
    .join('');
  await Promise.all([...wall.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
  await document.fonts.ready;
  document.documentElement.dataset.ready = '1'; /* the export script waits for this */
});

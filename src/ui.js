/* Small helpers (same as the VR project): colours, canvas text → textures,
   images, tweens. */
import * as THREE from 'three';

export const C = {
  bg: '#13110f',
  surface: '#1e1a16',
  surface2: '#27221d',
  text: '#f2eadc',
  soft: '#d8cfc0',
  muted: '#a59b8b',
  pink: '#f0643c',
  line: 'rgba(242, 234, 220, 0.12)',
  lineStrong: 'rgba(242, 234, 220, 0.24)',
};

export const FONTS = {
  display: 'Anton, Impact, sans-serif',
  serif: '"Playfair Display", Georgia, serif',
  body: 'Inter, system-ui, sans-serif',
};

/* wait for the web fonts so canvas text doesn't draw in a fallback font */
export function fontsReady() {
  const loads = ['80px Anton', '30px Inter', '600 30px Inter', 'italic 80px "Playfair Display"'].map((f) => document.fonts.load(f));
  return Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 4000))]);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fitText(ctx, text, maxW) {
  let t = String(text || '');
  if (ctx.measureText(t).width <= maxW) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

/* A flat panel (width × height, in card widths) whose face is drawn on a canvas. */
export function canvasPanel(width, height, draw, { ppm = 1400 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * ppm);
  canvas.height = Math.round(height * ppm);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  const redraw = (fn = draw) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.letterSpacing = '0px';
    fn(ctx, canvas.width, canvas.height);
    tex.needsUpdate = true;
  };
  redraw();
  mesh.userData.redraw = redraw;
  return mesh;
}

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image failed: ${url}`));
    img.src = url;
  });
}

/* an image as a texture, shrunk to `max` px (phones have little memory) */
export function imageTexture(img, max = 1024) {
  const s = Math.min(1, max / img.naturalWidth, max / img.naturalHeight);
  let src = img;
  if (s < 1) {
    src = document.createElement('canvas');
    src.width = Math.round(img.naturalWidth * s);
    src.height = Math.round(img.naturalHeight * s);
    src.getContext('2d').drawImage(img, 0, 0, src.width, src.height);
  }
  const t = new THREE.Texture(src);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  t.userData.ar = img.naturalWidth / img.naturalHeight;
  return t;
}

/* show the top of an image, filling a w:h box (object-fit: cover; top) */
export function coverFit(tex, boxAr) {
  const t = tex.clone();
  t.needsUpdate = true;
  const ar = tex.userData.ar || 1.6;
  if (ar < boxAr) { const r = ar / boxAr; t.repeat.set(1, r); t.offset.set(0, 1 - r); }
  else { const r = boxAr / ar; t.repeat.set(r, 1); t.offset.set((1 - r) / 2, 0); }
  return t;
}

/* ---------- motion ---------- */
export const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  back: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, /* a small overshoot */
};
const tweens = new Set();
/* tween(seconds, (e, t) => {...}) → Promise. e = eased 0..1. Reduced motion: jumps to the end. */
export function tween(dur, update, easing = ease.inOut) {
  return new Promise((resolve) => {
    if (REDUCED || dur <= 0) { update(1, 1); resolve(); return; }
    tweens.add({ t: 0, dur, update, easing, resolve });
  });
}
export function stepTweens(dt) {
  for (const tw of tweens) {
    tw.t = Math.min(1, tw.t + dt / tw.dur);
    tw.update(tw.easing(tw.t), tw.t);
    if (tw.t >= 1) { tweens.delete(tw); tw.resolve(); }
  }
}
export const wait = (s) => new Promise((r) => setTimeout(r, REDUCED ? 0 : s * 1000));

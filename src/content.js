/* ==========================================================================
   content.js — what appears on top of the card.

   Units: the card is 1 wide and 0.647 tall (85 × 55 mm), lying in x/y,
   z comes out of the card towards you. Same group is used on the real
   card (AR) and on the 3D card (no-camera view).

     • a thin orange line traces the card's edge (found it)
     • the name lifts off the card on a dark plate
     • a laptop pops up on the card and opens, cycling her project screens
     • her projects fan out above the card (tap one → its details)
     • buttons under the card: Portfolio · VR portfolio · Save contact ·
       Behance · LinkedIn · Instagram
   ========================================================================== */
import * as THREE from 'three';
import { laptop } from './device.js';
import { PERSON } from './data.js';
import { C, FONTS, REDUCED, canvasPanel, coverFit, ease, fitText, roundRect, tween, wait } from './ui.js';

export const CARD_W = 1;
export const CARD_H = 650 / 1004;

export function createContent({ projects, textures, onPick, onLink, onSave }) {
  const group = new THREE.Group();
  const taps = []; /* meshes you can tap: userData.tap() */
  let runId = 0;

  /* ---------- the edge trace ---------- */
  const edgeMat = new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, toneMapped: false, depthWrite: false });
  const T = 0.006;
  const edges = [
    [CARD_W, T, 0, CARD_H / 2], [CARD_W, T, 0, -CARD_H / 2], [T, CARD_H, -CARD_W / 2, 0], [T, CARD_H, CARD_W / 2, 0],
  ].map(([w, h, x, y]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), edgeMat);
    m.position.set(x, y, 0.002);
    group.add(m);
    return m;
  });

  /* ---------- the name, lifted off the card ---------- */
  const name = canvasPanel(0.44, 0.36, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(19, 17, 15, 0.9)';
    roundRect(ctx, 0, 0, w, h, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 234, 220, 0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = C.text;
    ctx.font = `${Math.round(h * 0.3)}px ${FONTS.display}`;
    ctx.fillText('GANNA', 40, h * 0.36);
    ctx.fillStyle = C.pink;
    ctx.font = `italic ${Math.round(h * 0.26)}px ${FONTS.serif}`;
    ctx.fillText('Fares', 40, h * 0.6);
    ctx.fillStyle = C.soft;
    ctx.font = `600 ${Math.round(h * 0.062)}px ${FONTS.body}`;
    ctx.letterSpacing = '4px';
    PERSON.roles.forEach((r, i) => ctx.fillText(r.toUpperCase(), 40, h * (0.76 + i * 0.085)));
  });
  name.position.set(-0.255, 0.12, 0);
  group.add(name);
  /* its shadow on the card: covers the printed name, so it reads as lifted off */
  const shade = canvasPanel(0.54, 0.46, (ctx, w, h) => {
    ctx.filter = `blur(${Math.round(w * 0.04)}px)`;
    ctx.fillStyle = 'rgba(10, 9, 8, 0.92)';
    roundRect(ctx, w * 0.08, h * 0.08, w * 0.84, h * 0.84, 40);
    ctx.fill();
  }, { ppm: 500 });
  shade.position.set(-0.255, 0.115, 0.001);
  group.add(shade);

  /* ---------- a laptop on the card, cycling her screens ---------- */
  const lap = laptop();
  const lapHolder = new THREE.Group();
  lapHolder.position.set(0.24, -0.12, 0);
  lapHolder.rotation.set(Math.PI / 2, -0.35, 0); /* stands on the card, turned a little */
  lapHolder.add(lap.g);
  group.add(lapHolder);
  const LAP = 1.12; /* real metres → card units */
  const screens = textures.filter(Boolean);
  let screenIdx = 0;
  let screenT = 0;
  const showScreen = (i) => {
    if (!screens.length) return;
    lap.screen.material.map = coverFit(screens[i % screens.length], lap.ar);
    lap.screen.material.needsUpdate = true;
  };
  showScreen(0);

  /* ---------- her projects, fanned out above the card ---------- */
  const fan = projects.slice(0, 5).map((p, i, all) => {
    const tex = textures[projects.indexOf(p)];
    const TW = 0.24;
    const IH = 0.15;
    const tile = canvasPanel(TW, IH + 0.055, (ctx, w, h) => {
      const ih = (IH / (IH + 0.055)) * h;
      ctx.save();
      roundRect(ctx, 0, 0, w, ih, 16);
      ctx.clip();
      ctx.fillStyle = C.surface;
      ctx.fillRect(0, 0, w, ih);
      const img = tex?.image;
      if (img) {
        /* cover, top */
        const s = Math.max(w / img.width, ih / img.height);
        ctx.drawImage(img, (w - img.width * s) / 2, 0, img.width * s, img.height * s);
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(242, 234, 220, 0.25)';
      ctx.lineWidth = 3;
      roundRect(ctx, 1.5, 1.5, w - 3, ih - 3, 15);
      ctx.stroke();
      /* the name on a small dark pill under the picture */
      ctx.font = `600 ${Math.round((h - ih) * 0.42)}px ${FONTS.body}`;
      const label = fitText(ctx, p.title, w - 40);
      const lw = ctx.measureText(label).width + 36;
      ctx.fillStyle = 'rgba(19, 17, 15, 0.88)';
      roundRect(ctx, (w - lw) / 2, ih + 8, lw, h - ih - 10, (h - ih - 10) / 2);
      ctx.fill();
      ctx.fillStyle = C.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, ih + 8 + (h - ih - 10) / 2 + 1);
    });
    const a = THREE.MathUtils.degToRad((i - (all.length - 1) / 2) * 17);
    const home = new THREE.Vector3(Math.sin(a) * 0.86, -0.3 + Math.cos(a) * 0.86, 0.16 - Math.abs(i - (all.length - 1) / 2) * 0.02);
    tile.userData.home = home;
    tile.userData.rot = -a;
    tile.userData.tap = () => onPick(p);
    tile.userData.press = tile;
    group.add(tile);
    taps.push(tile);
    return tile;
  });

  /* ---------- buttons under the card ---------- */
  const link = (id) => PERSON.links.find((l) => l.id === id);
  const BUTTONS = [
    ['Portfolio  ↗', () => onLink(link('site').url)],
    ['VR portfolio  ↗', () => onLink(link('vr').url)],
    ['Save contact', () => onSave(), true],
    ['Behance', () => onLink(link('behance').url)],
    ['LinkedIn', () => onLink(link('linkedin').url)],
    ['Instagram', () => onLink(link('instagram').url)],
  ];
  const BW = 0.31;
  const BH = 0.08;
  const buttons = BUTTONS.map(([label, fn, accent], i) => {
    const b = canvasPanel(BW, BH, (ctx, w, h) => {
      ctx.fillStyle = accent ? C.pink : 'rgba(19, 17, 15, 0.9)';
      roundRect(ctx, 3, 3, w - 6, h - 6, (h - 6) / 2);
      ctx.fill();
      if (!accent) { ctx.strokeStyle = 'rgba(242, 234, 220, 0.3)'; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = accent ? C.bg : C.text;
      ctx.font = `600 ${Math.round(h * 0.36)}px ${FONTS.body}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2 + 2);
    });
    const col = i % 3;
    const row = Math.floor(i / 3);
    b.userData.home = new THREE.Vector3((col - 1) * (BW + 0.025), -CARD_H / 2 - 0.08 - row * (BH + 0.022), 0.02);
    b.userData.tap = fn;
    b.userData.press = b;
    group.add(b);
    taps.push(b);
    return b;
  });

  const hint = canvasPanel(0.6, 0.07, (ctx, w, h) => {
    ctx.fillStyle = C.muted;
    ctx.font = `600 ${Math.round(h * 0.5)}px ${FONTS.body}`;
    ctx.letterSpacing = '6px';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAP A PROJECT', w / 2, h / 2);
  });
  hint.position.set(0, 0.86, 0.22);
  hint.rotation.x = 0.55;
  group.add(hint);

  /* ---------- start state ---------- */
  const all = [name, shade, ...fan, ...buttons, hint];
  function reset() {
    edges.forEach((m, i) => { m.scale.set(i < 2 ? 0.001 : 1, i < 2 ? 1 : 0.001, 1); });
    edgeMat.opacity = 1;
    all.forEach((m) => { m.material.opacity = 0; });
    name.position.z = 0;
    lapHolder.scale.setScalar(0.001);
    lap.open(0);
    fan.forEach((t) => { t.position.set(0, 0, 0.01); t.rotation.set(0, 0, 0); t.scale.setScalar(0.3); });
    buttons.forEach((b) => { b.position.copy(b.userData.home).setY(-CARD_H / 2 + 0.05); b.scale.setScalar(0.6); });
  }
  reset();

  /* ---------- the entrance ---------- */
  async function play() {
    const id = ++runId;
    reset();
    const alive = () => id === runId;
    /* trace the edge */
    await tween(0.45, (e) => {
      edges[0].scale.x = edges[1].scale.x = Math.max(0.001, e);
      edges[2].scale.y = edges[3].scale.y = Math.max(0.001, e);
    }, ease.out);
    if (!alive()) return;
    /* the name lifts */
    tween(0.7, (e) => { name.position.z = 0.1 * e; name.material.opacity = e; shade.material.opacity = Math.min(1, e); }, ease.back);
    await wait(0.2);
    /* the laptop pops up and opens */
    tween(0.6, (e) => { lapHolder.scale.setScalar(Math.max(0.001, LAP * e)); }, ease.back);
    wait(0.35).then(() => tween(0.9, (e) => lap.open(e), ease.out));
    await wait(0.3);
    /* the projects fan out */
    fan.forEach((t, i) => {
      wait(i * 0.08).then(() => tween(0.7, (e) => {
        t.position.lerpVectors(new THREE.Vector3(0, 0, 0.01), t.userData.home, e);
        t.rotation.set(0.55 * e, 0, t.userData.rot * e, 'ZXY');
        t.scale.setScalar(0.3 + 0.7 * e);
        t.material.opacity = Math.min(1, e * 1.6);
      }, ease.back));
    });
    await wait(0.45);
    /* the buttons slide out from under the card */
    buttons.forEach((b, i) => {
      const from = b.position.clone();
      wait(i * 0.05).then(() => tween(0.5, (e) => {
        b.position.lerpVectors(from, b.userData.home, e);
        b.scale.setScalar(0.6 + 0.4 * e);
        b.material.opacity = e;
      }, ease.out));
    });
    await wait(0.5);
    tween(0.6, (e) => { hint.material.opacity = e; edgeMat.opacity = 1 - 0.6 * e; });
  }

  /* ---------- idle motion: a gentle float, the laptop flips screens ---------- */
  let t = 0;
  function update(dt) {
    t += dt;
    if (!REDUCED) {
      fan.forEach((tile, i) => {
        if (tile.material.opacity < 1) return;
        tile.position.z = tile.userData.home.z + Math.sin(t * 1.3 + i * 0.9) * 0.012;
      });
      if (name.material.opacity >= 1) name.position.z = 0.1 + Math.sin(t * 1.1) * 0.008;
    }
    screenT += dt;
    if (screenT > 2.6 && lapHolder.scale.x > 1) { screenT = 0; screenIdx += 1; showScreen(screenIdx); }
  }

  return { group, taps, play, reset, update };
}

/* ==========================================================================
   main.js — Ganna Fares' AR business card (mobile web, no app).

   1. Start screen → "Start the camera".
   2. MindAR looks for the card (front or back) in the camera picture.
   3. Found → the content (content.js) plays on top of the card, with a soft
      chime and a short buzz. Tap projects / buttons on the card.
   4. No camera or no card → "See it in 3D": the same card and content in a
      3D view you can turn with a finger.
   MindAR (with TensorFlow.js) is only downloaded when the camera starts.
   ========================================================================== */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadProjects } from './data.js';
import { CARD_H, CARD_W, createContent } from './content.js';
import { C, fontsReady, imageTexture, loadImage, stepTweens, tween } from './ui.js';

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const statusEl = $('status');
const app = { mode: 'start', contents: [], renderer: null, scene: null, camera: null, mindar: null, controls: null };

/* ---------- data: her projects + their covers as textures ---------- */
let prepared = null;
function prepare() {
  prepared ||= (async () => {
    await fontsReady();
    const all = await loadProjects().catch(() => []);
    const withTex = await Promise.all(all.slice(0, 12).map(async (p) => {
      try { return { p, t: imageTexture(await loadImage(p.cover), 1024) }; } catch { return null; }
    }));
    const ok = withTex.filter(Boolean).slice(0, 8);
    return { projects: ok.map((x) => x.p), textures: ok.map((x) => x.t) };
  })();
  return prepared;
}
prepare(); /* start loading while the start screen shows */

/* ---------- sound + buzz (no files: tiny synth notes) ---------- */
let audio = null;
let soundOn = true;
function note(freq, at, dur, vol = 0.08) {
  if (!soundOn || !audio) return;
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, audio.currentTime + at);
  g.gain.linearRampToValueAtTime(vol, audio.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
  o.connect(g).connect(audio.destination);
  o.start(audio.currentTime + at);
  o.stop(audio.currentTime + at + dur + 0.05);
}
const chime = () => { note(659, 0, 0.5); note(988, 0.12, 0.7, 0.06); };
const click = () => note(880, 0, 0.12, 0.05);
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  $('sound').textContent = soundOn ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', String(soundOn));
});

/* ---------- what the buttons on the card do ---------- */
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
}
const actions = {
  pick(p) {
    $('sheet-img').src = p.cover;
    $('sheet-cat').textContent = p.category;
    $('sheet-title').textContent = p.title;
    $('sheet-page').href = p.page;
    $('sheet-video').hidden = !p.video;
    if (p.video) $('sheet-video').href = p.video;
    $('sheet').hidden = false;
    sheetAt = performance.now();
  },
  link(url) { window.open(url, '_blank', 'noopener'); },
  save() {
    const a = document.createElement('a');
    a.href = './ganna-fares.vcf';
    a.download = 'Ganna Fares.vcf';
    a.click();
    toast('Contact card downloaded: open it to save');
  },
};
$('sheet-close').addEventListener('click', () => { $('sheet').hidden = true; });
/* tap outside closes it (but not the same tap that opened it) */
let sheetAt = 0;
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet') && performance.now() - sheetAt > 500) $('sheet').hidden = true; });
$('close').addEventListener('click', () => { location.href = location.pathname; });

/* ---------- shared scene bits ---------- */
function addLights(scene) {
  scene.add(new THREE.HemisphereLight('#f2eadc', '#13110f', 1.4));
  const key = new THREE.DirectionalLight('#ffe8d2', 1.8);
  key.position.set(0.5, -1, 2);
  scene.add(key);
}
function makeContent(data) {
  const c = createContent({ ...data, onPick: actions.pick, onLink: actions.link, onSave: actions.save });
  app.contents.push(c);
  return c;
}

/* ---------- tapping things on the card ---------- */
const ray = new THREE.Raycaster();
const shown = (o) => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
function tapAt(clientX, clientY) {
  if (!app.renderer || !$('sheet').hidden) return false;
  const r = app.renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), app.camera);
  const list = app.contents.flatMap((c) => c.taps).filter((m) => shown(m) && m.material.opacity > 0.5);
  const hit = ray.intersectObjects(list, false)[0];
  if (!hit) return false;
  const m = hit.object;
  click();
  buzz(12);
  const s = m.scale.x;
  tween(0.22, (e) => m.scale.setScalar(s * (1 - 0.08 * Math.sin(Math.PI * e))));
  m.userData.tap();
  return true;
}
let down = null;
stage.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
stage.addEventListener('pointerup', (e) => {
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) tapAt(e.clientX, e.clientY);
  down = null;
});

/* ---------- the frame loop ---------- */
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  stepTweens(dt);
  app.contents.forEach((c) => c.update(dt));
  app.controls?.update();
  app.renderer.render(app.scene, app.camera);
}

function unlockAudio() {
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { /* no sound */ }
}

/* ---------- 1. AR with the camera ---------- */
async function startAR() {
  unlockAudio();
  $('go').disabled = true;
  statusEl.textContent = 'Starting the camera…';
  try {
    const [{ MindARThree }, data] = await Promise.all([import('mind-ar/dist/mindar-image-three.prod.js'), prepare()]);
    const mindar = new MindARThree({
      container: stage,
      imageTargetSrc: './targets.mind',
      maxTrack: 1,
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.0001, filterBeta: 0.001, /* steadier, less shaking */
    });
    const { renderer, scene, camera } = mindar;
    Object.assign(app, { mindar, renderer, scene, camera, mode: 'ar' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    addLights(scene);
    let lostAt = 0;
    [0, 1].forEach((i) => { /* 0 = front, 1 = back: either side works */
      const anchor = mindar.addAnchor(i);
      const c = makeContent(data);
      anchor.group.add(c.group);
      let played = false;
      anchor.onTargetFound = () => {
        $('scan').hidden = true;
        chime();
        buzz(30);
        if (!played || performance.now() - lostAt > 4000) { played = true; c.play(); }
      };
      anchor.onTargetLost = () => { $('scan').hidden = false; lostAt = performance.now(); };
    });
    await mindar.start();
    $('start').hidden = true;
    $('scan').hidden = false;
    $('bar').hidden = false;
    renderer.setAnimationLoop(loop);
  } catch (err) {
    console.error(err);
    $('go').disabled = false;
    statusEl.textContent = /permission|notallowed/i.test(String(err?.name || err))
      ? 'The camera was blocked. Allow it in the browser settings, or see it in 3D.'
      : 'The camera could not start here. Try "See it in 3D".';
  }
}

/* ---------- 2. no camera: the card in 3D ---------- */
async function start3D() {
  unlockAudio();
  statusEl.textContent = 'Opening…';
  const data = await prepare();
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.bg);
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.01, 20);
  /* phones are tall: step back so the whole thing fits */
  camera.position.set(0, -1.0, innerWidth < innerHeight ? 3.0 : 1.8);
  addLights(scene);
  const tex = async (src) => { const t = new THREE.Texture(await loadImage(src)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const [front, back] = await Promise.all([tex('./target-front.jpg'), tex('./target-back.jpg')]);
  const edge = new THREE.MeshStandardMaterial({ color: '#0f0d0c', roughness: 0.8 });
  const card = new THREE.Mesh(new THREE.BoxGeometry(CARD_W, CARD_H, 0.006), [
    edge, edge, edge, edge,
    new THREE.MeshBasicMaterial({ map: front, toneMapped: false }),
    new THREE.MeshBasicMaterial({ map: back, toneMapped: false }),
  ]);
  const holder = new THREE.Group();
  holder.add(card);
  const c = makeContent(data);
  c.group.position.z = 0.003;
  holder.add(c.group);
  holder.position.y = 0.1;
  scene.add(holder);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.15, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 1.2;
  controls.maxDistance = 5;
  Object.assign(app, { renderer, scene, camera, controls, mode: '3d' });
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  });
  $('start').hidden = true;
  $('bar').hidden = false;
  renderer.setAnimationLoop(loop);
  /* the card turns to face you, then everything plays */
  holder.rotation.x = -1.2;
  await tween(1, (e) => { holder.rotation.x = -1.2 + 0.75 * e; });
  chime();
  c.play();
}

$('go').addEventListener('click', startAR);
$('view3d').addEventListener('click', start3D);
if (new URLSearchParams(location.search).has('3d')) start3D();
if (import.meta.env.DEV) window.__ar = { app, actions };

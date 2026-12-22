/* ==========================================================================
   device.js — a small 3D laptop and phone, built in code (no downloads, so
   it's light on a phone). Same models as the VR portfolio's "Hold it".
   Sizes are real metres; content.js scales them to the card.
   ========================================================================== */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const body = () => new THREE.MeshStandardMaterial({ color: '#1d1a17', metalness: 0.45, roughness: 0.38 });
const screenMesh = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));

/* laptop: the lid turns around its back edge; open(e) 0 = closed, 1 = open */
export function laptop() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.014, 0.22, 3, 0.005), body());
  base.position.y = 0.007;
  g.add(base);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.1), new THREE.MeshStandardMaterial({ color: '#0f0d0c', roughness: 0.9 }));
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, 0.0142, -0.03);
  g.add(deck);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.06), new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.6 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.0142, 0.06);
  g.add(pad);
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.014, -0.108);
  g.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.21, 0.006, 3, 0.005), body());
  lid.position.y = 0.105;
  hinge.add(lid);
  const screen = screenMesh(0.296, 0.185);
  screen.position.set(0, 0.105, 0.0032);
  hinge.add(screen);
  const open = (e) => { hinge.rotation.x = Math.PI / 2 - (Math.PI / 2 + 0.3) * e; };
  open(0);
  return { g, screen, ar: 0.296 / 0.185, open };
}

/* phone, standing */
export function phone() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.078, 0.162, 0.009, 4, 0.011), body()));
  const cam = new THREE.Mesh(new RoundedBoxGeometry(0.032, 0.032, 0.004, 3, 0.007), body());
  cam.position.set(-0.016, 0.056, -0.0055);
  g.add(cam);
  const screen = screenMesh(0.071, 0.154);
  screen.position.z = 0.0047;
  g.add(screen);
  return { g, screen, ar: 0.071 / 0.154 };
}

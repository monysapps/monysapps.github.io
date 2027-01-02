// Toon 3D story engine. Everything is a pure function of time, so any frame can be rendered alone or in parallel.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const W = 1920, H = 1080, TAU = Math.PI * 2;

// ---------- maths ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ramp = (t, a, b) => clamp((t - a) / (b - a));
export const ease = k => k * k * (3 - 2 * k);
export const out = k => 1 - Math.pow(1 - clamp(k), 3);
export const back = k => { k = clamp(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };   // overshoots, then settles
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const mix = (a, b, k) => {           // blend two poses or faces
  const o = { ...a }, D = { ...FACE, ...POSE };   // a value missing from `a` means its resting default, not zero
  for (const q in b) o[q] = Array.isArray(b[q]) ? b[q].map((v, i) => lerp((a[q] ?? D[q])?.[i] ?? 0, v, k))
    : typeof b[q] === 'number' ? lerp(a[q] ?? D[q] ?? 0, b[q], k) : k > 0.5 ? b[q] : a[q] ?? D[q];
  return o;
};

// ---------- materials ----------
const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
export const rim = { value: new THREE.Color(0x332a22) };
export function toon(color, { rimLit = false, ...o } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  if (rimLit) m.onBeforeCompile = s => {
    s.uniforms.uRim = rim;
    s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
      `float rk = 1. - saturate(dot(normalize(vViewPosition), normal)); outgoingLight += uRim * smoothstep(.60, .66, rk);\n#include <opaque_fragment>`);
  };
  return m;
}
const ink = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: 0.0042 }, c: { value: new THREE.Color(0x17111f) } },
  vertexShader: `uniform float w; void main(){ vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.);
    vec3 n = normalize(normalMatrix*normal); p.xy += n.xy*vec2(.5625,1.)*w*p.w*clamp(4./p.w,.3,1.25); gl_Position = p; }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); }`,
});
const hulls = new Map();
function hull(g) {                          // smooth-normal copy, so box corners do not split the outline
  if (!hulls.has(g)) {
    const h = new THREE.BufferGeometry(); h.setAttribute('position', g.attributes.position.clone());
    if (g.index) h.setIndex(g.index.clone());
    const m = mergeVertices(h, 1e-4); m.computeVertexNormals(); hulls.set(g, m);
  }
  return hulls.get(g);
}
export function mesh(geo, color, { at, rot, scale, line = true, cast = true, parent, mat, ...o } = {}) {
  const m = new THREE.Mesh(geo, mat || toon(color, o));
  if (at) m.position.set(...at); if (rot) m.rotation.set(...rot);
  if (scale) Array.isArray(scale) ? m.scale.set(...scale) : m.scale.setScalar(scale);
  m.castShadow = cast; m.receiveShadow = true;
  if (line) { const l = new THREE.Mesh(hull(geo), ink); m.add(l); }
  if (parent) parent.add(m);
  return m;
}
export const box = (x, y, z, r = 0.02) => r ? new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.01, y / 2.01, z / 2.01)) : new THREE.BoxGeometry(x, y, z);
export const ball = (r, a = 28, b = 20) => new THREE.SphereGeometry(r, a, b);
export const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
export const pill = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 16);
export function drawn(w, h, fn) {           // texture painted with 2D canvas
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const sky = (...stops) => drawn(16, 512, (g, w, h) => {
  const a = g.createLinearGradient(0, 0, 0, h); stops.forEach((c, i) => a.addColorStop(i / (stops.length - 1), c)); g.fillStyle = a; g.fillRect(0, 0, w, h);
});

// ---------- faces ----------
const FW = 560, FH = 504, hex = c => '#' + new THREE.Color(c).getHexString();
export const FACE = { eye: 1, lid: 0.12, lidA: 0, px: 0, py: 0, pup: 1, brow: 0, browA: 0, mouth: 'flat', mw: 1, sweat: 0, blush: 0, tear: 0, wide: 0 };
function paintFace(g, f, ch) {
  g.clearRect(0, 0, FW, FH); g.lineCap = g.lineJoin = 'round'; const dark = '#1b1424', lidC = hex(ch.lid);
  for (const s of [-1, 1]) {
    const x = FW / 2 + s * 94, y = 236, rx = 60 * (1 + f.wide * .12), ry = 76 * (1 + f.wide * .16) * Math.max(f.eye, 0.02);
    if (f.blush) { g.fillStyle = `rgba(235,70,90,${.28 * f.blush})`; g.beginPath(); g.ellipse(x + s * 42, y + 98, 40, 22, 0, 0, TAU); g.fill(); }
    if (f.eye < 0.1) { g.strokeStyle = dark; g.lineWidth = 10; g.beginPath(); g.arc(x, y - 22, 54, .7, Math.PI - .7); g.stroke(); }
    else {
      g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); g.clip();
      const pr = 27 * f.pup, cx = x - s * 7 + f.px * 30, cy = y + f.py * 34;
      g.fillStyle = dark; g.beginPath(); g.arc(cx, cy, pr, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + pr * .35, cy - pr * .38, pr * .3, 0, TAU); g.fill();
      if (f.lid > 0) { g.translate(x, y - ry + f.lid * ry * 2); g.rotate(s * f.lidA); g.fillStyle = lidC; g.fillRect(-120, -260, 240, 260); g.fillStyle = dark; g.fillRect(-120, -4, 240, 9); }
      g.restore(); g.strokeStyle = dark; g.lineWidth = 8; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.stroke();
    }
    g.save(); g.translate(x + s * 2, 136 - f.brow * 30); g.rotate(s * -f.browA); g.strokeStyle = hex(ch.browC); g.lineWidth = 17; g.beginPath(); g.moveTo(-46, 4); g.quadraticCurveTo(0, -12, 46, 4); g.stroke(); g.restore();
    if (f.tear) { g.fillStyle = `rgba(150,215,255,${f.tear})`; g.beginPath(); g.ellipse(x + s * 30, y + 84, 11, 17, 0, 0, TAU); g.fill(); }
  }
  const x = FW / 2, y = 378, w = 52 * f.mw; g.strokeStyle = dark; g.lineWidth = 10; g.beginPath();
  const open = (h, teeth) => { g.fillStyle = '#5a1528'; g.fill(); g.save(); g.clip(); if (teeth) { g.fillStyle = '#fffdf6'; g.fillRect(x - 120, y - 40, 240, 40 + teeth); } g.fillStyle = '#e5566d'; g.beginPath(); g.ellipse(x, y + h, w * .7, h * .5, 0, 0, TAU); g.fill(); g.restore(); };
  const M = {
    flat() { g.moveTo(x - w, y); g.lineTo(x + w, y); }, smile() { g.moveTo(x - w, y - 10); g.quadraticCurveTo(x, y + 34, x + w, y - 10); },
    smirk() { g.moveTo(x - w * .8, y + 6); g.quadraticCurveTo(x + w * .3, y + 18, x + w * 1.1, y - 20); },
    frown() { g.moveTo(x - w, y + 16); g.quadraticCurveTo(x, y - 24, x + w, y + 16); },
    wobble() { g.moveTo(x - w, y + 6); for (let i = 1; i <= 24; i++) g.lineTo(x - w + w * 2 * i / 24, y + 6 * Math.cos(i / 24 * TAU * 2)); },
    grin() { g.moveTo(x - w * 1.25, y - 20); g.quadraticCurveTo(x, y - 6, x + w * 1.25, y - 20); g.quadraticCurveTo(x, y + 88, x - w * 1.25, y - 20); g.closePath(); g.save(); open(46, 8); g.restore(); g.beginPath(); g.moveTo(x - w * 1.25, y - 20); g.quadraticCurveTo(x, y - 6, x + w * 1.25, y - 20); g.quadraticCurveTo(x, y + 88, x - w * 1.25, y - 20); g.closePath(); },
    o() { g.ellipse(x, y + 8, 22 * f.mw, 28 * f.mw, 0, 0, TAU); g.fillStyle = '#5a1528'; g.fill(); },
    gasp() { g.ellipse(x, y + 22, 40 * f.mw, 56 * f.mw, 0, 0, TAU); open(64, 0); g.beginPath(); g.ellipse(x, y + 22, 40 * f.mw, 56 * f.mw, 0, 0, TAU); },
  }; M[f.mouth](); g.stroke();
  if (ch.glasses) { g.strokeStyle = '#2b2233'; g.lineWidth = 13; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 94, 240, 82, 84, 0, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(x - 14, 226); g.lineTo(x + 14, 226); g.stroke(); }
  if (ch.shades) { g.fillStyle = '#16121c'; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * 96 - 90, 148, 180, 176, [22, 22, 70, 70]); g.fill(); } g.fillRect(x - 30, 186, 60, 22); g.fillStyle = 'rgba(255,255,255,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 96 - 50, 190); g.lineTo(x + s * 96 - 20, 190); g.lineTo(x + s * 96 - 52, 262); g.lineTo(x + s * 96 - 68, 262); g.fill(); } }
  if (ch.stache) { g.strokeStyle = '#1d1730'; g.lineWidth = 13; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 4, 338); g.bezierCurveTo(x + s * 50, 322, x + s * 74, 372, x + s * 108, 350); g.bezierCurveTo(x + s * 128, 334, x + s * 114, 312, x + s * 98, 322); g.stroke(); } }
  if (f.sweat) { g.save(); g.translate(470, 120 + 120 * f.sweat); g.fillStyle = '#9fe0ff'; g.strokeStyle = dark; g.lineWidth = 6; g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(26, 6, 0, 18); g.quadraticCurveTo(-26, 6, 0, -34); g.fill(); g.stroke(); g.restore(); }
}

// ---------- characters ----------
export const POSE = { armL: [.05, .14, .18], armR: [.05, .14, .18], legL: [0, 0], legR: [0, 0], torso: [0, 0, 0], head: [0, 0, 0], y: 0, reachL: 1, reachR: 1 };   // arms: [forward, out, elbow, twist-in]; L is the +x side; raised arms need negative 'out' to clear the big head
export const P = {
  hips: { armL: [0, .85, 1.65, 1.45], armR: [0, .85, 1.65, 1.45] }, shrug: { armL: [.25, .4, 1.75, -.85], armR: [.25, .4, 1.75, -.85], torso: [-.04, 0, 0] },
  crossed: { armL: [.42, .2, 1.5, 1.2], armR: [.55, .2, 1.5, 1.2] }, up: { armL: [2.8, -.6, .12], armR: [2.8, -.6, .12], reachL: 1.25, reachR: 1.25 },
  point: { armR: [2.7, -.6, .05], reachR: 1.3 }, sit: { legL: [1.5, 1.5], legR: [1.5, 1.5], y: -.02 }, table: { armL: [.95, -.05, .65], armR: [.95, -.05, .65] },
};
const HR = .36;
export class Character {
  constructor({ skin = 0xf08a72, top = 0xe7ab2f, pants = 0x2f3a5f, shoe = 0xf4efe6, hair = 0x3a2433, style = 'short', size = 1, hood = false, glasses = false, shades = false, seed = 1, flat = null, hatC = null, stache = false, coat = null, fur = null, scarf = null, skirt = .3 } = {}) {
    if (coat) top = coat;
    const g = this.g = new THREE.Group(), M = (c) => flat !== null ? new THREE.MeshBasicMaterial({ color: flat }) : toon(c, { rimLit: true }), ms = M(skin), mt = M(top), mp = M(pants), mh = M(hair), line = flat === null;
    Object.assign(this, { seed, size, glasses, shades, stache, lid: new THREE.Color(skin).multiplyScalar(.72), browC: hair }); g.scale.setScalar(size);
    const add = (geo, mat, parent, at, o = {}) => mesh(geo, 0, { mat, parent, at, line, ...o });
    this.hip = new THREE.Group(); this.hip.position.y = .52; g.add(this.hip);
    this.torso = new THREE.Group(); this.hip.add(this.torso);
    add(new THREE.LatheGeometry([[0, -.06], [.15, -.05], [.185, .02], [.18, .2], [.15, .36], [.1, .45], [0, .48]].map(p => new THREE.Vector2(...p)), 24), mt, this.torso, [0, 0, 0], { scale: [1, 1, .82] });
    if (hood) { add(new THREE.TorusGeometry(.125, .05, 10, 24), mt, this.torso, [0, .43, -.02], { rot: [1.35, 0, 0], scale: [1.15, 1, 1] }); for (const s of [-1, 1]) add(pill(.009, .09), M(0xfff6e0), this.torso, [s * .05, .31, .148], { rot: [-.12, 0, 0], line: false }); add(box(.2, .1, .05, .03), mt, this.torso, [0, .1, .135]); }
    this.head = new THREE.Group(); this.head.position.y = .45; this.torso.add(this.head);
    const hd = this.skull = new THREE.Group(); hd.position.y = HR * .9; this.head.add(hd); add(ball(HR, 36, 28), ms, hd, [0, 0, 0], { scale: [1.06, 1, 1] });
    for (const s of [-1, 1]) add(ball(.07, 14, 10), ms, hd, [s * HR * 1.04, -.03, 0], { scale: [.6, 1, .8] });
    this.cv = document.createElement('canvas'); this.cv.width = FW; this.cv.height = FH; this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.fm = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true }); if (line) { const f = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.012, 32, 28, Math.PI / 2 - 1, 2, .62, 1.8), this.fm); f.scale.x = 1.06; f.renderOrder = 2; hd.add(f); }
    const H = { cap: (r, a, tilt, mat) => add(new THREE.SphereGeometry(HR * r, 30, 14, 0, TAU, 0, a), mat, hd, [0, 0, 0], { rot: [tilt, 0, 0], scale: [1.07, 1, 1.02], side: 2 }) };
    if (style === 'beanie') { const b = M(hatC ?? 0x26415f), c = H.cap(1.09, 1.12, -.3, b); c.material.side = 2; add(new THREE.TorusGeometry(HR * .99, .05, 10, 36), b, hd, [0, .135, -.05], { rot: [Math.PI / 2 - .3, 0, 0], scale: [1.06, 1.02, 1] }); add(ball(.085, 16, 12), M(0xf6efe0), hd, [0, HR * 1.14, -.13]); for (const s of [-1, 1]) add(ball(.07, 12, 8), mh, hd, [s * .31, .07, .12], { scale: [.6, 1.1, .9] }); }
    else if (style !== 'bald') {
      const c = H.cap(1.07, 1.35, -.55, mh); c.material.side = 2;
      if (style === 'short') for (let i = 0; i < 6; i++) add(ball(.1, 12, 8), mh, hd, [(-.5 + i / 5) * .5, .28 - Math.abs(i - 2.5) * .022, .16], { scale: [1, .8, 1] });
      if (style === 'bun') add(ball(.15), mh, hd, [0, .4, -.14]);
      if (style === 'pigtails') { for (const s of [-1, 1]) { add(ball(.13), mh, hd, [s * .42, .1, -.06], { scale: [.85, 1.25, .85] }); add(ball(.05, 12, 8), M(0xffd24a), hd, [s * .34, .2, -.05]); } add(ball(.15), mh, hd, [.07, .27, .17], { scale: [1.5, .5, .8], rot: [0, 0, -.2] }); }
      if (style === 'braids') for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) add(ball(.085 - i * .009, 12, 8), mh, hd, [s * (.35 - i * .012), -.1 - i * .105, .1 + i * .01]); add(ball(.04, 10, 8), M(0xfff3d0), hd, [s * .31, -.5, .14]); add(ball(.16), mh, hd, [s * .13, .27, .17], { scale: [1.2, .5, .8], rot: [0, 0, -s * .3] }); }
      if (style === 'tophat') { const k = M(0x1d1730); add(cyl(.5, .5, .035, 36), k, hd, [0, .24, -.04], { rot: [-.12, 0, 0] }); add(cyl(.33, .29, .62, 32), k, hd, [0, .55, -.08], { rot: [-.12, 0, 0] }); add(cyl(.302, .297, .1, 32), M(0xd9a53a), hd, [0, .31, -.05], { rot: [-.12, 0, 0] }); }
      if (style === 'curly') for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? .3 : .22; add(ball(.12, 12, 8), mh, hd, [Math.cos(a) * r, .24 + (i % 2 ? 0 : .1), Math.sin(a) * r * .8 - .05]); }
      if (style === 'long') { add(pill(.29, .22), mh, hd, [0, -.1, -.14], { scale: [1.1, 1, .7] }); add(ball(.16), mh, hd, [-.1, .26, .17], { scale: [1.5, .5, .8], rot: [0, 0, .25] }); }
    }
    this.up = [];                            // props that must hang straight down whatever the arm does
    if (coat) { this.coat = add(new THREE.LatheGeometry([[.17, .1], [.19, 0], [.2 + skirt * .2, -skirt], [.18 + skirt * .2, -skirt - .01]].map(p => new THREE.Vector2(...p)), 24), mt, this.hip, [0, 0, 0], { scale: [1, 1, .85] }); this.coat.material.side = 2; for (let i = 0; i < 3; i++) add(ball(.016, 8, 6), M(0x2a2030), this.torso, [0, .08 + i * .1, .158 - i * .004], { line: false }); }
    if (fur) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; add(ball(.072, 10, 8), M(fur), this.torso, [Math.cos(a) * .15, .42, Math.sin(a) * .13]); }
    if (scarf) { add(new THREE.TorusGeometry(.13, .055, 10, 24), M(scarf), this.torso, [0, .42, 0], { rot: [1.5, 0, 0], scale: [1.1, 1, 1] }); add(box(.1, .26, .04, .02), M(scarf), this.torso, [.08, .28, .165], { rot: [-.1, 0, .12] }); }
    const arm = s => { const a = new THREE.Group(); a.position.set(s * .15, .37, 0); this.torso.add(a); add(pill(.054, .2), mt, a, [0, -.11, 0]); const e = new THREE.Group(); e.position.y = -.24; a.add(e); add(pill(.05, .15), mt, e, [0, -.08, 0]); const h = new THREE.Group(); h.position.y = -.23; e.add(h); add(ball(.07, 16, 12), ms, h, [0, 0, 0]); add(ball(.032, 10, 8), ms, h, [-s * .055, .01, .035]); return { a, e, h, s }; };
    const leg = s => { const a = new THREE.Group(); a.position.set(s * .09, 0, 0); this.hip.add(a); add(pill(.072, .18), mp, a, [0, -.12, 0]); const k = new THREE.Group(); k.position.y = -.25; a.add(k); add(pill(.064, .16), mp, k, [0, -.1, 0]); add(box(.13, .09, .22, .04), M(shoe), k, [0, -.225, .035]); return { a, k }; };
    this.L = arm(1); this.R = arm(-1); this.lL = leg(1); this.lR = leg(-1);
  }
  set(t, { at, ry, pose = {}, face = {}, still = 0, blink = true } = {}) {
    this.g.visible = true; if (at) this.g.position.set(...at); this.g.rotation.set(0, ry ?? this.g.rotation.y, 0);
    const p = { ...POSE, ...pose }, f = { ...FACE, ...face }, br = Math.sin(t * 2.3 + this.seed * 2) * (1 - still), sway = Math.sin(t * 1.1 + this.seed * 5) * (1 - still);
    this.hip.position.set(0, .52 + p.y, 0); this.hip.rotation.x = 0; this.torso.rotation.set(p.torso[0] + br * .012, p.torso[1], p.torso[2] + sway * .014); this.torso.scale.set(1 + br * .008, 1 + br * .012, 1 + br * .01);
    this.head.rotation.set(p.head[0] - br * .016, p.head[1], p.head[2] - sway * .02);
    for (const [A, q] of [[this.L, p.armL], [this.R, p.armR]]) { A.a.rotation.set(-q[0], -A.s * (q[3] || 0), A.s * (q[1] + br * .02), 'ZXY'); A.e.rotation.set(-q[2], 0, 0); const k = A === this.L ? p.reachL : p.reachR; A.a.scale.y = k; A.h.scale.y = 1 / k; }
    for (const [A, q] of [[this.lL, p.legL], [this.lR, p.legR]]) { A.a.rotation.x = -q[0]; A.k.rotation.x = q[1]; }
    if (this.coat) this.coat.visible = p.legL[0] < .8 || p.legR[0] < .8; this.fix();
    if (blink) { const b = (t + this.seed * 1.37) % 3.1; if (b < .13) f.eye *= Math.abs(b - .065) / .065; }
    const key = JSON.stringify(Object.values(f).map(v => typeof v === 'number' ? Math.round(v * 200) : v)); if (key !== this.key) { this.key = key; paintFace(this.cv.getContext('2d'), f, this); this.tex.needsUpdate = true; }
    return this;
  }
}

Character.prototype.fix = function () { for (const o of this.up) { o.parent.updateWorldMatrix(true, false); o.parent.getWorldQuaternion(o.quaternion).invert().multiply(this.g.quaternion); } };   // call again after turning c.g by hand
export const run = (t, f = 2.9, lean = .28) => { const a = t * f * Math.PI, s = Math.sin(a), c = Math.cos(a), leg = (s, c) => [s * .95, Math.max(0, c) * 1.25 + .15]; return { legL: leg(s, -c), legR: leg(-s, c), armL: [-s * .9, .15, 1.3], armR: [s * .9, .15, 1.3], torso: [lean, s * .12, 0], head: [-lean * .6, 0, 0], y: Math.abs(c) * .07 }; };
export const walk = (t, f = 1.7) => { const a = t * f * Math.PI, s = Math.sin(a), c = Math.cos(a), leg = (s, c) => [s * .5, Math.max(0, c) * .6]; return { legL: leg(s, -c), legR: leg(-s, c), armL: [-s * .35, .12, .35], armR: [s * .35, .12, .35], torso: [.04, s * .06, 0], y: Math.abs(c) * .03 }; };

// ---------- fire ----------
let glowT; const glowTex = () => glowT ??= drawn(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); [[0, 1], [.15, .55], [.4, .17], [1, 0]].forEach(([a, b]) => r.addColorStop(a, `rgba(255,255,255,${b})`)); g.fillStyle = r; g.fillRect(0, 0, w, w); });
export const glow = (c, size, o = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o })); s.scale.setScalar(size); s.base = size; return s; };
export class Flame {
  constructor(r = .06, { light = 0, reach = 7, halo = 11 } = {}) { const g = this.g = new THREE.Group(), L = [[0, -.9], [.7, -.55], [1, 0], [.72, .75], [.3, 1.6], [0, 2.3]], f = (c, k) => { const m = new THREE.Mesh(new THREE.LatheGeometry(L.map(p => new THREE.Vector2(p[0] * r * k, p[1] * r * k)), 16), new THREE.MeshBasicMaterial({ color: c })); g.add(m); return m; }; this.a = f(0xff8a1f, 1); this.b = f(0xffe27a, .62); this.b.position.z = r * .45; this.h = glow(0xffa040, r * halo, .8); g.add(this.h); if (light) { this.l = new THREE.PointLight(0xffa550, 0, reach, 1.3); this.p = light; g.add(this.l); } }
  set(t, k = 1) { const w = 1 + Math.sin(t * 19) * .07 + Math.sin(t * 31 + 1) * .05; this.a.visible = this.b.visible = this.h.visible = k > .02; this.a.scale.set(k, k * w, k); this.b.scale.set(k, k * (2 - w), k); this.h.scale.setScalar(this.h.base * Math.max(k, .001) * (1 + (w - 1) * .6)); if (this.l) this.l.intensity = this.p * k * (1 + (w - 1) * .5); return this; }
}
export class Lantern {                       // origin is the ring you hold
  constructor(o = { light: 3.2 }) { const g = this.g = new THREE.Group(), I = 0x39313f; mesh(new THREE.TorusGeometry(.04, .01, 8, 18), I, { parent: g, at: [0, -.03, 0] }); mesh(cyl(.03, .1, .07, 16), I, { parent: g, at: [0, -.11, 0] }); mesh(cyl(.105, .105, .035, 16), I, { parent: g, at: [0, -.37, 0] }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; mesh(cyl(.009, .009, .22, 6), I, { parent: g, at: [Math.cos(a) * .088, -.25, Math.sin(a) * .088], line: false }); } this.gl = mesh(cyl(.08, .08, .21, 16), 0, { parent: g, at: [0, -.25, 0], line: false, cast: false, mat: new THREE.MeshBasicMaterial({ color: 0xffc872, transparent: true, opacity: .25, depthWrite: false }) }); this.f = new Flame(.036, { halo: 17, ...o }); this.f.g.position.y = -.29; g.add(this.f.g); }
  set(t, k = 1) { this.f.set(t, k); this.gl.material.opacity = .1 + .22 * k; this.gl.material.color.set(k > .02 ? 0xffc872 : 0x8fa3c4); return this; }
}
export class Match { constructor(o = {}) { const g = this.g = new THREE.Group(); mesh(cyl(.011, .011, .24, 8), 0xe9cf9a, { parent: g, at: [0, .1, 0] }); this.tip = mesh(ball(.021, 10, 8), 0xc7372f, { parent: g, at: [0, .23, 0] }); this.f = new Flame(.032, { halo: 15, ...o }); this.f.g.position.y = .275; g.add(this.f.g); } set(t, k = 0) { this.f.set(t, k); this.tip.material.color.set(k > .02 ? 0x2a1a1a : 0xc7372f); return this; } }

export class Dog {
  constructor({ coat = 0xf3dcb0, patch = 0xa9683a, tag = 'FIBBS' } = {}) {
    const g = this.g = new THREE.Group(), C = toon(coat, { rimLit: true }), B = toon(patch, { rimLit: true }), K = toon(0x1b1424), a = (geo, mat, parent, at, o = {}) => mesh(geo, 0, { mat, parent, at, ...o });
    this.body = new THREE.Group(); this.body.position.y = .36; g.add(this.body); a(pill(.17, .34), C, this.body, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); a(ball(.14), B, this.body, [.06, .08, -.14], { scale: [1, .8, 1.2] });
    this.legs = []; for (const [x, z] of [[.1, .17], [-.1, .17], [.1, -.19], [-.1, -.19]]) { const l = new THREE.Group(); l.position.set(x, -.08, z); this.body.add(l); a(pill(.05, .16), C, l, [0, -.12, 0]); a(ball(.062, 12, 8), C, l, [0, -.235, .02], { scale: [1, .7, 1.25] }); this.legs.push(l); }
    this.tail = new THREE.Group(); this.tail.position.set(0, .1, -.32); this.body.add(this.tail); a(pill(.035, .2), B, this.tail, [0, .12, -.05], { rot: [-.4, 0, 0] });
    this.head = new THREE.Group(); this.head.position.set(0, .2, .27); this.body.add(this.head);
    a(ball(.21), C, this.head, [0, .12, .03], { scale: [1, .95, .95] }); a(ball(.115), C, this.head, [0, .06, .2], { scale: [1.05, .8, 1.1] }); a(ball(.042, 14, 10), K, this.head, [0, .115, .315], { scale: [1.3, .9, .8] });
    a(ball(.1), B, this.head, [.1, .17, .09], { scale: [.85, 1.05, .95], line: false });
    this.ears = [1, -1].map(s => { const e = new THREE.Group(); e.position.set(s * .15, .27, 0); this.head.add(e); a(pill(.062, .13), B, e, [s * .05, -.08, 0], { scale: [1, 1, .5], rot: [0, 0, s * .35] }); return e; });
    for (const s of [1, -1]) { a(ball(.036, 14, 10), K, this.head, [s * .085, .17, .2], { line: false }); a(ball(.012, 8, 6), toon(0xffffff, { emissive: 0xffffff }), this.head, [s * .085 + .012, .185, .232], { line: false }); }
    a(new THREE.TorusGeometry(.145, .03, 10, 28), toon(0xd63d3d, { rimLit: true }), this.body, [0, .15, .235], { rot: [Math.PI / 2 - .75, 0, 0] });
    this.tag = new THREE.Group(); this.tag.position.set(0, .05, .425); this.body.add(this.tag);
    const tx = drawn(512, 512, (c, w) => { c.fillStyle = '#f2c33c'; c.fillRect(0, 0, w, w); c.strokeStyle = '#a9761a'; c.lineWidth = 16; c.beginPath(); c.arc(256, 256, 214, 0, TAU); c.stroke(); c.fillStyle = '#4a2d08'; c.textAlign = 'center'; c.font = '900 128px Inter'; c.fillText(tag, 256, 302, 370); });
    a(cyl(.062, .062, .014, 32), toon(0xf2c33c), this.tag, [0, -.05, 0], { rot: [Math.PI / 2, 0, 0] }); const d = new THREE.Mesh(new THREE.CircleGeometry(.06, 32), new THREE.MeshToonMaterial({ map: tx, gradientMap: grad })); d.position.set(0, -.05, .009); this.tag.add(d);
    this.paper = new THREE.Group(); this.paper.position.set(0, .0, .3); this.head.add(this.paper); const pt = drawn(256, 320, (c, w, h) => { c.fillStyle = '#fffdf4'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * .7); for (let i = 0; i <= 8; i++) c.lineTo(w - i * w / 8, h * (.72 + (i % 2) * .2)); c.fill(); c.strokeStyle = '#7fa6d8'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(24, 90 + i * 26); c.lineTo(w - 30 - rnd(i) * 70, 90 + i * 26); c.stroke(); } c.fillStyle = '#1b1424'; c.font = '800 38px Inter'; c.fillText('HOMEWO', 24, 56); });
    const pp = new THREE.Mesh(new THREE.PlaneGeometry(.3, .375), new THREE.MeshBasicMaterial({ map: pt, transparent: true, side: 2, alphaTest: .5 })); pp.position.set(0, -.1, .02); pp.rotation.x = -.15; this.paperMat = pp.material; this.paper.add(pp);
    this.shades = new THREE.Group(); this.head.add(this.shades); for (const s of [1, -1]) a(box(.13, .085, .03, .02), K, this.shades, [s * .08, .175, .225], { rot: [0, s * .25, 0] }); a(box(.06, .02, .02, .005), K, this.shades, [0, .195, .245]);
  }
  set(t, { at, ry, sit = 0, head = [0, 0, 0], wag = 1, paper = false, shades = false } = {}) {
    this.g.visible = true; if (at) this.g.position.set(...at); if (ry !== undefined) this.g.rotation.y = ry;
    this.body.rotation.x = -sit * .62; this.body.position.y = .36 - sit * .045; this.head.rotation.set(head[0] + sit * .62 + Math.sin(t * 2.6) * .02, head[1], head[2]); this.tag.rotation.x = sit * .62; this.tag.rotation.z = Math.sin(t * 5) * .08;
    this.legs.forEach((l, i) => l.rotation.x = i < 2 ? sit * .62 : -sit * .85); this.tail.rotation.z = Math.sin(t * 15) * .6 * wag; this.ears.forEach((e, i) => e.rotation.z = (i ? 1 : -1) * Math.abs(Math.sin(t * 7)) * .12 * wag);
    this.paper.visible = paper; this.shades.visible = shades; return this;
  }
}

// ---------- props ----------
export function car(color = 0x4a90c2, sporty = false) {
  const g = new THREE.Group(), h = sporty ? .34 : .46; mesh(box(1.15, h, 2.5, .14), color, { parent: g, at: [0, .28 + h / 2, 0] });
  if (!sporty) mesh(box(.98, .46, 1.2, .14), color, { parent: g, at: [0, .28 + h + .18, -.12] });
  else { mesh(box(.9, .06, 1, .02), 0x23202d, { parent: g, at: [0, .28 + h, -.2] }); mesh(box(.95, .34, .04, .02), 0xbfe6f5, { parent: g, at: [0, .28 + h + .15, .36], rot: [-.45, 0, 0], transparent: true, opacity: .55 }); for (const s of [1, -1]) mesh(box(.38, .42, .12, .05), 0xf1e3cf, { parent: g, at: [s * .22, .28 + h + .16, -.62], rot: [-.15, 0, 0] }); }
  if (!sporty) { for (const s of [1, -1]) mesh(box(.02, .28, .95, .01), 0xbfe6f5, { parent: g, at: [s * .495, .97, -.12], line: false }); for (const z of [.49, -.73]) mesh(box(.8, .28, .02, .01), 0xbfe6f5, { parent: g, at: [0, .97, z], line: false }); }
  for (const [x, z] of [[.53, .78], [-.53, .78], [.53, -.78], [-.53, -.78]]) { mesh(cyl(.25, .25, .18), 0x24212c, { parent: g, at: [x, .25, z], rot: [0, 0, Math.PI / 2] }); mesh(cyl(.13, .13, .2, 12), 0xd8dbe2, { parent: g, at: [x, .25, z], rot: [0, 0, Math.PI / 2], line: false }); }
  for (const s of [1, -1]) { mesh(ball(.085, 14, 10), 0xfff3b8, { parent: g, at: [s * .38, .3 + h * .6, 1.23], scale: [1.2, 1, .5], emissive: 0x665522 }); mesh(box(.2, .08, .04, .02), 0xd23b3b, { parent: g, at: [s * .38, .3 + h * .65, -1.25] }); }
  if (sporty) { mesh(box(1.2, .05, .28, .02), color, { parent: g, at: [0, .84, -1.15] }); for (const s of [1, -1]) mesh(box(.05, .2, .1, .01), 0x23202d, { parent: g, at: [s * .4, .72, -1.13] }); mesh(box(.22, .01, 2.3, .004), 0xfff8e8, { parent: g, at: [0, .285 + h, 0], line: false }); }
  return g;
}
export function tree(s = 1, leaf = 0x4f9f4a) { const g = new THREE.Group(); mesh(cyl(.1, .15, 1.1, 10), 0x7a5136, { parent: g, at: [0, .55, 0] }); for (const [x, y, z, r] of [[0, 1.65, 0, .75], [.45, 1.35, .1, .5], [-.45, 1.4, -.1, .52]]) mesh(new THREE.IcosahedronGeometry(r, 2), leaf, { parent: g, at: [x, y, z] }); g.scale.setScalar(s); return g; }
export function house(wall, roof, { w = 4, h = 2.4, d = 3, door = 0x8c3f34 } = {}) {
  const g = new THREE.Group(); mesh(box(w, h, d, .03), wall, { parent: g, at: [0, h / 2, 0] }); const s = new THREE.Shape([[-w / 2 - .3, 0], [w / 2 + .3, 0], [0, 1.5]].map(p => new THREE.Vector2(...p)));
  g.roof = mesh(new THREE.ExtrudeGeometry(s, { depth: d + .5, bevelEnabled: false }), roof, { parent: g, at: [0, h, -d / 2 - .25] }); mesh(box(.75, 1.5, .08, .02), door, { parent: g, at: [0, .75, d / 2 + .03] });
  for (const x of [-1.25, 1.25]) { mesh(box(.95, .9, .08, .02), 0xfffaf0, { parent: g, at: [x, 1.35, d / 2 + .02] }); mesh(box(.78, .73, .1, .01), 0x9fd3ea, { parent: g, at: [x, 1.35, d / 2 + .03], line: false }); mesh(box(.04, .73, .12, 0), 0xfffaf0, { parent: g, at: [x, 1.35, d / 2 + .03], line: false }); } return g;
}
export class Snow {                         // deterministic flakes: position is a function of t
  constructor(n, [x, y, z]) { this.n = n; this.b = [x, y, z]; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.028, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), n); this.m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif (-mvPosition.z < 3.2) gl_Position = vec4(2., 2., 2., 1.);'); };   /* no flakes on the lens */ this.m.frustumCulled = false; this.o = new THREE.Object3D(); }
  set(t, amount = 1, speed = .9) { const [x, y, z] = this.b; for (let i = 0; i < this.n; i++) { const f = (rnd(i) * y + 40 - t * speed * (.7 + rnd(i + .5) * .6)) % y; this.o.position.set((rnd(i + 9) - .5) * x + Math.sin(t * 1.4 + i) * .15, f, (rnd(i + 77) - .5) * z); this.o.scale.setScalar(i / this.n < amount ? .6 + rnd(i + 3) : 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.instanceMatrix.needsUpdate = true; this.m.visible = amount > 0; }
}
export function stage({ bg, sun = [4, 7, 5], sunC = 0xfff0d8, sunI = 2.6, sky: s = 0xcfe4ff, ground = 0xc9a98a, amb = 1.7, span = 7, fog } = {}) {
  const sc = new THREE.Scene(); sc.background = bg?.isTexture ? bg : new THREE.Color(bg ?? 0xcfe4ff); if (fog) sc.fog = new THREE.Fog(...fog);
  const d = sc.sun = new THREE.DirectionalLight(sunC, sunI); d.position.set(...sun); d.castShadow = true; d.shadow.mapSize.set(4096, 4096); Object.assign(d.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .1, far: 30 }); d.shadow.bias = -.0006; d.shadow.normalBias = .05;
  sc.add(d, d.target); sc.hemi = new THREE.HemisphereLight(s, ground, amb); sc.add(sc.hemi); return sc;
}

// ---------- player ----------
export class Player {
  constructor(film) {
    this.film = film; this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); this.r.setSize(W, H, false); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(35, W / H, .05, 120); this.c = document.createElement('canvas'); this.c.width = W; this.c.height = H; this.g = this.c.getContext('2d'); document.body.append(this.c);
  }
  frame(t) {
    const { shots } = this.film, g = this.g; let i = shots.length - 1; while (i > 0 && t < shots[i].at) i--; const s = shots[i], end = shots[i + 1]?.at ?? this.film.duration, l = t - s.at, u = clamp(l / (end - s.at));
    if (s.card) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); s.card(g, l, u); return s.name; }
    const set = this.film.sets[s.set]; set.reset(t); rim.value.set(set.rim ?? 0x332a22); const c = s.cam(u, l, t); s.act?.(u, l, t);
    for (const ch of set.cast) if (ch.fm) ch.fm.color.set(set.tint ?? 0xffffff);
    const sh = c.shake || 0, n = k => (Math.sin(t * 53 + k * 9) + Math.sin(t * 37 + k * 5)) * .5 * sh, hand = k => Math.sin(t * .9 + k * 4) * .006;   // slight handheld drift keeps still shots alive
    this.cam.fov = c.fov ?? 32; this.cam.position.set(c.p[0] + n(1) + hand(1), c.p[1] + n(2) + hand(2), c.p[2]); this.cam.lookAt(c.l[0] + n(3) * .5, c.l[1] + n(4) * .5, c.l[2]); this.cam.rotateZ(c.roll || 0); this.cam.updateProjectionMatrix();
    this.r.render(set.scene, this.cam); g.globalAlpha = 1; g.drawImage(this.r.domElement, 0, 0);
    const v = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * 1.05); v.addColorStop(0, 'rgba(12,6,24,0)'); v.addColorStop(1, `rgba(12,6,24,${s.vig ?? .42})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
    s.hud?.(g, l, u); if (s.fade) { g.fillStyle = `rgba(0,0,0,${s.fade(l, u)})`; g.fillRect(0, 0, W, H); } return s.name;
  }
}

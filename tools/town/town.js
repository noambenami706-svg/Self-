// ערכת הבנייה של סדרת "In This Town": עיר, דמויות, תאורה, מצלמה וכתוביות. הכול מצויר בקוד ומקורי שלנו.
// דף של פרק טוען את tools/vendor/three.js ואז את הקובץ הזה, ומגדיר Town.start({dur, timing, build, shots}).
(() => {
const T3 = THREE, W = innerWidth, H = innerHeight, PI = Math.PI;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
const sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const out = (a, b, x) => 1 - Math.pow(1 - cl((x - a) / (b - a)), 3);
const back = (a, b, x) => { x = cl((x - a) / (b - a)) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const rnd = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const v3 = a => new T3.Vector3(...a);

const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(42, W / H, .05, 900);
const ren = new T3.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
ren.setSize(W, H); ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap; ren.toneMapping = T3.NeutralToneMapping; ren.toneMappingExposure = 1.0;
document.body.style.cssText = 'margin:0;overflow:hidden;background:#000'; ren.domElement.style.cssText = 'position:absolute;inset:0'; document.body.append(ren.domElement);
const hud = Object.assign(document.createElement('canvas'), { width: W, height: H }); hud.style.cssText = 'position:absolute;inset:0'; document.body.append(hud); const h2 = hud.getContext('2d');

// ---------- חומרים וצורות
const mats = new Map(), geos = new Map();
const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new T3.MeshStandardMaterial({ color: c, roughness: .72, metalness: 0, ...o })); return mats.get(k); };
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
const add = (p, g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; p.add(o); return o; };
const box = (p, w, h, d, c, x, y, z, r = .06, o) => add(p, geo(`b${w},${h},${d},${r}`, () => new T3.RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), typeof c === 'string' ? mat(c, o) : c, x, y, z);
const ball = (p, r, c, x, y, z, o) => add(p, geo('s' + r, () => new T3.SphereGeometry(r, 24, 18)), typeof c === 'string' ? mat(c, o) : c, x, y, z);
const cyl = (p, a, b, h, c, x, y, z, n = 24, o) => add(p, geo(`c${a},${b},${h},${n}`, () => new T3.CylinderGeometry(a, b, h, n)), typeof c === 'string' ? mat(c, o) : c, x, y, z);
const group = (p = scene, x = 0, y = 0, z = 0) => { const g = new T3.Group(); g.position.set(x, y, z); p.add(g); return g; };
const canvasTex = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 4; return t; };
const sign = (p, text, w, h, bg, fg, x, y, z, ry = 0) => { const t = canvasTex(512, Math.round(512 * h / w), (c, a, b) => { c.fillStyle = bg; c.fillRect(0, 0, a, b); c.fillStyle = fg; let f = b * .62; c.font = `${f}px Town`; while (c.measureText(text).width > a * .88) c.font = `${f -= 2}px Town`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, a / 2, b * .54); }); const m = add(p, new T3.PlaneGeometry(w, h), new T3.MeshStandardMaterial({ map: t, roughness: .8 }), x, y, z, false); m.rotation.y = ry; return m; };

// ---------- דמות. face: eyes open|happy|closed|sad|wide, mouth smile|strain|o|sad|flat|grin
function face(c, o) {
  const { eyes = 'open', mouth = 'smile', talk = 0, look = [0, 0], brow = 0, blink = 0, freckles, stache, glasses, skin = '#000' } = o; c.clearRect(0, 0, 256, 256); c.lineCap = c.lineJoin = 'round'; const D = '#23182b';
  c.fillStyle = 'rgba(240,90,90,.28)'; for (const x of [44, 212]) { c.beginPath(); c.ellipse(x, 158, 22, 14, 0, 0, 7); c.fill(); }
  for (const s of [-1, 1]) { const x = 128 + s * 46, y = 108; c.strokeStyle = c.fillStyle = D; c.lineWidth = 11;
    if (eyes === 'happy') { c.beginPath(); c.arc(x, y + 10, 20, PI * 1.12, PI * 1.88); c.stroke(); } else if (eyes === 'closed' || blink > .5 || eyes === 'wink' && s < 0) { c.beginPath(); c.arc(x, y - 6, 20, PI * .15, PI * .85); c.stroke(); }
    else { const k = eyes === 'wide' ? 1.22 : 1; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, 24 * k, 31 * k, 0, 0, 7); c.fill(); c.fillStyle = D; c.beginPath(); c.ellipse(x + look[0] * 9, y + look[1] * 12, 15, 20, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + look[0] * 9 - 5, y + look[1] * 12 - 8, 6, 0, 7); c.fill(); if (eyes === 'sad') { c.fillStyle = skin; c.beginPath(); c.moveTo(x - 32, y - 40); c.lineTo(x + 32, y - 40); c.lineTo(x + 32, y - (s < 0 ? 26 : 8)); c.lineTo(x - 32, y - (s < 0 ? 8 : 26)); c.fill(); } }
    c.strokeStyle = D; c.lineWidth = 10; const by = y - 48 - (eyes === 'wide' ? 10 : 0), b = eyes === 'sad' ? .9 : brow; c.beginPath(); c.moveTo(x - 22, by + (s < 0 ? b : -b) * 9); c.lineTo(x + 22, by + (s < 0 ? -b : b) * 9); c.stroke();
    if (glasses) { c.strokeStyle = glasses; c.lineWidth = 8; c.beginPath(); c.roundRect(x - 37, y - 37, 74, 74, 22); c.stroke(); } }
  if (glasses) { c.beginPath(); c.moveTo(119, 106); c.lineTo(137, 106); c.stroke(); }
  if (freckles) { c.fillStyle = 'rgba(150,80,50,.55)'; for (const [x, y] of [[88, 152], [100, 160], [78, 163], [168, 152], [156, 160], [178, 163]]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } }
  const my = 190; c.strokeStyle = D; c.lineWidth = 9; c.fillStyle = '#7a1f33';
  if (talk > .08) { c.beginPath(); c.ellipse(128, my, 26, 6 + talk * 22, 0, 0, 7); c.fill(); c.fillStyle = '#ff8d96'; c.beginPath(); c.ellipse(128, my + 4 + talk * 12, 15, talk * 9, 0, 0, 7); c.fill(); }
  else if (mouth === 'smile') { c.beginPath(); c.arc(128, my - 20, 28, .35, PI - .35); c.stroke(); } else if (mouth === 'flat') { c.beginPath(); c.moveTo(106, my); c.lineTo(150, my); c.stroke(); }
  else if (mouth === 'sad') { c.beginPath(); c.arc(128, my + 24, 26, PI * 1.2, PI * 1.8); c.stroke(); } else if (mouth === 'o') { c.beginPath(); c.ellipse(128, my, 13, 17, 0, 0, 7); c.fill(); }
  else if (mouth === 'grin') { c.beginPath(); c.moveTo(92, my - 14); c.quadraticCurveTo(128, my + 40, 164, my - 14); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(100, my - 14, 56, 10); }
  else if (mouth === 'strain') { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(88, my - 15, 80, 30, 12); c.fill(); c.stroke(); c.lineWidth = 4; for (const x of [108, 128, 148]) { c.beginPath(); c.moveTo(x, my - 13); c.lineTo(x, my + 13); c.stroke(); } c.beginPath(); c.moveTo(90, my); c.lineTo(166, my); c.stroke(); }
  if (stache) { c.fillStyle = stache; c.beginPath(); c.moveTo(128, 158); c.bezierCurveTo(100, 146, 78, 160, 74, 180); c.bezierCurveTo(96, 184, 116, 180, 128, 171); c.bezierCurveTo(140, 180, 160, 184, 182, 180); c.bezierCurveTo(178, 160, 156, 146, 128, 158); c.fill(); }
}
function person(o = {}) {
  const { skin = '#f0b98d', top = '#ff8a3d', legs = '#3b5b9a', shoes = '#33303f', hair = '#4a2d22', style = 'short', kid = false, scale = kid ? .74 : 1 } = o;
  const root = group(), g = group(root), torso = group(g, 0, .86, 0), head = group(torso, 0, 1.0, 0), hs = kid ? 1.2 : 1;
  box(torso, .98, 1, .52, top, 0, .48, 0, .1); if (o.belt) box(torso, 1, .12, .54, o.belt, 0, .08, 0, .03);
  head.scale.setScalar(hs); box(head, .84, .78, .76, skin, 0, .42, 0, .17);
  const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), fc = cv.getContext('2d'), tex = new T3.CanvasTexture(cv); tex.colorSpace = T3.SRGBColorSpace;
  const fm = add(head, geo('face', () => new T3.PlaneGeometry(.76, .76)), new T3.MeshStandardMaterial({ map: tex, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }), 0, .41, .386, false); fm.castShadow = false;
  const limb = (p, x, y, w, h, d, c, tip, th) => { const l = group(p, x, y, 0); const hh = tip ? h - th + .05 : h; box(l, w, hh, d, c, 0, -hh / 2 + .05, 0, .08); if (tip) box(l, w * 1.02, th, d * 1.04 + (th < .2 ? .12 : 0), tip, 0, -h + .05 + th / 2, th < .2 ? .06 : 0, .06); return l; };
  const aL = limb(torso, -.69, .88, .36, .95, .4, o.sleeve || top, skin, .3), aR = limb(torso, .69, .88, .36, .95, .4, o.sleeve || top, skin, .3);
  const lL = limb(g, -.245, .86, .46, .9, .48, legs, shoes, .19), lR = limb(g, .245, .86, .46, .9, .48, legs, shoes, .19);
  const hb = (w, h, d, x, y, z, r = .1) => box(head, w, h, d, hair, x, y, z, r);
  if (style !== 'bald') { hb(.92, .26, .86, 0, .78, -.01, .12); hb(.92, .5, .2, 0, .56, -.36, .09); }
  if (style === 'messy') [[-.3, .93, .15, .3], [0, 1.0, .1, .34], [.28, .92, .2, .28], [-.12, .94, -.2, .32], [.22, .95, -.18, .3], [-.36, .82, .32, .2], [.1, .84, .36, .22]].forEach(([x, y, z, s], i) => { hb(s, s * .8, s, x, y, z, .08).rotation.set(i * .4, i * .9, i * .3); });
  if (style === 'bun') { ball(head, .24, hair, 0, 1.04, -.12); hb(.14, .4, .5, -.42, .62, -.1); hb(.14, .4, .5, .42, .62, -.1); }
  if (style === 'long') { hb(.16, .85, .6, -.43, .42, -.12); hb(.16, .85, .6, .43, .42, -.12); hb(.9, .9, .18, 0, .38, -.38); }
  if (style === 'pony') hb(.24, .6, .24, 0, .62, -.52, .1).rotation.x = -.4;
  if (o.hat === 'chef') { cyl(head, .42, .4, .22, '#ffffff', 0, .95, 0); for (let i = 0; i < 6; i++) ball(head, .23, '#ffffff', Math.cos(i * PI / 3) * .24, 1.2, Math.sin(i * PI / 3) * .24); ball(head, .27, '#ffffff', 0, 1.3, 0); }
  if (o.hat === 'top') { cyl(head, .62, .62, .07, '#2b2540', 0, .92, 0); cyl(head, .4, .37, .62, '#2b2540', 0, 1.24, 0); cyl(head, .385, .385, .12, '#e0483e', 0, 1.02, 0); }
  if (o.hat === 'cap') { cyl(head, .45, .47, .24, o.hatColor || '#2f7de1', 0, .9, 0); box(head, .6, .07, .4, o.hatColor || '#2f7de1', 0, .82, .5, .03); }
  if (o.apron) { box(torso, .74, 1.05, .05, o.apron, 0, .28, .275, .02); }
  if (o.sash) { const s = box(torso, .2, 1.22, .56, o.sash, 0, .5, .005, .02); s.rotation.z = .72; s.scale.y = 1.02; }
  if (o.tie) { box(torso, .13, .13, .06, o.tie, 0, .88, .27, .02); box(torso, .16, .5, .05, o.tie, 0, .56, .272, .02); }
  if (o.pocket) box(torso, .5, .28, .06, o.pocket, 0, .2, .26, .05);
  root.scale.setScalar(scale); let key = '';
  const sock = group(lR, 0, 0, 0); box(sock, .46, .5, .47, '#ffffff', 0, -.62, 0, .1); for (const y of [-.44, -.58]) box(sock, .475, .07, .485, '#38b26a', 0, y, 0, .03); box(sock, .47, .24, .7, '#ffffff', 0, -.76, .1, .1); box(sock, .48, .25, .2, '#38b26a', 0, -.76, .37, .09); sock.visible = false;
  const P = { sock, shoeR: lR.children[1], root, g, torso, head, aL, aR, lL, lR, scale, tall: 2.7 * scale, base: o,
    hold(m, x = 0, y = -.9, z = .1, right = true) { m.position.set(x, y, z); (right ? aR : aL).add(m); return m; },
    // walk: פאזת הליכה, armL/armR: [סיבוב קדימה, סיבוב הצידה], lie: נטייה, sq: כיווץ
    pose(q = {}) {
      root.visible = true; sock.visible = false; P.shoeR.visible = true; const { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, walk, armL = [0, .06], armR = [0, .06], legL = [0, 0], legR = [0, 0], yaw = 0, pitch = 0, tilt = 0, lean = 0, sq = 0, dangle = 0, t = 0 } = q;
      root.position.set(x, y, z); root.rotation.set(rx, ry, rz, 'YXZ'); g.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5); const sw = walk === undefined ? 0 : Math.sin(walk) * .75, br = Math.sin(t * 2.6 + (o.seed || 0)) * .02;
      g.position.y = walk === undefined ? 0 : Math.abs(Math.cos(walk)) * .07; torso.rotation.set(lean, 0, 0); torso.position.y = .86 + br * .5; const dg = dangle * Math.sin(t * 2.2 + (o.seed || 0));
      aL.rotation.set(-armL[0] - sw, 0, -armL[1] - br); aR.rotation.set(-armR[0] + sw, 0, armR[1] + br); lL.rotation.set(-legL[0] + sw + dg * .3, 0, -legL[1]); lR.rotation.set(-legR[0] - sw - dg * .22, 0, legR[1]);
      head.rotation.set(pitch, yaw, tilt); const f = { eyes: 'open', mouth: 'smile', look: [0, 0], ...q.face }; f.blink = f.blink ?? ((t + (o.seed || 0) * 1.7) % 3.1 < .12 ? 1 : 0); f.talk = Math.round((q.talk || 0) * 6) / 6; f.freckles = o.freckles; f.stache = o.stache; f.glasses = o.glasses; f.skin = skin;
      const k = JSON.stringify(f); if (k !== key) { key = k; face(fc, f); tex.needsUpdate = true; } return P;
    } };
  P.pose(); return P;
}

// ---------- העולם
const skyC = Object.assign(document.createElement('canvas'), { width: 4, height: 256 }), skyT = new T3.CanvasTexture(skyC); skyT.colorSpace = T3.SRGBColorSpace;
const sky = new T3.Mesh(new T3.SphereGeometry(600, 32, 24), new T3.MeshBasicMaterial({ map: skyT, side: T3.BackSide, fog: false, depthWrite: false, toneMapped: false })); scene.add(sky);
const hemi = new T3.HemisphereLight('#fff', '#888', 1), sun = new T3.DirectionalLight('#fff', 3), fill = new T3.DirectionalLight('#fff', .5); scene.add(hemi, sun, sun.target, fill); fill.position.set(-6, 5, 9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.fog = new T3.Fog('#fff', 40, 220);
const MOOD = {
  day: { sky: ['#2f9df0', '#7fcbf8', '#d9f2ff'], hemi: ['#e6f3ff', '#b9b3a4', 1.7], sun: ['#fff0d2', 3.3], dir: [14, 26, 16], fog: '#cdeaff', glow: 0 },
  sunset: { sky: ['#5b4fa8', '#f0847a', '#ffd08a'], hemi: ['#fff0ea', '#c7b0bd', 1.75], sun: ['#ffd9b5', 2.5], dir: [-18, 12, 14], fog: '#f7b79a', glow: .7 },
  night: { sky: ['#0b1238', '#1d2b68', '#46549c'], hemi: ['#b4c0f5', '#5b5a80', 1.55], sun: ['#ccd6ff', 1.9], dir: [-12, 24, 12], fog: '#2a3a78', glow: 1 }
};
const glowM = [], cx = new T3.Color(), mixc = (a, b, k) => new T3.Color(a).lerp(cx.set(b), k); let skyKey = '';
const windowMat = () => { const m = new T3.MeshStandardMaterial({ color: '#9fd8f5', emissive: '#ffc966', emissiveIntensity: 0, roughness: .25 }); glowM.push(m); return m; }; const WIN = windowMat();
function mood(a, b = a, k = 0, at = [0, 0, 0], size = 24) {
  const A = MOOD[a], B = MOOD[b], key = a + b + k.toFixed(3); if (key !== skyKey) { skyKey = key; const c = skyC.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); [.1, .42, .54].forEach((p, i) => g.addColorStop(p, '#' + mixc(A.sky[i], B.sky[i], k).getHexString())); c.fillStyle = g; c.fillRect(0, 0, 4, 256); skyT.needsUpdate = true; }
  hemi.color.copy(mixc(A.hemi[0], B.hemi[0], k)); hemi.groundColor.copy(mixc(A.hemi[1], B.hemi[1], k)); hemi.intensity = lerp(A.hemi[2], B.hemi[2], k); sun.color.copy(mixc(A.sun[0], B.sun[0], k)); sun.intensity = lerp(A.sun[1], B.sun[1], k);
  const d = A.dir.map((v, i) => lerp(v, B.dir[i], k)); sun.position.set(at[0] + d[0], at[1] + d[1], at[2] + d[2]); sun.target.position.set(...at); const s = sun.shadow.camera; if (s.right !== size) { s.left = s.bottom = -size; s.right = s.top = size; s.near = 1; s.far = 110; s.updateProjectionMatrix(); }
  scene.fog.color.copy(mixc(A.fog, B.fog, k)); const gl = lerp(A.glow, B.glow, k); for (const m of glowM) m.emissiveIntensity = gl * (m.userData.k || 1.4); STAR.material.opacity = cl(gl * 1.6 - .8) * .95; STAR.visible = gl > .5;
}
const STAR = (() => { const n = 420, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd(i) * PI * 2, e = .12 + rnd(i + 900) * 1.4; p.set([Math.cos(a) * Math.cos(e) * 520, Math.sin(e) * 520, Math.sin(a) * Math.cos(e) * 520], i * 3); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); const s = new T3.Points(g, new T3.PointsMaterial({ color: '#fff', size: 4.5, sizeAttenuation: false, transparent: true, fog: false })); scene.add(s); return s; })();

function tree(x, z, s = 1, c = '#4fae55') { const g = group(scene, x, 0, z); g.scale.setScalar(s); box(g, .5, 1.8, .5, '#8a5a3c', 0, .9, 0, .08); box(g, 2.3, 1.5, 2.3, c, 0, 2.4, 0, .25); box(g, 1.6, 1.1, 1.6, c, .1, 3.5, 0, .22); box(g, .9, .7, .9, c, -.05, 4.25, .05, .18); return g; }
function lamp(x, z) { const g = group(scene, x, 0, z); cyl(g, .07, .1, 3.4, '#3a3f58', 0, 1.7, 0, 10); const m = new T3.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffc45e', emissiveIntensity: 0 }); m.userData.k = 2.2; glowM.push(m); box(g, .42, .5, .42, m, 0, 3.6, 0, .1); box(g, .56, .1, .56, '#3a3f58', 0, 3.9, 0, .03); return g; }
function house(o) { // פונה ל-z+ של הקבוצה
  const { x = 0, z = 0, ry = 0, w = 6, h = 5, d = 6, wall = '#f6d9a8', roof = '#d95d4e', trim = '#fff7e6', door = '#8a4b38', flat, name, signBg = '#fff', signFg = '#333', awning } = o, g = group(scene, x, 0, z); g.rotation.y = ry; houses.push({ g, w, h, d, x, z });
  box(g, w, h, d, wall, 0, h / 2, 0, .08); box(g, w + .15, .35, d + .15, trim, 0, .17, 0, .04);
  if (flat) { box(g, w + .4, .4, d + .4, roof, 0, h + .15, 0, .06); } else { const s = new T3.Shape(); s.moveTo(-w / 2 - .5, 0); s.lineTo(0, w * .42); s.lineTo(w / 2 + .5, 0); const m = add(g, new T3.ExtrudeGeometry(s, { depth: d + .9, bevelEnabled: false }), mat(roof), 0, h - .02, -d / 2 - .45); m.castShadow = true; box(g, .7, 1.5, .7, '#b0574b', w * .28, h + w * .3, -d * .2, .05); }
  box(g, 1.35, 2.45, .14, trim, 0, 1.22, d / 2, .04); box(g, 1.1, 2.25, .16, door, 0, 1.13, d / 2 + .03, .04); ball(g, .07, '#ffd35c', .38, 1.15, d / 2 + .14);
  const win = (a, b) => { box(g, 1.35, 1.35, .12, trim, a, b, d / 2, .04); box(g, 1.1, 1.1, .14, WIN, a, b, d / 2 + .02, .03); box(g, .08, 1.1, .17, trim, a, b, d / 2 + .02, .01); box(g, 1.1, .08, .17, trim, a, b, d / 2 + .02, .01); };
  for (let yy = 1.7; yy < h - .5; yy += 2.3) for (const s of [-1, 1]) win(s * w * .32, yy); if (h > 4.4) win(0, 4);
  if (awning) for (let i = 0; i < 8; i++) { const a = box(g, w / 8, .1, 1.5, i % 2 ? '#fff' : awning, -w / 2 + w / 16 + i * w / 8, 2.95, d / 2 + .68, .02); a.rotation.x = .38; }
  if (name) sign(g, name, Math.min(w * .82, 4.6), 1, signBg, signFg, 0, flat ? h - .55 : h - .75, d / 2 + .1); return g; }
function cloud(x, y, z, s = 1, p = scene) { const g = group(p, x, y, z); g.scale.setScalar(s); const m = mat('#ffffff', { roughness: 1, emissive: '#cfdcff', emissiveIntensity: .38 }); [[3.4, 1.1, 2, 0, 0, 0], [1.9, 1.5, 1.7, -.5, .6, .1], [1.5, 1.1, 1.5, .9, .5, -.1], [1.4, .8, 1.5, -1.7, -.05, .1], [1.3, .75, 1.4, 1.8, -.08, 0]].forEach(a => { const b = box(g, a[0], a[1], a[2], m, a[3], a[4], a[5], .35); b.castShadow = false; }); return g; }
const houses = []; function town() { // רחוב ראשי לאורך z, כיכר במרכז ובניין עירייה בקצה
  box(scene, 420, 1, 420, '#7cc46a', 0, -.5, 0, .01); box(scene, 7, .1, 150, '#6b7186', 0, .0, -10, .01); for (const s of [-1, 1]) box(scene, 2.6, .2, 150, '#dcd3c4', s * 4.8, .03, -10, .04); for (let i = 0; i < 30; i++) box(scene, .22, .02, 1.7, '#f6e27a', 0, .06, 50 - i * 4, .005);
  const L = PI / 2, R = -PI / 2; house({ x: -9.6, z: 0, ry: L, w: 7, h: 5.4, d: 6, wall: '#ffd9b0', roof: '#c8553d', flat: true, name: 'BAKERY', signBg: '#8a3b2a', signFg: '#fff1d0', awning: '#e8584a' }); house({ x: 9.8, z: -1, ry: R, w: 9, h: 6.2, d: 6.4, wall: '#f29a8a', roof: '#6a4a78', flat: true, name: 'SCHOOL', signBg: '#fff6dd', signFg: '#6a3f78' });
  [[-9.6, -9.5, L, '#a9dcd2', '#3c7d8c'], [-9.6, -18.5, L, '#f7b7c6', '#a94f74'], [-9.6, -28, L, '#fce39a', '#d98a3d'], [9.6, -11.5, R, '#b9d4f7', '#46619f'], [9.6, -20.5, R, '#ffe0a3', '#c8553d'], [9.6, -29, R, '#c9e6a6', '#4f8a56'], [-9.6, 10, L, '#ffdcae', '#6a51a3'], [9.6, 10, R, '#fff0c9', '#3d7ec2'], [-9.6, 20, L, '#ffcf9e', '#a5533d'], [9.6, 20, R, '#a9dcd2', '#d95d4e']].forEach(([x, z, ry, wall, roof], i) => house({ x, z, ry, wall, roof, w: 6.4, h: 4.6 + (i % 3) * .8, d: 5.6, door: ['#8a4b38', '#3d6f8c', '#a2464a'][i % 3] }));
  const hall = house({ x: 0, z: -44, w: 13, h: 7.5, d: 7, wall: '#fff3dc', roof: '#4d7fa8', flat: true, name: 'TOWN HALL', signBg: '#2f4a6b', signFg: '#ffe7a8' }); for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) cyl(hall, .32, .36, 5.6, '#ffffff', -5.5 + i * 2.2, 2.8, 4.4); box(hall, 12.6, .6, 2, '#ffffff', 0, 5.8, 4.2, .05); box(hall, 3.2, 6, 3.2, '#fff3dc', 0, 10.5, 0, .08); cyl(hall, 1.05, 1.05, .2, '#fff', 0, 11.6, 1.62, 32).rotation.x = PI / 2; box(hall, .12, .8, .1, '#333', 0, 11.9, 1.76, .02); box(hall, .55, .12, .1, '#333', .24, 11.6, 1.76, .02); add(hall, new T3.ConeGeometry(2.7, 3, 4), mat('#4d7fa8'), 0, 15, 0).rotation.y = PI / 4;
  for (const z of [5, -5, -14, -24, 15, 25]) for (const s of [-1, 1]) lamp(s * 3.95, z); for (const [x, z, s, c] of [[-5.4, 5.2, .8], [5.4, 4.8, .9, '#5fbf5a'], [-5.4, -14.2, .85, '#3f9e58'], [5.5, -16, .8], [-5.4, -23.4, .9], [5.4, -25, .8, '#3f9e58'], [-5.4, 15, .85], [5.4, 15.3, .8, '#5fbf5a']]) tree(x, z, s, c);
  for (let i = 0; i < 46; i++) { const a = rnd(i) * PI * 2, r = 38 + rnd(i + 50) * 55, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 16) tree(x, z, 1 + rnd(i + 7) * 1.1, ['#4fae55', '#3f9e58', '#6cc25a'][i % 3]); } for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; box(scene, 34 + rnd(i) * 22, 10 + rnd(i + 5) * 22, 30, i % 2 ? '#7fbf86' : '#93cd8a', Math.cos(a) * 165, 2, Math.sin(a) * 165, 4).rotation.y = -a; }
}
const balloonG = () => geo('bal', () => new T3.SphereGeometry(.42, 20, 16));

// ---------- מצלמה וכתוביות
function look(p, a, fov = 42, roll = 0, t = 0, shake = .012) { cam.fov = fov; cam.position.set(p[0] + Math.sin(t * 1.3) * shake, p[1] + Math.sin(t * 1.7 + 1) * shake, p[2]); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(a[0], a[1], a[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
const mixA = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let CAPS = [];
function makeCaps(timing) { CAPS = []; for (const l of timing) { let g = null; l.words.forEach((w, i) => { const txt = w.w.replace(/["“”]/g, ''); if (g && g.n < 2 && (g.txt + ' ' + txt).length <= 11 && !/[.,?!:]$/.test(g.txt)) { g.txt += ' ' + txt; g.e = w.e; g.n++; } else { g = { txt, s: w.s, e: w.e, n: 1, who: l.who }; CAPS.push(g); } }); g.last = true; } CAPS.forEach((c, i) => { const n = CAPS[i + 1]; c.end = n && n.s - c.e < .35 ? n.s : c.e + .25; }); }
const CAPC = { kid: '#ffffff' }; let HOT = new Set();
function captions(t, y = .665) { const c = CAPS.find(c => t >= c.s - .03 && t < c.end - .03); if (!c) return; const k = back(c.s - .03, c.s + .1, t); let f = 148; const s = c.txt.toUpperCase().replace(/[.,:]+$/, ''); h2.font = `${f}px Town`; while (h2.measureText(s).width > W * .86) h2.font = `${f -= 4}px Town`; h2.save(); h2.translate(W / 2, H * y); h2.scale(.75 + .25 * k, .75 + .25 * k); h2.textAlign = 'center'; h2.textBaseline = 'middle'; h2.lineJoin = 'round'; h2.lineWidth = 30; h2.strokeStyle = '#14101f'; h2.strokeText(s, 0, 8); h2.strokeText(s, 0, 0); h2.fillStyle = c.who === 'kid' && s.split(' ').some(x => HOT.has(x.replace(/[?!]/g, ''))) ? '#ffd94a' : CAPC[c.who] || '#ffd94a'; h2.fillText(s, 0, 0); h2.restore(); }
function tag(text, x, y, k, col = '#ffd94a', size = 90) { if (k <= 0) return; h2.save(); h2.translate(x, y); h2.scale(k, k); h2.font = `${size}px Town`; h2.textAlign = 'center'; h2.textBaseline = 'middle'; h2.lineJoin = 'round'; h2.lineWidth = size * .22; h2.strokeStyle = '#14101f'; h2.strokeText(text, 0, 0); h2.fillStyle = col; h2.fillText(text, 0, 0); h2.restore(); }
const toScreen = p => { const v = v3(p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
const vig = (() => { const g = h2.createRadialGradient(W / 2, H * .47, H * .3, W / 2, H * .47, H * .66); g.addColorStop(0, 'rgba(10,5,30,0)'); g.addColorStop(1, 'rgba(10,5,30,.42)'); return g; })();

window.Town = { THREE: T3, scene, cam, ren, W, H, cl, lerp, sm, out, back, rnd, mat, box, ball, cyl, add, group, sign, canvasTex, person, mood, town, houses, house, limbs: { mat, box }, tree, lamp, cloud, look, mixA, tag, toScreen, balloonG, h2, WIN,
  // shots: [[התחלה, סוף, (t, u) => {}]]. cast ו-props מוסתרים לפני כל פריים, וכל שוט מציג רק מה שהוא צריך.
  start({ dur, warp, timing, shots, cast, props = [], capColors = {}, capY, punch = [], shake = [], hot = [] }) {
    Object.assign(CAPC, capColors); HOT = new Set(hot); makeCaps(timing); const L = Object.fromEntries(timing.map(l => [l.id, l])); Town.L = L;
    let NOW = 0; const old = n => { if (!warp) return n; let i = 1; while (i < warp.length - 1 && n > warp[i][1]) i++; const [a, b] = [warp[i - 1], warp[i]]; return a[0] + (b[0] - a[0]) * (n - a[1]) / (b[1] - a[1] || 1); }; // warp: [[זמן בשוטים, זמן בקריינות]]
    Town.talk = (id, t) => { if (warp) t = NOW; const l = L[id], w = l && l.words.find(w => t >= w.s && t < w.e); return w ? .35 + .6 * Math.abs(Math.sin((t - w.s) * 17)) : 0; };
    window.DURATION = dur; window.seek = n => { NOW = n; const t = Math.min(old(n), warp ? warp.at(-1)[0] - .001 : n); h2.clearRect(0, 0, W, H); h2.fillStyle = vig; h2.fillRect(0, 0, W, H); for (const c of Object.values(cast)) c.root.visible = false; for (const p of props) p.visible = false; const s = shots.find(s => t >= s[0] && t < s[1]) || shots.at(-1); s[2](t, cl((t - s[0]) / (s[1] - s[0])));
      // punch: קפיצת זום קצרה על רגע חזק. shake: רעידה בנחיתה. לפי הזמן בשוטים
      let z = 1; for (const p of punch) if (t >= p && t < p + .7) z -= .1 * Math.exp(-(t - p) * 7) * sm(p, p + .05, t); if (z !== 1) { cam.fov *= z; cam.updateProjectionMatrix(); } for (const p of shake) if (t >= p && t < p + .4) { const a = .11 * (1 - (t - p) / .4); cam.position.x += Math.sin(t * 95) * a; cam.position.y += Math.cos(t * 83) * a; cam.updateMatrixWorld(true); } ren.render(scene, cam); captions(n, typeof capY === 'function' ? capY(t) : capY); };
    seek(0);
  } };
})();

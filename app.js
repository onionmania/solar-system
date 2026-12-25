import { makeSound } from './audio.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BODIES, CATS, FIRST, J2000, PHYS, REAL_AU, SPIN_H, toScene } from './data.js';
import * as S from './shaders.js';
import { makePlay } from './play.js';

const $ = id => document.getElementById(id), V3 = THREE.Vector3, RAD = Math.PI / 180;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas: $('sky'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, .05, 30000);
const controls = new OrbitControls(camera, $('sky'));
Object.assign(controls, { enableDamping: true, dampingFactor: .07, rotateSpeed: .7, zoomSpeed: 1.1, minDistance: 7, maxDistance: 520 });

/* ---------- 사진 불러오기 ---------- */
const tex = {}, total = Object.values(FIRST).reduce((a, b) => a + b);
let got = 0;
async function load(n) {
  const t = await new THREE.TextureLoader().loadAsync(`tex/${n}.${n === 'ring' ? 'png' : 'jpg'}`);
  t.anisotropy = 8; t.wrapS = n === 'ring' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (n !== 'clouds') t.colorSpace = THREE.SRGBColorSpace;
  return tex[n] = t;
}
await Promise.all(Object.keys(FIRST).map(n => load(n).then(() => { got += FIRST[n]; $('bar').style.width = got / total * 100 + '%'; })));
const grey = new THREE.DataTexture(new Uint8Array([120, 118, 115, 255]), 1, 1); grey.needsUpdate = true;

/* ---------- 별하늘 ---------- */
const sky = new THREE.Group(); scene.add(sky);
const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), new THREE.MeshBasicMaterial({ map: tex.stars, side: THREE.BackSide, depthWrite: false }));
dome.rotation.set(.9, 1.2, .3); dome.renderOrder = -2; sky.add(dome);
{
  const n = 8000, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n), v = new V3(), k = new THREE.Color();
  for (let i = 0; i < n; i++) {
    v.randomDirection().multiplyScalar(2900).toArray(p, i * 3);
    const m = Math.pow(Math.random(), 7); s[i] = 1.1 + m * 3.4;
    k.setHSL(Math.random() < .3 ? .07 : .6, .55, .8).multiplyScalar(.42 + m * .8).toArray(c, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { d: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute float s;attribute vec3 color;varying vec3 c;uniform float d;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=s*d;}',
    fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,1.-smoothstep(.2,1.,r));}' }));
  stars.renderOrder = -1; sky.add(stars);
}

/* ---------- 보기 좋게 / 진짜 그대로 ---------- */
const RK = 40; // 진짜 거리 1AU 를 화면 40칸으로
let real = false, rm = 0, drawn = 0; // rm: 0(보기 좋게) ~ 1(진짜 그대로) 사이를 부드럽게 오가요
const D = au => toScene(au) * (1 - rm) + au * RK * rm;
const stretch = (m = +real) => 1 + m * (REAL_AU.neptune * RK / toScene(REAL_AU.neptune) - 1); // 한눈에 볼 때 멀어지는 정도

/* ---------- 궤도 계산 ---------- */
function onEllipse([a, e, i, O, w], E, out) { // 이심근점이각 E 의 자리를 화면 좌표로
  const r = a * (1 - e * Math.cos(E)), nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const u = nu + w * RAD, ci = Math.cos(i * RAD), si = Math.sin(i * RAD), cO = Math.cos(O * RAD), sO = Math.sin(O * RAD);
  out.set(cO * Math.cos(u) - sO * Math.sin(u) * ci, Math.sin(u) * si, -(sO * Math.cos(u) + cO * Math.sin(u) * ci)).multiplyScalar(D(r));
  return r;
}
function kepler(el, day) {
  const e = el[1]; let M = ((day - el[5]) / el[6] % 1 + 1) % 1 * Math.PI * 2; if (M > Math.PI) M -= Math.PI * 2;
  let lo = -Math.PI, hi = Math.PI; // 이분법: 아주 찌그러진 혜성 궤도에서도 안전
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; m - e * Math.sin(m) < M ? lo = m : hi = m; }
  return (lo + hi) / 2;
}
function lineOf(n, at, color) { // 지나온 길이 밝은 궤도선
  const a = new Float32Array((n + 1) * 3), w = new Float32Array(n + 1), v = new V3();
  for (let i = 0; i <= n; i++) { at(i / n * Math.PI * 2, v); v.toArray(a, i * 3); w[i] = i / n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('w', new THREE.BufferAttribute(w, 1));
  const l = new THREE.Line(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { head: { value: 0 }, o: { value: 1 }, col: { value: new THREE.Color(color) } },
    vertexShader: 'attribute float w;varying float a;void main(){a=w;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float a;uniform float head,o;uniform vec3 col;void main(){float t=fract(head-a);gl_FragColor=vec4(col,o*(.16+.7*pow(1.-t,3.)));\n#include <colorspace_fragment>\n}' }));
  l.frustumCulled = false; scene.add(l); return l;
}

/* ---------- 천체 만들기 ---------- */
const ball = new THREE.SphereGeometry(1, 96, 64), small = new THREE.SphereGeometry(1, 64, 40);
function lump([x, y, z, rough]) { // 감자 모양 천체
  const g = new THREE.SphereGeometry(1, 72, 48), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + rough * (Math.sin(v.x * 2.3 + 1) * Math.cos(v.y * 2.7 + v.z) + .5 * Math.sin(v.z * 5.1 + v.x * 3) * Math.cos(v.y * 4.3) - .4 * Math.exp(-6 * v.distanceToSquared(new V3(.5, .3, .8))));
    p.setXYZ(i, v.x * x * k, v.y * y * k, v.z * z * k);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal, w = 73; // 이음매의 법선을 맞춤
  for (let r = 0; r <= 48; r++) { const a = r * w, b = a + 72; v.fromBufferAttribute(n, a).add(new V3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const by = {}, solid = [], bodies = BODIES.map((d, idx) => {
  const b = { ...d, pos: new V3(), orbPos: new V3(), linePos: new V3(), lineGoal: new V3(), lw: 0, rad: d.r, light: new V3(1, 0, 0), group: new THREE.Group(), ang: d.L0 ?? idx * 137.5, veil: +(d.id === 'venus') };
  by[d.id] = b; b.isMoon = d.cat === '위성'; b.parentBody = by[d.parent];
  b.tag = el('span'); b.tag.append(el('b', '', d.name)); const c = el('em', '', d.cat); c.style.color = CATS[d.cat][0]; b.tag.append(c); $('tags').append(b.tag);
  if (d.ring) return b;
  solid.push(b); scene.add(b.group);
  const axis = b.axis = new THREE.Group(); axis.rotation.z = -(b.isMoon ? d.tilt ?? b.parentBody.tilt : d.tilt) * RAD; b.group.add(axis);
  if (d.id === 'earth') axis.rotation.set(-d.tilt * RAD, 0, 0); // 지구 자전축은 진짜 방향으로: 6월에 북쪽이 해를 향해요
  b.frame = axis.rotation.clone();
  const geo = d.shape ? lump(d.shape) : d.r > .7 ? ball : small;
  if (d.id === 'sun') {
    b.mat = new THREE.ShaderMaterial({ ...S.sun, uniforms: { map: { value: tex.sun }, time: { value: 0 } } });
    const K = b.glowK = 4.2;
    b.glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...S.corona, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: 1 }, time: { value: 0 }, k: { value: K }, size: { value: d.r * K } } }));
    b.glow.frustumCulled = false; scene.add(b.glow);
  } else {
    const u = b.u = { map: { value: tex[d.id] || grey }, clouds: { value: tex.clouds }, night: { value: tex.night }, ring: { value: tex.ring }, veil: { value: tex.venusair }, veilK: { value: b.veil }, light: { value: b.light }, air: { value: new V3(...d.air) }, airK: { value: d.air[3] },
      bump: { value: d.bump }, center: { value: b.pos }, radius: { value: d.r }, ringN: { value: new V3(0, 1, 0).applyEuler(axis.rotation) }, isEarth: { value: +(d.id === 'earth') }, hasRing: { value: +(d.id === 'saturn') }, shift: { value: 0 }, outer: { value: d.outer || (d.id === 'earth' ? 1.09 : 1.06) } };
    b.mat = new THREE.ShaderMaterial({ ...S.planet, uniforms: u });
    if (d.air[3]) {
      const h = new THREE.Mesh(ball, new THREE.ShaderMaterial({ ...S.halo, uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      h.scale.setScalar(u.outer.value); b.group.add(h);
    }
    if (d.id === 'saturn' || d.id === 'uranus') {
      const sat = d.id === 'saturn';
      const r = new THREE.Mesh(new THREE.RingGeometry(sat ? 1.2 : 1.95, sat ? 2.3 : 1.99, 180), sat
        ? new THREE.ShaderMaterial({ ...S.ringS, uniforms: { map: { value: tex.ring }, light: u.light, center: u.center, radius: u.radius }, side: THREE.DoubleSide, transparent: true, depthWrite: false })
        : new THREE.MeshBasicMaterial({ color: 0x9fc4cc, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }));
      r.rotation.x = -Math.PI / 2; axis.add(r);
    }
  }
  b.mesh = new THREE.Mesh(geo, b.mat); axis.add(b.mesh);
  if (d.orbit) { b.path = lineOf(256, (t, v) => v.set(Math.cos(t), 0, -Math.sin(t)).multiplyScalar(d.orbit), b.isMoon ? 0xb9c6de : 0x80a4ff); if (b.isMoon) b.path.rotation.copy(b.frame); }
  if (d.el) b.path = lineOf(720, (t, v) => onEllipse(d.el, t, v), d.cat === '행성' ? 0x80a4ff : CATS[d.cat][0]);
  return b;
});

/* 혜성의 머리와 꼬리 */
const comet = by.halley;
{
  const g = new THREE.PlaneGeometry(1, 1, 40, 1); g.translate(.5, 0, 0);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  comet.tails = [[0x6fb4ff, 15, 2.6], [0xffe2b0, 10, 5.5]].map(([c, len, wid]) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...S.tail, ...add, uniforms: { head: { value: comet.pos }, dir: { value: new V3(1, 0, 0) }, len: { value: len }, wid: { value: wid }, time: { value: 0 }, o: { value: 0 }, col: { value: new THREE.Color(c) } } }));
    m.frustumCulled = false; scene.add(m); return m;
  });
  comet.coma = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...S.coma, ...add, uniforms: { size: { value: 1 }, o: { value: 0 } } }));
  comet.coma.frustumCulled = false; scene.add(comet.coma);
}

/* ---------- 소행성대와 카이퍼대 ---------- */
scene.add(new THREE.PointLight(0xfff2dd, 4, 0, 0), new THREE.AmbientLight(0xffffff, .25));
function makeBelt(n, inner, outer, high, size, color) {
  const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color, transparent: true, flatShading: true }), n);
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, r = inner + (Math.random() + Math.random()) / 2 * (outer - inner);
    o.position.set(Math.cos(a) * r, (Math.random() + Math.random() - 1) * high, Math.sin(a) * r); o.rotation.set(a * 9, r * 7, 0);
    const s = size * (.25 + Math.pow(Math.random(), 4) * 1.1); o.scale.set(s, s * .7, s * 1.2); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.setScalar(.35 + Math.random() * .8));
  }
  m.frustumCulled = false; scene.add(m); return m;
}
const belts = [makeBelt(1700, 30.3, 37.3, 1, .1, 0xa3978a), makeBelt(2600, 109, 144, 7, .22, 0x9db4cf)];

/* ---------- 상태 ---------- */
let W = 1, H = 1, days = (Date.now() - J2000) / 864e5, speed = 1;
let sel = null, tab = '모두', lined = false, mix = 0, fly = null, off = 0, offGoal = 0, panelTop = 1, clock = 0, lineDist = 120;
by.moon.ang = by.moon.L0 + days * 360 / by.moon.days;
const portrait = () => H > W, FOV = 45, LFOV = 20, half = () => Math.tan((lined ? LFOV : FOV) * RAD / 2);
const ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const reach = r => r / Math.sin(Math.atan(half() * Math.min(1, W / H))); // 반지름 r 이 화면에 꽉 차는 거리

/* ---------- 크기 대보기 ---------- */
const ROWS = {
  위성: [['mercury', 'ganymede', 'titan', 'callisto', 'io', 'moon', 'europa', 'triton', 'titania', 'rhea', 'oberon', 'iapetus', 'charon', 'enceladus', 'miranda', 'mimas'], '맨 앞은 행성인 수성이에요. 가니메데와 타이탄은 수성보다 커요!'],
  왜소행성: [['moon', 'pluto', 'eris', 'haumea', 'makemake', 'ceres'], '맨 앞은 달이에요. 왜소행성은 모두 달보다 작아요!'],
};
const PLANETS = [['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'], '진짜 크기로 세웠어요. 태양은 너무 커서 끝만 보여요!'];
const rowNow = () => ROWS[tab] || PLANETS;
const SORTS = [['기본 순서', ''], ['작은 순', '작은 것부터 크기순으로 다시 세웠어요!'], ['큰 순', '큰 것부터 크기순으로 다시 세웠어요!']]; let sortMode = 0;
function layoutLine() {
  const v = portrait(), list = rowNow()[0].map(i => by[i]).sort((p, q) => sortMode === 1 ? p.real - q.real : sortMode === 2 ? q.real - p.real : 0), sunny = rowNow() === PLANETS, big = Math.max(...list.map(b => b.real));
  const gap = big * (sunny ? .15 : .12), slot = sunny ? 0 : big * (v ? .3 : .42), at = new Map(); let x = 0;
  for (const b of list) { const h = Math.max(b.real * (b.shape ? b.shape[0] : 1), slot); x += h; at.set(b, x); x += h + gap + (sunny && (b.id === 'saturn' || b.id === 'jupiter') ? (v ? 2 : 6) : 0); }
  const len = x - gap, mid = len / 2 - (sunny ? 2 : 0), t = Math.tan(LFOV * RAD / 2), free = Math.max(.35, 1 - ((v ? 150 : 90) + H - panelTop) / H);
  for (const b of solid) { b.inLine = at.has(b); if (b.inLine) v ? b.lineGoal.set(0, mid - at.get(b), 0) : b.lineGoal.set(at.get(b) - mid, 0, 0); }
  lineDist = v ? Math.max(len * 1.12 / 2 / t / free, big * 2 / t / (W / H)) : Math.max(len * 1.1 / 2 / t / (W / H), big * 2.1 / t / free);
  const s = by.sun; s.inLine = sunny;
  if (sunny) { // 태양은 뒤로 물려 가장자리만 보이게
    const R = s.real, e = mid + 2.5, z = -R; let a = R, c = R * 4;
    for (let i = 0; i < 40; i++) { const m = (a + c) / 2, D = lineDist - z, th = Math.atan(m / D) - Math.asin(R / Math.hypot(m, D)); Math.tan(th) * lineDist < e ? a = m : c = m; }
    v ? s.lineGoal.set(0, a, z) : s.lineGoal.set(-a, 0, z);
  }
  if (mix < .01) for (const b of solid) { b.linePos.copy(b.lineGoal); b.lw = +b.inLine; }
}

const bendPaths = () => { const v = new V3(); for (const b of bodies) if (b.el && b.path) { const p = b.path.geometry.attributes.position; for (let i = 0; i <= 720; i++) { onEllipse(b.el, i / 720 * Math.PI * 2, v); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; } };

/* ---------- 자리 옮기기 ---------- */
const front = new V3(-.55, .4, 1).normalize(), anti = new V3(), vel = new V3(), was = new V3();
function place(dt) {
  const go = dt * (1 - mix), k = Math.min(1, dt * 3.2); days += speed * go;
  for (const b of bodies) {
    if (b.ring) { const a = b.bearing + clock * .002, k = D(REAL_AU[b.id]) / toScene(REAL_AU[b.id]); b.pos.set(Math.cos(a) * b.ring * k, 0, Math.sin(a) * b.ring * k); continue; }
    let a = 0;
    if (b.isMoon) { // 달은 실제 빠르기, 다른 위성은 눈으로 볼 수 있게 늦춤
      b.ang += real || b.id === 'moon' ? (real ? speed : Math.min(speed, 6)) * go * 360 / b.days : Math.sign(b.days) * Math.pow(speed, .6) * go * 36 / Math.sqrt(Math.abs(b.days));
      a = b.ang * RAD; b.orbPos.set(Math.cos(a) * b.orbit, 0, -Math.sin(a) * b.orbit).applyEuler(b.path.rotation).add(b.parentBody.orbPos);
    } else if (b.el) { a = kepler(b.el, days); if (b.comet) was.copy(b.orbPos); b.au = onEllipse(b.el, a, b.orbPos); if (b.comet) vel.copy(b.orbPos).sub(was); }
    b.linePos.lerp(b.lineGoal, k); b.lw += (+!!b.inLine - b.lw) * k;
    b.pos.copy(b.orbPos).lerp(b.linePos, b.inLine || b.lw > .05 ? mix : 0);
    b.rad = Math.max(1e-4, Math.exp(Math.log(b.r) * (1 - mix) + Math.log(b.real) * mix) * (1 - mix * (1 - b.lw)));
    b.group.visible = b.rad > 2e-3 && !(mix > .97 && b.lw < .03); b.group.position.copy(b.pos); b.group.scale.setScalar(b.rad);
    if (b.u) { b.u.radius.value = b.rad; b.light.copy(b.orbPos).negate().normalize().lerp(front, mix).normalize(); }
    if (b.id === 'saturn') { b.axis.rotation.x = .25 * mix; b.u.ringN.value.set(0, 1, 0).applyEuler(b.axis.rotation); }
    if (b.isMoon) { b.mesh.rotation.y = a + Math.PI; b.path.position.copy(b.parentBody.pos); }
    else if (speed) b.mesh.rotation.y += real && SPIN_H[b.id] ? speed * dt * 2 * Math.PI * 24 / SPIN_H[b.id] : b.spin * dt * (speed > 5 ? 2 : 1);
    if (b.path) {
      const u = b.path.material.uniforms; u.head.value = a / (Math.PI * 2) % 1 + 1;
      const near = b.isMoon ? 1 - THREE.MathUtils.smoothstep(camera.position.distanceTo(b.parentBody.pos), b.parentBody.r * 14, b.parentBody.r * 26 + 20) : 1;
      const dim = b.isMoon ? .75 : b.cat === '행성' ? 1 : .5, pick = tab === '모두' || tab === b.cat ? 1 : .35;
      u.o.value = (1 - mix) * near * dim * (b.cat !== '행성' && b.el && tab === b.cat ? 2 : pick); b.path.visible = u.o.value > .01;
    }
  }
  const e = by.earth.u, v = by.venus; e.shift.value = (e.shift.value - (speed ? dt * .0012 : 0)) % 1; v.u.shift.value = (v.u.shift.value + (speed ? dt * .003 : 0)) % 1;
  v.u.veilK.value += (v.veil - v.u.veilK.value) * Math.min(1, dt * 2.5); v.u.airK.value = .25 + .65 * v.u.veilK.value;
  const s = by.sun, g = s.glow.material.uniforms, gk = s.glowK * (1 - mix * .55);
  s.mat.uniforms.time.value = g.time.value = calm ? 0 : clock; s.glow.position.copy(s.pos); s.glow.visible = s.group.visible;
  g.size.value = s.rad * gk; g.k.value = gk; g.o.value = 1 - mix * .5;
  belts.forEach((m, i) => { m.rotation.y += speed * go * (i ? .00004 : .0036); m.material.opacity = 1 - mix; m.visible = mix < .99; });
  // 혜성: 태양에 가까울수록 꼬리가 길어짐
  const c = Math.pow(THREE.MathUtils.clamp((4 - comet.au) / 3, 0, 1), .8) * (1 - mix); anti.copy(comet.orbPos).normalize();
  comet.tails.forEach((m, i) => { const u = m.material.uniforms; m.visible = c > .01; u.time.value = calm ? 0 : clock; u.o.value = c * (i ? .75 : .95); u.len.value = (i ? 10 : 15) * (.25 + .75 * c);
    if (i && vel.lengthSq() > 1e-12) u.dir.value.copy(anti).addScaledVector(vel.normalize(), -.38).normalize(); else u.dir.value.copy(anti); });
  comet.coma.position.copy(comet.pos); comet.coma.visible = mix < .9; comet.coma.material.uniforms.size.value = .35 + 2.1 * c; comet.coma.material.uniforms.o.value = (.25 + .75 * c) * (1 - mix); comet.glowing = c > .05;
}

/* ---------- 카메라 비행 ---------- */
function flyTo(b, dir, dist, time = 2) {
  const o = camera.position.clone().sub(controls.target);
  fly = { t: 0, time: calm ? .01 : time, b, from: controls.target.clone(), d0: o.length(), q0: o.normalize(), q1: dir.normalize(), d1: dist };
  controls.enabled = false;
}
function limits() {
  controls.minDistance = sel ? (sel.ring ? 4 : sel.rad * (sel.shape ? 1.9 : 1.25)) : lined ? lineDist * .03 : 7;
  controls.maxDistance = lined ? 1500 : 520 * stretch();
}
function home(time = 2) {
  select(null);
  if (lined) flyTo(null, new V3(0, 0, 1), lineDist, time);
  else if (tab === '왜소행성' || tab === '혜성') flyTo(null, new V3(.3, .5, 1), (portrait() ? 400 : 330) * stretch() * (real ? 1.1 : 1), time);
  else flyTo(null, new V3(.3, .62, 1), (portrait() ? 92 : 80) * stretch() * (real ? .75 : 1), time);
}
const chip = b => { const e = el('button', 'chip'); e.dataset.id = b.id; e.append(thumb(b), b.name); return e; };
function select(b) {
  sel = b; hush();
  $('card').hidden = !b; const phone = W < 760;
  $('spd').hidden = lined; $('srt').hidden = !lined; $('tabs').hidden = !!b && phone;
  document.querySelectorAll('#pick button').forEach(e => { const on = !!b && e.dataset.id === b.id; e.setAttribute('aria-pressed', on); if (on) e.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); });
  if (b) {
    const [color, def] = CATS[b.cat];
    $('name').textContent = b.name; $('text').textContent = b.glowing ? b.near : b.text;
    $('cat').textContent = b.cat; $('cat').style.background = color; $('def').textContent = b.sub ? `${b.sub} · ${def}` : def;
    $('facts').replaceChildren(...b.facts.map(([k, v]) => { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); return d; }));
    const P = PHYS[b.id];
    $('phys').hidden = !P; $('phys').replaceChildren(...(P ? [['무게', P[0], P[1], ''], ...(P[2] ? [['최고 기온', ...P[2], 'hot'], ['최저 기온', ...P[3], 'cold']] : [])].map(([k, v, s, c]) => { const d = el('div', c); const dd = el('dd', '', v); if (s) dd.append(el('small', '', s)); d.append(el('dt', '', k), dd); return d; }) : []));
    // 위성으로 가는 단추, 어미 천체로 돌아가는 단추
    const kids = bodies.filter(m => m.parent === b.id), row = [];
    if (b.id === 'venus') row.push(act('veil', b.veil ? '구름 걷기' : '구름 덮기'));
    if (b.comet) row.push(act('comet', b.glowing ? '오늘로 돌아오기' : '2061년으로 가서 꼬리 보기'));
    if (b.parentBody && !lined) { const p = chip(b.parentBody); p.lastChild.textContent = `${b.parentBody.name}${b.parentBody.name === '지구' ? '로' : '으로'} 가기`; row.push(p); }
    if (kids.length && !lined) { if (kids.length > 1) row.push(act('family', '위성 모두 보기')); row.push(...kids.map(chip)); }
    row.push(...play.chips(b).map(([k, t]) => act(k, t)));
    $('links').replaceChildren(...row); $('links').hidden = !row.length; $('links').scrollLeft = 0;
    $('moons').textContent = b.moons || ''; $('moons').hidden = !b.moons;
  }
  measure();
}
const act = (k, t) => { const e = el('button', 'chip act', t); e.dataset.act = k; return e; };
function visit(b, time = 2.2) {
  if (tab !== '모두' && tab !== b.cat) setTab('모두');
  if (lined && !b.inLine) { lined = false; $('line').setAttribute('aria-pressed', false); }
  select(b); $('hint').hidden = true; play.stamp(b.id);
  const free = Math.max(.4, Math.min(W, panelTop - 70) / Math.min(W, H)); // 카드에 가리지 않는 넓이
  const sun = b.orbPos.clone().negate().normalize();
  if (b.ring) { flyTo(b, b.pos.clone().normalize().applyAxisAngle(new V3(0, 1, 0), .9).setY(.42), b.zoom / free * (portrait() ? 1 : .8), time); return; }
  let dir, r = (lined ? b.real : b.r) * (b.id === 'saturn' ? 2.35 : b.id === 'sun' ? 1.6 : b.shape ? 1.25 * b.shape[0] : 1.3);
  if (lined) dir = new V3(.12, .12, 1);
  else if (b.id === 'sun') dir = camera.position.clone().setY(8);
  else if (b.comet && b.glowing) { dir = new V3().crossVectors(sun, new V3(0, 1, 0)).addScaledVector(sun, .8).setY(.4); r = 6.5; }
  else { dir = sun.applyAxisAngle(new V3(0, 1, 0), .75); dir.y = b.id === 'saturn' ? .42 : .2; }
  if (b.face != null) { const l = dir.clone().applyQuaternion(b.axis.quaternion.clone().invert()); b.mesh.rotation.y = Math.atan2(-l.z, l.x) - (b.face - .5) * Math.PI * 2 - b.spin * time * (speed ? 1 : 0); }
  flyTo(b, dir, reach(r) / free, time);
}
function family(b) { // 행성과 위성을 한눈에
  const far = Math.max(...bodies.filter(m => m.parent === b.id).map(m => m.orbit)), free = Math.max(.4, Math.min(W, panelTop - 70) / Math.min(W, H));
  const dir = b.orbPos.clone().negate().normalize().applyAxisAngle(new V3(0, 1, 0), .6).setY(.55);
  if (b.id === 'uranus') dir.set(1, .45, .35);
  flyTo(b, dir, reach(far * 1.08) / Math.max(.75, free), 2);
}
function jump(day) { // 다른 날짜로 건너뛰기
  days = day; by.moon.ang = by.moon.L0 + days * 360 / by.moon.days; place(0); vel.set(0, 0, 0);
  const a = comet.orbPos.clone(); days += .5; place(0); vel.copy(comet.orbPos).sub(a); place(0);
}
function measure() {
  const top = Math.min(...['card', 'tabs', 'pick'].filter(i => !$(i).hidden && !(i === 'card' && W >= 760)).map(i => $(i).getBoundingClientRect().top));
  panelTop = top; offGoal = ((H - top) - (lined && !sel && portrait() ? 150 : 60)) / 2;
}
function resize() {
  W = innerWidth; H = innerHeight; if (!W || !H) return;
  renderer.setSize(W, H, false); camera.aspect = W / H; measure(); layoutLine();
}

/* ---------- 매 장면 ---------- */
const last = new V3(), tmp = new V3(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion();
function frame(dt) {
  clock += dt;
  if (play.busy) return play.frame(dt); // 우주 놀이 장면이 열려 있을 때는 그 장면만 그려요
  rm += (+real - rm) * Math.min(1, dt * 2.5); if (Math.abs(rm - +real) < .002) rm = +real;
  if (rm !== drawn) { drawn = rm; bendPaths(); belts[0].scale.set(D(2.7) / toScene(2.7), 1, D(2.7) / toScene(2.7)); belts[1].scale.set(D(40) / toScene(40), 1, D(40) / toScene(40)); }
  const goal = +lined; mix = calm ? goal : Math.abs(goal - mix) < .001 ? goal : mix + (goal - mix) * Math.min(1, dt * 3);
  if (sel) last.copy(sel.pos);
  place(dt);
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / fly.time); const e = ease(fly.t);
    controls.target.lerpVectors(fly.from, fly.b ? fly.b.pos : tmp.set(0, 0, 0), e);
    const d = Math.exp(Math.log(fly.d0) * (1 - e) + Math.log(fly.d1) * e);
    Q.identity().slerp(Q1.setFromUnitVectors(fly.q0, fly.q1), e);
    camera.position.copy(fly.q0).applyQuaternion(Q).multiplyScalar(d).add(controls.target); camera.lookAt(controls.target);
    if (fly.t === 1) { fly = null; controls.enabled = true; limits(); }
  } else {
    if (sel) { tmp.copy(sel.pos).sub(last); controls.target.add(tmp); camera.position.add(tmp); }
    controls.update();
  }
  camera.fov = FOV + (LFOV - FOV) * mix;
  off += (offGoal - off) * Math.min(1, dt * 4);
  camera.setViewOffset(W, H, 0, off, W, H);
  camera.near = Math.min(.5, camera.position.distanceTo(controls.target) * .02); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  sky.position.copy(camera.position);
  tags(); date();
  renderer.render(scene, camera);
}
const px = b => { // 화면 좌표와 화면에서의 반지름
  tmp.copy(b.pos).project(camera); const d = camera.position.distanceTo(b.pos);
  return { b, x: (tmp.x + 1) * W / 2, y: (1 - tmp.y) * H / 2, z: tmp.z, d, r: (b.ring ? 0 : b.rad) / d / Math.tan(camera.fov * RAD / 2) * H / 2 };
};
function tags() {
  const p = bodies.map(px), used = [], side = lined && portrait(), brief = lined && !side;
  p.forEach(q => q.rank = q.b.cat === '행성' ? 1e6 + q.r : q.b.ring ? 5 : q.r);
  for (const q of p.sort((a, b) => b.rank - a.rank)) {
    const b = q.b, y = side ? q.y - 8 : Math.min(q.y + q.r * (b.id === 'saturn' && !lined ? 1.25 : 1) + 7, 1e4), w = b.name.length * 15 + (brief ? 0 : b.cat.length * 13 + 5);
    let on = q.z < 1 && q.x > -40 && q.x < W + 40 && y > 60 && y < panelTop - 14 && b !== sel && b.id !== 'sun' && (tab === '모두' || lined || tab === b.cat);
    if (on && b.ring) on = !lined && mix < .1 && (!sel || !!sel.ring) && q.d < (b.id === 'mainbelt' ? 200 : 600) * stretch();
    else if (on) on = lined ? b.inLine : b.isMoon ? q.r > (sel && (sel.id === b.parent || sel.parent === b.parent) ? .8 : tab === '위성' ? .5 : 4.5) : b.cat === '행성' || q.r > (tab === b.cat ? .1 : 1.3);
    if (on) on = !p.some(o => o.b !== b && o.d < q.d && Math.hypot(o.x - q.x, o.y - q.y) < o.r) && !used.some(u => (side || Math.abs(u.x - q.x) < (u.w + w) / 2) && Math.abs(u.y - y) < (side ? 13.5 : 17));
    if (on) used.push({ x: q.x, y, w });
    if (b.on !== on) { b.on = on; b.tag.style.opacity = +on; }
    if (on) b.tag.style.transform = `translate(${(q.x + (side ? q.r + 10 : 0)).toFixed(1)}px,${y.toFixed(1)}px)${side ? '' : ' translateX(-50%)'}`;
  }
}
let shown = '';
function date() {
  const d = new Date(J2000 + days * 864e5), y = d.getFullYear(), s = lined ? '' : `${y}.${d.getMonth() + 1}월 ${d.getDate()}일`;
  if (s === shown) return;
  shown = s; const gap = Math.abs(d - Date.now()) / 864e5;
  $('day').textContent = s.split('.')[1] || ''; $('daynote').textContent = lined ? '' : gap < 1 ? '오늘의 자리' : y !== new Date().getFullYear() ? `${y}년` : '시간이 흘러요'; $('today').hidden = lined || gap < 60;
}

/* ---------- 손가락 ---------- */
const cv = $('sky'); let down = null, fingers = 0;
cv.addEventListener('pointerdown', e => {
  fingers++; down = fingers === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null;
  if (fly && fly.t > .5) { fly = null; controls.enabled = true; limits(); }
  $('hint').style.opacity = 0;
}, true);
addEventListener('pointercancel', () => { fingers = 0; down = null; });
addEventListener('pointerup', e => {
  fingers = Math.max(0, fingers - 1);
  if (play.busy || !down || e.target !== cv || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10 || performance.now() - down.t > 500) return;
  const hit = bodies.map(b => { const q = px(b); q.s = Math.hypot(q.x - e.clientX, q.y - e.clientY) - q.r; if (b.on) q.s = Math.min(q.s, Math.abs(q.x - e.clientX) < 34 && e.clientY > q.y && e.clientY < q.y + q.r + 26 ? 6 : 99); return q; })
    .filter(h => h.z < 1 && (h.b.on || h.b.group.visible && h.r > 3) && h.s < (h.b.isMoon ? 14 : 24)).sort((a, b) => (a.s > 0) - (b.s > 0) || (a.s > 0 ? a.s - b.s : a.d - b.d))[0];
  if (hit && hit.b !== sel) { sound.hop(step(hit.b)); visit(hit.b); }
});

/* ---------- 단추 ---------- */
function thumb(b) { const i = el('i', b.id); i.style.backgroundPositionX = `calc(var(--s) * -${bodies.indexOf(b)})`; return i; }
const pickBtn = (b, moon) => { const e = el('button', moon ? 'moonb' : ''); e.dataset.id = b.id; e.dataset.cat = b.cat; e.append(thumb(b), b.name); return e; };
$('pick').append(...bodies.filter(b => !b.isMoon).map(b => { // 위성은 주인 천체와 한 묶음으로
  const kids = bodies.filter(m => m.parent === b.id); if (!kids.length) return pickBtn(b);
  const g = el('div', 'grp'); g.dataset.owner = b.id; g.append(pickBtn(b), ...kids.map(k => pickBtn(k, true))); return g;
}), Object.assign(el('button', '', '앱 설치'), { id: 'install', hidden: true }), Object.assign(el('button', '', '사진 출처'), { id: 'credit' }));
$('tabs').append(...['모두', ...Object.keys(CATS)].map(c => { const e = el('button', '', c); e.dataset.tab = c; if (CATS[c]) e.style.setProperty('--c', CATS[c][0]); return e; }));
function setTab(c) {
  tab = c; document.querySelectorAll('#tabs button').forEach(e => { const on = e.dataset.tab === c; e.setAttribute('aria-pressed', on); if (on) c === '모두' ? $('tabs').scrollLeft = 0 : e.scrollIntoView({ inline: 'center', block: 'nearest' }); });
  document.querySelectorAll('#pick button').forEach(e => e.hidden = !!e.dataset.id && c !== '모두' && e.dataset.cat !== c && !(c === '위성' && e.parentElement.dataset.owner === e.dataset.id)); // 위성 분류에서는 주인 천체를 머리로 보여 줌
  document.querySelectorAll('.grp').forEach(g => { const n = [...g.children].filter(x => !x.hidden).length; g.hidden = !n; g.classList.toggle('solo', n < 2); }); $('pick').scrollLeft = 0;
}
$('tabs').onclick = e => { const c = e.target.closest('button')?.dataset.tab; if (!c) return; setTab(c); layoutLine(); home(1.8); note(lined ? rowNow()[1] : CATS[c] ? `${c}: ${CATS[c][1]}` : ''); };
$('pick').onclick = $('links').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'credit' || b.id === 'install') return;
  if (b.dataset.id) return visit(by[b.dataset.id]);
  if (b.dataset.act === 'family') family(sel);
  if (b.dataset.act?.startsWith('play:')) return play.start(b.dataset.act.slice(5), sel.id);
  if (b.dataset.act === 'veil') { sel.veil = 1 - sel.veil; b.textContent = sel.veil ? '구름 걷기' : '구름 덮기'; }
  if (b.dataset.act === 'comet') { if (comet.glowing) today(); else { setSpeed(1); jump(comet.jump); visit(comet, 2.6); } }
};
function today() { const s = sel; jump((Date.now() - J2000) / 864e5); setSpeed(1); s ? visit(s) : home(1.5); }
$('today').onclick = today;
$('srt').onclick = () => { sortMode = (sortMode + 1) % SORTS.length; $('srtt').textContent = SORTS[sortMode][0]; layoutLine(); note(SORTS[sortMode][1] || rowNow()[1]); };
$('home').onclick = () => { if (lined) toggleLine(); else { setTab('모두'); home(2); } };
$('close').onclick = () => home(2);
function toggleLine() {
  lined = !lined; $('line').setAttribute('aria-pressed', lined); $('tags').classList.toggle('brief', lined && !portrait());
  if (lined) { $('day').textContent = $('daynote').textContent = ''; shown = ''; $('today').hidden = true; }
  select(null); layoutLine(); home(2.2); note(lined ? rowNow()[1] : '');
}
$('line').onclick = toggleLine;
const SPEEDS_EASY = [[0, '멈춤'], [1, '천천히'], [5, '보통'], [40, '빨리']];
const SPEEDS_REAL = [[0, '멈춤'], [1 / 86400, '실제 시간'], [1 / 24, '1초=1시간'], [1, '1초=하루'], [30, '1초=한 달']];
const SPEEDS = () => real ? SPEEDS_REAL : SPEEDS_EASY;
const setSpeed = v => { speed = v; const L = SPEEDS(), i = Math.max(0, L.findIndex(s => s[0] === v)); $('spd').dataset.lv = Math.min(3, i); $('spdt').textContent = L[i][1]; $('spd').classList.toggle('long', real); $('spd').setAttribute('aria-label', `시간 빠르기 ${L[i][1]}. 누르면 바뀌어요`); };
$('spd').onclick = () => { const L = SPEEDS(); setSpeed(L[(Math.max(0, L.findIndex(s => s[0] === speed)) + 1) % L.length][0]); };
const MODES = [['🔭', '보기 좋게'], ['📏', '진짜 그대로']];
$('mode').onclick = () => {
  real = !real; $('modet').textContent = MODES[+real][1]; $('modei').textContent = MODES[+real][0]; $('mode').classList.toggle('real', real);
  setSpeed(real ? 1 / 24 : 1); limits();
  if (!sel && !lined) home(2.4);
  note(real ? '진짜 거리와 진짜 빠르기로 바꿨어요! 천체는 잘 보이게 키워 뒀고, 진짜 크기는 "크기 대보기"에서 볼 수 있어요.' : '');
};
let nt; function note(s) { clearTimeout(nt); const h = $('hint'); h.hidden = !s; h.textContent = s; h.style.opacity = 1; if (s) nt = setTimeout(() => h.style.opacity = 0, 6500); }
/* ---------- 앱 설치 ---------- */
let offer = null; const standalone = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
$('howtext').textContent = ios ? '사파리 아래의 공유 단추를 누르고 "홈 화면에 추가"를 고르면 앱처럼 설치돼요. 설치한 뒤에는 인터넷이 없어도 열려요.' : '주소창 오른쪽 위 메뉴에서 "앱 설치" 또는 "홈 화면에 추가"를 고르면 앱처럼 설치돼요. 설치한 뒤에는 인터넷이 없어도 열려요.';
if (!standalone && location.protocol.startsWith('http')) $('install').hidden = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
addEventListener('appinstalled', () => { $('install').hidden = true; offer = null; });
$('install').onclick = async () => { if (offer) { offer.prompt(); await offer.userChoice.catch(() => {}); offer = null; } else $('about').showModal(); };
$('credit').onclick = () => $('about').showModal(); $('about').onclick = e => { if (e.target === $('about') || e.target.closest('button')) $('about').close(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('about').open && !play.open) home(1.5); });

/* ---------- 읽어 주기 ---------- */
const voice = window.speechSynthesis;
function hush() { try { voice?.cancel(); } catch {} }
function speak(s) { if (!voice || !window.SpeechSynthesisUtterance) return; hush(); const u = new SpeechSynthesisUtterance(s); u.lang = 'ko-KR'; u.rate = .92; u.pitch = 1.1; const k = voice.getVoices().find(v => v.lang.replace('_', '-').startsWith('ko')); if (k) u.voice = k; voice.speak(u); }
if (voice && window.SpeechSynthesisUtterance) {
  $('say').hidden = false;
  $('say').onclick = () => speak(`${sel.name}. ${sel.cat}. ${CATS[sel.cat][1]}. ${$('text').textContent}`);
}

/* ---------- 소리 ---------- */
const sound = makeSound({ button: $('snd'), note, speaking: () => !!voice?.speaking });
const step = b => Math.max(0, bodies.filter(x => !x.isMoon).indexOf(b.isMoon ? b.parentBody : b)) + (b.isMoon ? 2 : 0); // 태양에서 멀수록 높은 소리
addEventListener('click', e => { // 아래 목록을 눌러 넘길 때 (마우스로 끌고 난 클릭은 여기까지 오지 않아요)
  const k = e.target.closest?.('#pick button[data-id], #links button[data-id], .roll button'); if (!k) return;
  sound.hop(k.dataset.id ? step(by[k.dataset.id]) : [...k.parentElement.children].indexOf(k));
});

/* ---------- 우주 놀이 ---------- */
const au = (b, day = days) => { // 진짜 자리(AU)
  if (b.id === 'sun') return new V3(); if (b.isMoon) return au(b.parentBody, day);
  const keep = rm, v = new V3(); rm = 1; onEllipse(b.el, kepler(b.el, day), v); rm = keep; return v.divideScalar(RK);
};
const play = makePlay({ THREE, S, OrbitControls, renderer, canvas: cv, sky, scene, controls, tex, by, bodies, thumb, speak, hush, calm, visit, au, day: () => (Date.now() - J2000) / 864e5, voice: !!(voice && window.SpeechSynthesisUtterance),
  size: () => [W, H], back: () => { resize(); limits(); } });

/* ---------- 시작 ---------- */
setTab('모두'); setSpeed(1); addEventListener('resize', resize); resize(); off = offGoal; place(0);
camera.position.set(60, 170, 260); home(3.2); note('한 손가락으로 돌리고, 두 손가락으로 크게 작게! 궁금한 별을 콕 눌러 봐요');
window.ready = true; window.space = { play, au, frame, by, visit: i => visit(by[i]), family: i => family(by[i]), tab: c => document.querySelector(`[data-tab="${c}"]`).click(), toggleLine };
$('load').style.opacity = 0; setTimeout(() => $('load').remove(), 800);
let t0 = performance.now();
renderer.setAnimationLoop(t => { if (window.hold) return; frame(Math.min(.05, Math.max(0, (t - t0) / 1000))); t0 = t; });
for (const b of solid) if (!tex[b.id]) await load(b.id).then(t => b.u.map.value = t, () => {}); // 작은 천체 사진은 차례로
window.full = true;

/* ---------- PC: 마우스로 끌어서 좌우로 넘기기 (나중에 생기는 목록도 모두) ---------- */
{
  const LISTS = '#pick,#tabs,#links,.roll'; let g = null, slip = 0;
  const glide = (box, v) => { cancelAnimationFrame(slip); if (calm) return; let t0 = performance.now(); const go = t => { const d = Math.min(40, t - t0); t0 = t; box.scrollLeft -= v * d; v *= Math.pow(.994, d); if (Math.abs(v) > .03 && box.isConnected) slip = requestAnimationFrame(go); }; slip = requestAnimationFrame(go); };
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; const box = e.target.closest?.(LISTS); if (!box) return; cancelAnimationFrame(slip); g = { box, x: e.clientX, s: box.scrollLeft, px: e.clientX, pt: performance.now(), v: 0, moved: false }; }, true);
  addEventListener('pointermove', e => {
    if (!g) return; if (!(e.buttons & 1)) return stop(); const dx = e.clientX - g.x; if (!g.moved && Math.abs(dx) < 5) return;
    if (!g.moved) { g.moved = true; g.box.classList.add('drag'); g.box.scrollTo({ left: g.box.scrollLeft, behavior: 'instant' }); try { g.box.setPointerCapture(e.pointerId); } catch {} }
    const now = performance.now(), dt = Math.max(1, now - g.pt); g.v = g.v * .6 + (e.clientX - g.px) / dt * .4; g.px = e.clientX; g.pt = now; g.box.scrollLeft = g.s - dx;
  });
  const stop = () => { if (!g) return; const { box, moved, v, pt } = g; g = null; if (!moved) return; box.classList.remove('drag'); if (performance.now() - pt < 80) glide(box, v);
    const eat = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60); }; // 끌고 나서 손을 뗄 때는 눌린 것으로 치지 않아요
  addEventListener('pointerup', stop); addEventListener('pointercancel', stop); addEventListener('dragstart', e => { if (e.target.closest?.(LISTS)) e.preventDefault(); });
  addEventListener('wheel', e => { const box = e.target.closest?.(LISTS); if (box && box.scrollWidth > box.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { cancelAnimationFrame(slip); box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
}

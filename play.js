// 우주 놀이의 틀: 메뉴, 3D 장면 무대, 도장, 퀴즈. 장면 하나하나는 acts.js 에 있어요.
import { PLAYS, GROUPS, SIZES, INSIDE, GRAV, TITLES, QUIZ } from './play-data.js';
import { ACTS } from './acts.js';
import { CATS } from './data.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- 놀이 그림 ---------- */
const svg = s => { const d = document.createElement('div'); d.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`; return d.firstChild; };
const ICON = {
  travel: '<path d="M4 36q9-1 13-7" stroke="#ff8f5a" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M15 27C18 14 28 6 42 6c0 14-8 24-21 27z" fill="#eef1ff"/><path d="M42 6c0 5-1 9-3 13L29 9c4-2 8-3 13-3z" fill="#ff6b5a"/><circle cx="28" cy="20" r="4" fill="#4b7bff"/><path d="M16 26l-8 1 6-9 6 1zM22 32l-1 8 9-6-1-6z" fill="#8fa2ff"/>',
  eclipse: '<circle cx="24" cy="24" r="19" fill="#ffb53d" opacity=".35"/><circle cx="24" cy="24" r="15" fill="#ffd45c"/><circle cx="29" cy="21" r="13.5" fill="#1a2148"/>',
  phase: '<circle cx="24" cy="24" r="18" fill="#39457f"/><path d="M24 6a18 18 0 010 36 26 26 0 000-36z" fill="#fff1c2"/>',
  day: '<circle cx="24" cy="24" r="18" fill="#4aa3ff"/><path d="M24 6a18 18 0 010 36z" fill="#141c4a"/><path d="M12 16q6-4 10 1t-5 7-6-1zM13 31q5-2 8 2l-3 5z" fill="#5fce7a"/><circle cx="33" cy="20" r="1.8" fill="#ffd45c"/><circle cx="36" cy="28" r="1.4" fill="#ffd45c"/>',
  season: '<path d="M24 24V6a18 18 0 0118 18z" fill="#6bd07a"/><path d="M24 24h18a18 18 0 01-18 18z" fill="#ff9a3d"/><path d="M24 24v18A18 18 0 016 24z" fill="#dfeaff"/><path d="M24 24H6A18 18 0 0124 6z" fill="#ff9ec4"/><circle cx="24" cy="24" r="6" fill="#ffd45c"/>',
  probe: '<path d="M3 19h13v10H3zM32 19h13v10H32z" fill="#4b7bff"/><path d="M9.5 19v10M38.5 19v10M16 24h16" stroke="#c9d3ff" stroke-width="2"/><rect x="18" y="16" width="12" height="16" rx="3" fill="#ffd27a"/><path d="M17 14a7 7 0 0114 0z" fill="#eef1ff"/><path d="M24 7V3" stroke="#eef1ff" stroke-width="2.5" stroke-linecap="round"/>',
  inside: '<circle cx="24" cy="24" r="19" fill="#4aa3ff"/><path d="M24 24V5a19 19 0 0119 19z" fill="#b8401f"/><path d="M24 24V12a12 12 0 0112 12z" fill="#ff9a2e"/><circle cx="24" cy="24" r="6" fill="#fff0b0"/>',
  weight: '<path d="M8 36h32l3 7H5z" fill="#8fa2ff"/><circle cx="24" cy="13" r="9" fill="#eef1ff"/><path d="M18 13a6 5 0 0112 0 6 5 0 01-12 0z" fill="#26346e"/><path d="M17 21h14l2 11H15z" fill="#eef1ff"/><path d="M20 25h8v4h-8z" fill="#ff8f5a"/>',
  stars: '<circle cx="30" cy="22" r="17" fill="#ff5a2a"/><path d="M19 14q5-6 12-5M22 30q8 6 17-1" stroke="#ffb06a" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="10" cy="36" r="6" fill="#ffd45c"/><circle cx="3.5" cy="43" r="2" fill="#cfe0ff"/>',
  galaxy: '<g transform="rotate(-24 24 24)"><ellipse cx="24" cy="24" rx="22" ry="11" fill="#5a6fe0" opacity=".45"/><path d="M3 26c3-10 16-14 25-10M45 22c-3 10-16 14-25 10" stroke="#a9c0ff" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="24" cy="24" rx="9" ry="6" fill="#ffe0a0"/></g><circle cx="8" cy="8" r="1.8" fill="#fff"/><circle cx="40" cy="41" r="1.6" fill="#ffd45c"/>',
  night: '<circle cx="24" cy="24" r="20" fill="#16225c"/><path d="M12 14l8 5 7-3 5 9 7 6M20 19l-3 12" stroke="#8fa9ff" stroke-width="2" fill="none"/><g fill="#ffe9a0"><circle cx="12" cy="14" r="2.6"/><circle cx="20" cy="19" r="2"/><circle cx="27" cy="16" r="2"/><circle cx="32" cy="25" r="2.8"/><circle cx="39" cy="31" r="2"/><circle cx="17" cy="31" r="2.4"/></g>',
  life: '<circle cx="24" cy="24" r="20" fill="#ff6a3a" opacity=".3"/><path d="M24 3l4 13 13-5-7 12 11 7-13 1 1 13-9-10-9 10 1-13-13-1 11-7L7 11l13 5z" fill="#ffb84a"/><circle cx="24" cy="24" r="6.5" fill="#fff"/>',
  sizep: '<circle cx="8" cy="30" r="4" fill="#ff7a4a"/><circle cx="19" cy="28" r="6" fill="#4aa3ff"/><circle cx="36" cy="22" r="11.500" fill="#e0b48a"/><path d="M25 19h22M25 26h22" stroke="#b47f58" stroke-width="3"/><path d="M3 40h42" stroke="#8fa2ff" stroke-width="3" stroke-linecap="round"/>',
  sizem: '<circle cx="35" cy="24" r="10" fill="#e8b45c"/><circle cx="19" cy="26" r="7" fill="#d9dbe2"/><circle cx="7" cy="29" r="4" fill="#a9c7e8"/><circle cx="17" cy="24" r="1.800" fill="#a5a8b4"/><circle cx="21" cy="28" r="1.400" fill="#a5a8b4"/><path d="M3 40h42" stroke="#8fa2ff" stroke-width="3" stroke-linecap="round"/>',
  sized: '<circle cx="33" cy="23" r="11" fill="#d9dbe2"/><circle cx="14" cy="27" r="7" fill="#e2c3a0"/><path d="M14 31c-3-2-4-4-2.500-5.500 1.200-1 2.500.5 2.500.5s1.300-1.500 2.500-.5C18 27 17 29 14 31z" fill="#fff3e2"/><circle cx="29" cy="20" r="2.200" fill="#a5a8b4"/><path d="M3 40h42" stroke="#8fa2ff" stroke-width="3" stroke-linecap="round"/>',
  hole: '<ellipse cx="24" cy="25" rx="22" ry="6" fill="#ff8a2c"/><circle cx="24" cy="22" r="13" fill="#ffc266"/><circle cx="24" cy="23" r="9.5" fill="#05060f"/><path d="M3 25c6 5 36 5 42 0-3 8-39 8-42 0z" fill="#ffd68a"/>',
  launch: '<path d="M24 3c6 5 7 12 7 20v9H17v-9c0-8 1-15 7-20z" fill="#eef1ff"/><path d="M17 24l-6 8v5l6-4zM31 24l6 8v5l-6-4z" fill="#4b7bff"/><circle cx="24" cy="18" r="3.4" fill="#4b7bff"/><path d="M19 34h10l-2 7-3 5-3-5z" fill="#ff8f3a"/><path d="M22 34h4l-2 7z" fill="#ffe9a0"/>',
  tour: '<circle cx="17" cy="29" r="11" fill="#ffb53d"/><path d="M4 40C16 20 30 12 44 10" stroke="#8fa2ff" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round" fill="none"/><circle cx="34" cy="15" r="5" fill="#4aa3ff"/><circle cx="42" cy="30" r="4" fill="#ff7a4a"/>',
  air: '<path d="M4 44a20 20 0 0140 0z" fill="#5bb66a"/><path d="M4 44a20 20 0 0140 0" stroke="#9ed2ff" stroke-width="4" fill="none"/><path d="M1 36a24 24 0 0146 0" stroke="#4a86e8" stroke-width="4" fill="none"/><path d="M4 24a26 26 0 0140 0" stroke="#7a6bd8" stroke-width="4" fill="none"/><path d="M11 12a27 27 0 0126 0" stroke="#54e08a" stroke-width="3.5" stroke-linecap="round" fill="none"/>',
  sats: '<circle cx="22" cy="27" r="12" fill="#4aa3ff"/><path d="M15 22q5-3 8 1t-3 6-6-1z" fill="#5fce7a"/><ellipse cx="22" cy="27" rx="21" ry="8" transform="rotate(-28 22 27)" stroke="#cfd8ff" stroke-width="2" fill="none"/><g transform="rotate(20 39 13)"><rect x="35.5" y="9.5" width="7" height="7" rx="1.5" fill="#ffc24a"/><path d="M27 10.5h7v5h-7zM44 10.5h7v5h-7z" fill="#4b7bff"/></g>',
  reuse: '<path d="M24 3c4 4 5 8 5 13v14H19V16c0-5 1-9 5-13z" fill="#eef1ff"/><path d="M19 13h10v4H19z" fill="#26346e"/><path d="M19 27l-7 9M29 27l7 9" stroke="#26346e" stroke-width="3" stroke-linecap="round"/><path d="M20.500 31h7l-1.500 5h-4z" fill="#ff8f3a"/><path d="M4 38h40l-4 7H8z" fill="#8fa2ff"/><path d="M13 41.500h22" stroke="#ffd45c" stroke-width="2.500"/>',
  mass: '<circle cx="14" cy="16" r="11" fill="#ff5d7a" opacity=".45"/><circle cx="11" cy="14" r="2.400" fill="#fff"/><circle cx="18" cy="19" r="2.400" fill="#fff"/><circle cx="33" cy="31" r="13" fill="#8a98c8"/><g fill="#ffb347"><circle cx="27" cy="26" r="2.600"/><circle cx="33" cy="24" r="2.600"/><circle cx="39" cy="27" r="2.600"/><circle cx="25" cy="32" r="2.600"/><circle cx="31" cy="31" r="2.600"/><circle cx="37" cy="33" r="2.600"/><circle cx="29" cy="38" r="2.600"/><circle cx="35" cy="39" r="2.600"/><circle cx="42" cy="33" r="2"/></g>',
  gravity: '<path d="M2 48a24 20 0 0144 0z" fill="#5bb66a"/><path d="M24 22v9M19 27l5 6 5-6" stroke="#ffd45c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M24 7c-8-3-11 3-9 8s6 6 9 4c3 2 7 1 9-4s-1-11-9-8z" fill="#f0403f"/><path d="M24 7q0-4 3-5" stroke="#7a4d2a" stroke-width="2.400" stroke-linecap="round" fill="none"/>',
  bend: '<path d="M2 14q14 2 17 14 5 9 10 0Q32 16 46 14M2 24q10 2 14 11 8 12 16 0 4-9 14-11M10 12q6 20 9 30M38 12q-6 20-9 30" stroke="#8fb0ff" stroke-width="2.400" fill="none"/><circle cx="24" cy="21" r="8.500" fill="#ffb53d"/>',
  orbit: '<circle cx="24" cy="26" r="11" fill="#4aa3ff"/><path d="M18 22q5-3 7 1t-3 5-5-1z" fill="#5fce7a"/><circle cx="24" cy="26" r="19" stroke="#cfd8ff" stroke-width="2.400" stroke-dasharray="3 4" fill="none"/><path d="M24 7h13M33 3l5 4-5 4" stroke="#8ff0b4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><circle cx="23" cy="7" r="4" fill="#ffb347"/>',
  round: '<circle cx="24" cy="24" r="12" fill="#d9a06a"/><circle cx="20" cy="21" r="2.600" fill="#b17b4a"/><circle cx="28" cy="28" r="3" fill="#b17b4a"/><g fill="#b9a594"><circle cx="6" cy="8" r="3"/><circle cx="42" cy="10" r="2.600"/><circle cx="41" cy="40" r="3"/><circle cx="7" cy="39" r="2.600"/></g><path d="M10 12l4 4M38 14l-4 3M37 36l-3-3M11 36l4-3" stroke="#ffd45c" stroke-width="2.600" stroke-linecap="round"/>',
  impact: '<path d="M44 3L23 20l7 8z" fill="#ff8f3a"/><path d="M36 9L21 21l6 6z" fill="#ffe08a"/><path d="M11 24l7-6 9 3 3 8-5 8-10 1-6-6z" fill="#a08a78"/><circle cx="17" cy="26" r="2.600" fill="#6f5c4e"/><circle cx="23" cy="31" r="2" fill="#6f5c4e"/><path d="M3 45q8-7 21-3 13-4 21 3z" fill="#5bb66a"/>',
  dino: '<path d="M4 31c6 1 9-2 12-7 3-6 8-7 12-6V9c0-3 3-5 7-5h7c3 0 4 2 4 5v4H36v3h6v3h-7c0 7-2 12-6 15v9h-6v-8h-4v8h-6V33C10 36 5 35 4 31z" fill="#6fbf5a"/><circle cx="36" cy="8.500" r="1.800" fill="#12301a"/><path d="M33 23l5 2" stroke="#4f9a40" stroke-width="3" stroke-linecap="round"/>',
  guard: '<circle cx="20" cy="29" r="14" fill="#4aa3ff"/><path d="M12 24q5-4 9 0t-2 8-8-1zM23 34q5-3 8 0-2 6-6 7z" fill="#5fce7a"/><path d="M29 5l15 5v9c0 8-6 13-15 16z" fill="#ffd45c" opacity="0"/><path d="M6 15A20 20 0 0134 15" stroke="#ffd45c" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M36 4l6 1 3 5-3 5-6-1-3-5z" fill="#a08a78"/><path d="M29 15l3-2" stroke="#ff8f3a" stroke-width="3" stroke-linecap="round"/>',
  pits: '<path d="M2 24h44v20H2z" fill="#b98a5e"/><ellipse cx="24" cy="24" rx="20" ry="8" fill="#e0b784"/><ellipse cx="24" cy="25" rx="16" ry="5.600" fill="#6b4a32"/><path d="M19 28l5-6 5 6z" fill="#a97a52"/><path d="M8 38h32" stroke="#96693f" stroke-width="3" stroke-linecap="round"/>',
  quiz: '<path d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z" fill="#ffd45c"/><path d="M20 20q0-5 4.5-5t4.5 4c0 3-5 3-5 7" stroke="#5a3500" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="24" cy="32" r="2" fill="#5a3500"/>',
  board: '<rect x="6" y="5" width="36" height="38" rx="7" fill="#eef1ff"/><circle cx="17" cy="17" r="6" fill="#ff8f5a"/><circle cx="31" cy="17" r="6" fill="#ff8f5a"/><circle cx="17" cy="32" r="6" fill="#ff8f5a"/><circle cx="31" cy="32" r="5" fill="none" stroke="#9aa6d8" stroke-width="2" stroke-dasharray="3 3"/>',
};
const icon = id => svg(ICON[id]);
const BACK = '<svg viewBox="0 0 20 20"><path d="M12 3L5 10l7 7"/></svg>', X = '<svg viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16"/></svg>';
const PLAY = '<svg viewBox="0 0 20 20"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>', PAUSE = '<svg viewBox="0 0 20 20"><path d="M7 4v12M13 4v12"/></svg>';
const STAR = on => svg(`<path d="M24 5l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="${on ? '#ffd45c' : 'none'}" stroke="${on ? '#ffd45c' : '#7482bd'}" stroke-width="3" stroke-linejoin="round"/>`);

export function makePlay(app) {
  const { THREE, S, renderer, canvas, sky, by, bodies, thumb, speak, hush, calm, voice } = app, V3 = THREE.Vector3;

  /* ---------- 화면 뼈대 ---------- */
  document.body.insertAdjacentHTML('beforeend', `<div id="ui"><div class="bar"><button class="round" id="uiback" aria-label="뒤로">${BACK}</button><h2 id="uititle"></h2></div>
    <div id="marks" aria-hidden="true"></div><div id="eye" hidden><div><canvas width="400" height="400"></canvas></div><span></span></div><section id="panel"></section></div>
    <div id="sheet" hidden role="dialog" aria-modal="true"><header><button class="round" id="shback" aria-label="뒤로">${BACK}</button><h2 id="shtitle"></h2><button class="round" id="shx" aria-label="닫기">${X}</button></header><main id="shbody"></main></div>
    <div id="toast" role="status"></div>`);

  /* ---------- 3D 무대 ---------- */
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .05, 8000), turn = new app.OrbitControls(cam, canvas);
  Object.assign(turn, { enabled: false, enableDamping: true, dampingFactor: .08, enablePan: false, rotateSpeed: .7 });
  const lamp = new THREE.DirectionalLight(0xfff4e2, 3.2), fill = new THREE.HemisphereLight(0xa9bcff, 0x2a2438, .7); stage.add(lamp, lamp.target, fill);
  // 동그란 창(지구에서 본 모습)은 따로 그려서 화면 위에 붙여요
  const eyeRT = new THREE.WebGLRenderTarget(400, 400, { type: THREE.HalfFloatType, samples: 4 }), eyeCam = new THREE.PerspectiveCamera(20, 1, .1, 200);
  const hud = new THREE.Scene(), hudCam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), eyeDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ map: eyeRT.texture, depthTest: false })); hud.add(eyeDisc);
  const P = { busy: false, open: false };
  let act = null, root = null, balls = [], marks = [], W = 1, H = 1, view = { r: 5, ry: 0, dir: new V3(0, .4, 1), at: new V3() }, ox = 0, oy = 0, gx = 0, gy = 0, from = 'menu', clock = 0;

  // 태양계 화면과 같은 그림으로 천체를 하나 만들어요. shade: 다른 천체의 그림자
  const SHADE = S.planet.fragmentShader
    .replace('uniform sampler2D map,', 'uniform float crisp; uniform vec4 occ; uniform vec2 occK; uniform vec3 occC; uniform sampler2D map,')
    .replace('  gl_FragColor=', '  if(occ.w>0.){ vec3 oq=occ.xyz-vP; float ot=dot(oq,light); if(ot>0.){ float oc=1.-smoothstep(occK.x,occK.y,length(oq-ot*light)/occ.w); col=mix(col,c*occC*(diff*.9+.1),oc); } }\n  if(crisp>0.) col=mix(col,c*mix(vec3(.006,.008,.018),vec3(1.62,1.56,1.42)*(.62+.5*diff),smoothstep(-.025,.07,dot(G,light))),crisp);\n  gl_FragColor=');
  function planet(id, r, { shade, tilt, sun = new V3(1, 0, 0), geo, crisp = 0 } = {}) {
    const b = by[id], g = new THREE.Group(), axis = new THREE.Group(), u = {};
    if (id === 'sun') return star(r);
    for (const k in b.u) { const v = b.u[k].value; u[k] = { value: v && v.clone && !v.isTexture ? v.clone() : v }; }
    Object.assign(u, { occ: { value: new THREE.Vector4(0, 0, 0, 0) }, occK: { value: new THREE.Vector2(...(shade?.k || [.9, 1.1])) }, occC: { value: new THREE.Color(...(shade?.c || [0, 0, 0])) }, crisp: { value: crisp } });
    u.light.value = sun; u.radius.value = r; if (b.veil != null && id === 'venus') u.veilK.value = 1;
    const mat = new THREE.ShaderMaterial({ ...S.planet, fragmentShader: SHADE, uniforms: u });
    const mesh = new THREE.Mesh(geo || new THREE.SphereGeometry(1, 96, 64), mat); axis.rotation.z = -(tilt ?? 0) * Math.PI / 180; axis.add(mesh); g.add(axis); g.scale.setScalar(r);
    if (b.air[3] && !geo) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({ ...S.halo, uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(u.outer.value); g.add(h); }
    if (id === 'saturn' && !geo) { const h = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.3, 180), new THREE.ShaderMaterial({ ...S.ringS, uniforms: { map: { value: app.tex.ring }, light: u.light, center: u.center, radius: u.radius }, side: THREE.DoubleSide, transparent: true, depthWrite: false })); h.rotation.x = -Math.PI / 2; axis.add(h); }
    else if (id === 'saturn') u.hasRing.value = 0;
    const o = { g, axis, mesh, u, r, id }; balls.push(o); return o;
  }
  function star(r) {
    const g = new THREE.Group(), K = 3.2, mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({ ...S.sun, uniforms: { map: { value: app.tex.sun }, time: { value: 0 } } }));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...S.corona, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { o: { value: 1 }, time: { value: 0 }, k: { value: K }, size: { value: r * K } } }));
    glow.frustumCulled = false; mesh.scale.setScalar(r); g.add(mesh, glow); const o = { g, mesh, glow, r, id: 'sun', axis: mesh, star: true }; balls.push(o); return o;
  }
  const line = (pts, color, opacity = 1) => new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
  function mark(text, at, { dy = 0, big, dx = 0, r = 0, shy } = {}) { const e = el('span', big ? 'big' : '', text); $('marks').append(e); const m = { e, at, dx, dy, r, shy, on: true }; marks.push(m); return m; }

  /* ---------- 아래 설명판 ---------- */
  const cap = {}; let capText = '';
  function panel() {
    const box = $('panel'); box.replaceChildren(); box.classList.remove('mini'); const gr = el('button', 'grip'); gr.setAttribute('aria-label', '설명 접기'); gr.onclick = () => { box.classList.toggle('mini'); layout(); if (!act?.chase) zoomFit(); }; const c = el('div', 'cap'), d = el('div'); d.append(cap.t = el('b'), cap.p = el('p')); c.append(d);
    if (voice) { const h = el('button', 'hear', '읽어 줘'); h.onclick = () => speak(capText); c.append(h); }
    const top = el('div'), low = el('div'); box.append(gr, top, c, low); cap.top = top; cap.low = low; cap.key = '';
  }
  const say = (t, p) => { const k = t + p; if (k === cap.key) return; cap.key = k; cap.t.textContent = t; cap.p.textContent = p; capText = `${t}. ${p}`; };
  const seg = (list, on, now = 0, where = cap.top) => { const s = el('div', 'seg'); const set = i => [...s.children].forEach((b, j) => b.setAttribute('aria-pressed', i === j)); list.forEach((t, i) => { const b = el('button', '', t); b.onclick = () => { set(i); hush(); on(i); }; s.append(b); }); set(now); where.append(s); return s; };
  const roll = (list, on, now = 0, where = cap.top) => { // [글, 그림 번호나 색]
    const s = el('div', 'roll'); let cur = now; const set = i => [...s.children].forEach((b, j) => { const was = b.getAttribute('aria-pressed') === 'true'; b.setAttribute('aria-pressed', i === j); if (i === j && !was) { const l = b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2; s.scrollTo({ left: l, behavior: calm ? 'auto' : 'smooth' }); } });
    list.forEach(([t, p], i) => { const b = el('button', by[p] ? 'pic' : ''); if (by[p]) b.append(thumb(by[p])); else if (p) { const d = el('span', 'dot'); d.style.background = p; b.append(d); } b.append(t); b.onclick = () => { set(cur = i); hush(); on(i); }; s.append(b); });
    where.append(s); set(now); requestAnimationFrame(() => { [...s.children].forEach(b => b.removeAttribute('aria-pressed')); set(cur); }); return { box: s, set };
  };
  // 저절로 움직이다가 손을 대면 따라 움직이는 막대
  function slide({ min, max, value, label, secs = 12, on, extra, hold }) {
    const r = el('div', 'run'), b = el('button', 'round'), i = el('input'); Object.assign(i, { type: 'range', min, max, step: (max - min) / 1000, value }); i.setAttribute('aria-label', label);
    let v = +value, play = !calm, rest = 0; const show = () => { b.innerHTML = play ? PAUSE : PLAY; b.setAttribute('aria-label', play ? '멈추기' : '움직이기'); }; show();
    i.oninput = () => { v = +i.value; if (play) { play = false; show(); } on(v); }; b.onclick = () => { play = !play; show(); };
    r.append(b, i); if (extra) { const e = el('button', 'pill', extra[0]); e.onclick = () => { play = false; show(); o.set(extra[1]()); }; r.append(e); } cap.low.append(r);
    const o = { tick(dt) { if (!play) return; if (rest > 0) { rest -= dt; return; } const n = v + (max - min) * dt / secs; if (hold != null && v < hold && n >= hold) { v = hold; rest = 2.6; } else v = n > max ? min + (n - max) : n; i.value = v; on(v); }, set(x) { v = x; i.value = x; on(v); }, stop() { play = false; show(); }, play() { play = !calm; show(); }, get value() { return v; }, get playing() { return play; } };
    on(v); return o;
  }

  /* ---------- 자리 맞추기 ---------- */
  function region() { const p = $('panel').getBoundingClientRect(), wide = W >= 760 || W >= 560 && W > H, e = $('eye').hidden ? 0 : $('eye').getBoundingClientRect().height; return wide ? [p.right + 10, 70, W, H - 16] : [0, 62 + e * .62, W, p.top - 6]; }
  function dist(rx, ry) { const [a, b, c, d] = region(), k = H / 2 / Math.tan(cam.fov * Math.PI / 360) / .92; return Math.max(rx / ((c - a) / 2), (ry || rx) / (Math.max(90, d - b) / 2)) * k; }
  function layout(snap) {
    [W, H] = app.size(); cam.aspect = W / H; const [a, b, c, d] = region(); gx = W / 2 - (a + c) / 2; gy = H / 2 - (b + d) / 2; if (snap) { ox = gx; oy = gy; }
    Object.assign(hudCam, { right: W, top: H }); hudCam.updateProjectionMatrix();
    const q = $('eye').firstElementChild.getBoundingClientRect(); eyeDisc.scale.setScalar(Math.max(1, q.width / 2 - 2)); eyeDisc.position.set(q.left + q.width / 2, H - q.top - q.height / 2, 0);
  }
  function frameOn(r, ry, dir, at) { Object.assign(view, { r, ry }); if (dir) view.dir.set(...dir).normalize(); view.at.set(...(at || [0, 0, 0])); aim(); }
  function aim() { const d = dist(view.r, view.ry); cam.position.copy(view.dir).multiplyScalar(d).add(view.at); turn.target.copy(view.at); turn.minDistance = d * .35; turn.maxDistance = d * 2.2; cam.lookAt(view.at); }
  function zoomFit() { const d = dist(view.r, view.ry), o = cam.position.clone().sub(turn.target).setLength(d); turn.minDistance = d * .35; turn.maxDistance = d * 2.2; cam.position.copy(turn.target).add(o); }
  addEventListener('resize', () => { if (P.busy) { layout(true); if (!act.chase) aim(); } });

  const ctx = { ...app, play: id => start(id), out: () => close(), stage, cam, turn, planet, star, line, mark, say, seg, roll, slide, frameOn, layout, dist, lamp, fill, el, cap,
    speak: () => speak(capText), read: speak, eye: null, sizeNow: () => [W, H],
    note: (t, cls) => { const s = el('small', cls, t); cap.low.append(s); return s; },
    go: (t, on) => { const b = el('button', 'wide hot', t); b.onclick = on; cap.low.append(b); return b; },
    look(kind, text) { // 동그란 창: 'gl' 은 3D, '2d' 는 그림, null 은 없음
      $('eye').hidden = !kind; if (!kind) return ctx.eye = null; $('eye').lastElementChild.textContent = text; const c = $('eye').querySelector('canvas'); c.style.visibility = kind === '2d' ? '' : 'hidden';
      if (kind === '2d') { ctx.eye = null; return c.getContext('2d'); }
      const s = new THREE.Scene(); eyes.push(s); s.background = new THREE.Color(0x050a1e); ctx.eye = { scene: s, cam: eyeCam }; return ctx.eye; } };

  const eyes = []; // 동그란 창의 장면도 나갈 때 함께 치워요
  function leave() {
    if (!act) return; act.end?.(); act = null; hush(); marks = []; balls = []; $('marks').replaceChildren(); ctx.look(null);
    const seen = new Set(); [root, ...eyes].forEach(r => r.traverse(o => { if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); } if (o.isInstancedMesh) o.dispose(); o.skeleton?.dispose(); if (o.material) [].concat(o.material).forEach(m => { for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap']) if (m[k]?.isCanvasTexture) m[k].dispose(); m.dispose(); }); })); eyes.length = 0; app.quality(1); stage.remove(root); root = null;
  }
  function start(id, arg) {
    if (id === 'quiz') { from = 'menu'; return quiz(); }
    if (id === 'tour') { close(); setTimeout(app.tour, 60); return; }
    if (SIZES[id]) { close(); setTimeout(() => { app.sizes(SIZES[id]); stamp(id); }, 200); return; }
    from = arg ? 'card' : 'menu'; opened(); leave(); $('sheet').hidden = true; P.busy = true; document.body.classList.add('playing');
    app.controls.enabled = false; turn.enabled = true; stage.add(sky); sky.position.set(0, 0, 0);
    root = new THREE.Group(); stage.add(root); lamp.position.set(5, 3, 5); lamp.intensity = 3.2; fill.intensity = .7; cam.fov = 40; cam.up.set(0, 1, 0); [W, H] = app.size();
    $('uititle').textContent = PLAYS.find(p => p[0] === id)[1]; panel(); ctx.root = root; act = ACTS[id](ctx, arg); act.id = id; layout(true); if (!act.chase) aim(); act.ready?.();
    stamp(id);
  }
  function exit() { leave(); if (!P.busy) return; P.busy = false; document.body.classList.remove('playing'); turn.enabled = false; app.scene.add(sky); app.controls.enabled = true; app.back(); }

  const tmp = new V3();
  function draw(dt) {
    if (!act) return; clock += dt; act.tick?.(dt); if (turn.enabled && !act.chase) turn.update();
    ox += (gx - ox) * Math.min(1, dt * 6); oy += (gy - oy) * Math.min(1, dt * 6); cam.setViewOffset(W, H, ox, oy, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); act.late?.(); stage.updateMatrixWorld(); sky.position.copy(cam.position);
    for (const o of balls) if (o.star) { o.mesh.material.uniforms.time.value = o.glow.material.uniforms.time.value = calm ? 0 : clock; } else { o.g.getWorldPosition(o.u.center.value); o.u.radius.value = o.r; o.u.ringN.value.set(0, 1, 0).transformDirection(o.axis.matrixWorld); }
    const taken = []; // shy: 자리가 겹치면 숨는 이름표
    for (const m of marks.some(m => m.shy) ? [...marks].sort((a, b) => (b.first || 0) - (a.first || 0)) : marks) { const p = typeof m.at === 'function' ? m.at(tmp) : tmp.copy(m.at); const far = p && p.distanceTo(cam.position); let ok = m.on && p && (p.project(cam), p.z < 1); const low = m.r ? m.r / far / Math.tan(cam.fov * Math.PI / 360) * H / 2 + 15 : 0, X = ok && (p.x + 1) * W / 2 + m.dx, Y = ok && (1 - p.y) * H / 2 + m.dy + low;
      if (ok && m.shy && Y < 60) ok = false; if (ok && m.shy) { const key = m.e.textContent + m.e.style.fontSize, w = (m.key === key ? m.w : (m.key = key, m.w = m.e.offsetWidth)) / 2 + 3; if (taken.some(([a, b, c]) => Math.abs(a - X) < w + c && Math.abs(b - Y) < 21)) ok = false; else taken.push([X, Y, w]); }
      m.e.style.opacity = ok ? 1 : 0; if (ok) m.e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)`; }
    if (ctx.eye) { const old = renderer.getRenderTarget(); ctx.eye.scene.updateMatrixWorld(); renderer.setRenderTarget(eyeRT); renderer.render(ctx.eye.scene, ctx.eye.cam); renderer.setRenderTarget(old); }
    renderer.render(stage, cam); if (ctx.eye) { renderer.autoClear = false; renderer.render(hud, hudCam); renderer.autoClear = true; }
  }

  /* ---------- 열고 닫기 (휴대폰의 뒤로 단추도 돼요) ---------- */
  function opened() { app.stopTrip(); if (P.open) return; P.open = true; try { history.pushState({ play: 1 }, ''); } catch {} }
  function close(pop) { if (!P.open) return; P.open = false; exit(); hush(); $('sheet').hidden = true; if (!pop) try { if (history.state?.play) history.back(); } catch {} }
  function back() { hush(); if (P.busy) { exit(); from === 'menu' ? menu() : close(); } else if (screen === 'menu') close(); else menu(); }
  addEventListener('popstate', () => { if (P.open) close(true); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && P.open) { e.stopPropagation(); back(); } });
  $('uiback').onclick = $('shback').onclick = back; $('shx').onclick = () => close(); $('play').onclick = () => menu();
  let screen = 'menu';
  function sheet(name, title) { opened(); exit(); $('toast').classList.remove('on'); screen = name; $('shtitle').textContent = title; $('shback').hidden = name === 'menu'; $('sheet').hidden = false; const b = $('shbody'); b.replaceChildren(); b.scrollTop = 0; return b; }

  function menu() {
    const b = sheet('menu', '놀이'), n = got.size; let t = el('div', 'tiles top');
    const PIC = GROUPS.flatMap(g => g[1]);
    const add = (id, name, sub, on, cls) => { if (PIC.includes(id)) { const k = el('button', 'pict' + (got.has(id) ? ' seen' : '')), p = el('i'), i = PIC.indexOf(id), d = el('div'); p.style.backgroundPosition = `${i % 4 / 3 * 100}% ${Math.floor(i / 4) / (Math.ceil(PIC.length / 4) - 1) * 100}%`; d.append(el('b', '', name), el('span', '', sub)); k.append(p, d); k.onclick = on; t.append(k); return; } const k = el('button', cls); k.append(icon(id), el('b', '', name), el('span', '', sub)); k.onclick = on; t.append(k); };
    add('board', '도장판', `${n} / ${ALL.length}개`, board, 'half'); add('quiz', '우주 퀴즈', '별 다섯 개 모으기', () => start('quiz'), 'half'); b.append(t); const all = el('div', 'groups'); b.append(all); for (const [g, ids] of GROUPS) { const s = el('section'); s.style.setProperty('--n', ids.length); t = el('div', 'tiles'); const h = el('h3', '', g); if (g === '이해') h.append(el('small', '', '여기부터 차례로 보면 좋아요')); s.append(h, t); all.append(s); for (const id of ids) { const p = PLAYS.find(p => p[0] === id); add(id, p[1], p[2], () => start(id)); } }
  }

  /* ---------- 도장 ---------- */
  const KEY = 'solar-stamps', ALL = [...bodies.map(b => b.id), ...PLAYS.map(p => p[0])]; let got = new Set();
  try { got = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter(i => ALL.includes(i))); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch {} };
  let tt; function toast(id, big, small) { const t = $('toast'), d = el('div', '', big); d.append(el('small', '', small)); t.replaceChildren(icon(id), d); t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  const full = c => bodies.filter(b => b.cat === c).every(b => got.has(b.id));
  function stamp(id) {
    if (got.has(id) || id === 'quiz' && !stamp.quiz) return; got.add(id); save(); const b = by[id], name = b ? b.name : PLAYS.find(p => p[0] === id)[1];
    if (got.size === ALL.length) toast('board', '태양계 박사!', '도장을 모두 모았어요'); else if (b && TITLES[b.cat] && full(b.cat)) toast('board', `${TITLES[b.cat]}!`, `${b.cat} 도장을 모두 모았어요`); else toast('board', '도장 쾅!', `${name} · ${got.size}번째 도장`);
  }
  function board() {
    const b = sheet('board', '도장판'), m = el('div', 'meter'), i = el('i'); i.style.width = got.size / ALL.length * 100 + '%'; m.append(i); b.append(m, el('div', '', got.size === ALL.length ? '도장을 모두 모았어요. 태양계 박사예요!' : `${ALL.length}개 가운데 ${got.size}개를 모았어요. 어두운 그림을 누르면 찾아가요.`));
    const part = (title, list, make) => { const h = el('h3', '', title), n = list.filter(x => got.has(x)).length, g = el('div', 'board'); h.append(el('small', '', `${n} / ${list.length}`)); if (TITLES[title] && n === list.length) h.append(el('em', '', TITLES[title])); for (const x of list) { const k = el('button', got.has(x) ? 'yes' : 'no'); make(k, x); g.append(k); } b.append(h, g); };
    part('놀이', PLAYS.map(p => p[0]), (k, x) => { k.append(icon(x), PLAYS.find(p => p[0] === x)[1].replace('빛·로켓 ', '')); k.onclick = () => start(x); });
    for (const c of Object.keys(CATS)) part(c, bodies.filter(x => x.cat === c).map(x => x.id), (k, x) => { k.classList.add('pic'); k.append(thumb(by[x]), by[x].name); k.onclick = () => { close(); app.visit(by[x]); }; });
    const r = el('button', 'plain', '도장을 모두 지우고 처음부터'); let sure = false; r.onclick = () => { if (!sure) { sure = true; r.textContent = '정말 지울까요? 한 번 더 누르면 지워져요'; return; } got.clear(); save(); board(); }; b.append(r);
  }

  /* ---------- 퀴즈 ---------- */
  let level = 0, test = false;
  const planets = bodies.filter(b => b.cat === '행성');
  function make(lv) { // 문제 하나: { ask, show, opts:[{id|text}], ok, tip }
    const k = Math.random();
    if (k < .3) { const cats = lv ? ['행성', '위성', '왜소행성', '소행성', '혜성', '항성'] : ['행성', '위성', '항성'], pool = lv ? bodies : [by.sun, ...planets, by.moon, by.io, by.titan, by.europa], b = pick(pool.filter(x => cats.includes(x.cat)));
      return { key: 'c' + b.id, ask: `${b.name}${josa(b.name)} 무엇일까요?`, show: b.id, ok: b.cat, opts: shuffle([b.cat, ...shuffle(cats.filter(c => c !== b.cat)).slice(0, 2)]), tip: `${b.cat}: ${CATS[b.cat][1]}` }; }
    if (k < .5) { const pool = lv ? bodies.filter(b => b.real > .1) : [by.sun, ...planets, by.moon]; let a, b; do { a = pick(pool); b = pick(pool); } while (a === b || Math.max(a.real, b.real) / Math.min(a.real, b.real) < (lv ? 1.25 : 1.8)); const big = a.real > b.real ? a : b;
      return { key: 'b' + [a.id, b.id].sort(), ask: '누가 더 클까요?', ok: big.id, opts: [a.id, b.id], tip: '놀이의 "크기 비교"에서 줄을 세워 보면 알 수 있어요.' }; }
    if (k < .65) { const pool = lv ? bodies.filter(b => ['행성', '왜소행성', '위성'].includes(b.cat)) : [by.sun, ...planets, by.moon], b = pick(pool), same = shuffle(pool.filter(x => x !== b)).slice(0, 2);
      return { key: 'n' + b.id, ask: '이 천체의 이름은 무엇일까요?', show: b.id, ok: b.name, opts: shuffle([b.name, ...same.map(x => x.name)]), tip: b.text.split(/(?<=[.!?])\s/)[0] }; }
    if (lv && k < .75) { const m = pick(bodies.filter(b => b.isMoon && b.parent !== 'pluto')), own = [...new Set(bodies.filter(b => b.isMoon && b.parent !== m.parent && b.parent !== 'pluto').map(b => b.parent))];
      return { key: 'm' + m.id, ask: `${m.name}${josa(m.name)} 누구의 위성일까요?`, show: m.id, ok: m.parent, opts: shuffle([m.parent, ...shuffle(own).slice(0, 2)]), tip: '아래 목록에서 점선으로 이어진 묶음을 떠올려 봐요.' }; }
    const q = pick(QUIZ.filter(x => lv ? true : x[0] === 0)); return { key: q[1], ask: q[1], ok: q[2], opts: shuffle([q[2], ...q[3]]), tip: q[4] };
  }
  const josa = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '은' : '는'; };
  function quiz() {
    const b = sheet('quiz', '우주 퀴즈'), d = el('div', 'mid'); b.append(d); const pic = icon('quiz'); pic.style.cssText = 'display:block;width:110px;margin:10px auto'; d.append(pic, el('p', 'ask', '다섯 문제를 풀고 별을 모아요!'));
    seg(['쉬움', '어려움'], i => level = i, level, d);
    const l = el('label', 'check'), c = el('input'); c.type = 'checkbox'; c.checked = test; c.onchange = () => test = c.checked; l.append(c, '테스트 모드: 정답을 점선으로 미리 보여 주고, 도장은 찍지 않아요'); d.append(l);
    const g = el('button', 'wide hot', '시작!'); g.onclick = round; d.append(g);
  }
  function round() {
    const list = [], keys = new Set(); while (list.length < 5) { const q = make(level); if (!keys.has(q.key)) { keys.add(q.key); list.push(q); } }
    const res = []; const next = () => res.length < 5 ? ask(list[res.length], res, next) : done(res); next();
  }
  const stars = res => { const s = el('div', 'stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', `별 ${res.filter(Boolean).length}개`); for (let i = 0; i < 5; i++) s.append(STAR(res[i])); return s; };
  function ask(q, res, next) {
    const b = sheet('quizing', `${res.length + 1}번 문제`), o = el('div', 'opts'), tip = el('div', 'tip'); let miss = false, over = false;
    b.append(stars(res)); if (q.show) { const s = el('div', 'show pic'); s.append(thumb(by[q.show])); b.append(s); } b.append(el('p', 'ask', q.ask), o, tip);
    if (!q.opts.every(x => by[x])) o.classList.toggle('text', q.opts.some(x => x.length > 6));
    for (const x of q.opts) { const k = el('button', by[x] ? 'pic' : ''); if (by[x]) k.append(thumb(by[x]), by[x].name); else k.textContent = x; if (test && x === q.ok) k.classList.add('peek');
      k.onclick = () => { if (over || k.classList.contains('bad')) return;
        if (x !== q.ok) { miss = true; k.classList.add('bad'); tip.textContent = `아쉬워요! ${q.tip} 다시 골라 봐요.`; speak(tip.textContent); return; }
        over = true; k.classList.add('ok'); res.push(!miss); b.replaceChild(stars(res), b.firstChild); tip.textContent = miss ? '맞았어요! 이제 알겠지요?' : '딩동댕! 별을 받았어요!'; speak(tip.textContent);
        const g = el('button', 'wide hot mid', res.length < 5 ? '다음 문제' : '결과 보기'); g.onclick = next; b.append(g); g.scrollIntoView({ block: 'nearest' }); };
      o.append(k); }
    speak(q.ask + ' ' + q.opts.map(x => by[x] ? by[x].name : x).join(', '));
  }
  function done(res) {
    const n = res.filter(Boolean).length, b = sheet('quizing', '다 풀었어요!'), d = el('div', 'mid'); d.append(stars(res), el('p', 'ask', n === 5 ? '다섯 개 모두! 우주 박사님이네요!' : `별 ${n}개를 모았어요. ${n > 2 ? '아주 잘했어요!' : '한 번 더 해 볼까요?'}`)); b.append(d);
    const g = el('button', 'wide hot', '새 문제 풀기'), m = el('button', 'wide', '놀이로'); g.onclick = quiz; m.onclick = menu; d.append(g, m); speak(d.querySelector('.ask').textContent);
    if (n === 5 && !test) { stamp.quiz = true; stamp('quiz'); }
  }

  // 천체 카드에 더해지는 단추
  P.chips = b => [...(b.id === 'sun' ? [['play:stars', '별 크기 비교'], ['play:bend', '휘어진 우주']] : []), ...(INSIDE[b.id] ? [['play:inside', '속 보기']] : []), ...(GRAV[b.id] ? [['play:weight', '몸무게 재기']] : []), ...(b.id === 'earth' ? [['play:gravity', '중력이 뭘까?'], ['play:air', '대기권'], ['play:sats', '인공위성'], ['play:dino', '공룡이 사라진 날'], ['play:guard', '지구 지키기'], ['play:day', '낮과 밤'], ['play:season', '계절']] : []), ...(b.cat === '소행성' ? [['play:impact', '떨어뜨리기'], ['play:guard', '지구 지키기'], ['play:round', '왜 둥글까?']] : []), ...(b.id === 'mimas' ? [['play:pits', '구덩이 구경']] : []), ...(b.id === 'moon' ? [['play:orbit', '왜 안 떨어질까?'], ['play:pits', '구덩이 구경'], ['play:phase', '달 모양'], ['play:eclipse', '일식과 월식']] : [])];
  P.shot = () => { if (!act) return; cam.setViewOffset(W, H, 0, 0, W, H); cam.updateProjectionMatrix(); act.late?.(); renderer.render(stage, cam); }; // 사진은 가운데에 맞춰 찍어요
  Object.assign(P, { frame: draw, start, menu, close, stamp, board, quiz, act: () => act?.id, title: () => $('uititle').textContent, got: () => got, make });
  return P;
}

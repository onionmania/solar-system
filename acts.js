// 우주 놀이의 3D 장면들. 각 함수는 장면을 만들고 { tick(dt), end() } 를 돌려줘요. 햇빛은 따로 말이 없으면 +x 에서 와요.
import { INSIDE, GRAV, GRAV_TEXT, PROBES, RIDES, PLACES, STARS } from './play-data.js';
import { makeModels } from './models.js';
import { makeHome } from './home.js';
import { makeCraft } from './craft.js';
import { galaxy } from './galaxy.js';
import { life, hole, night, launch } from './acts2.js';
import { air, sats, reuse } from './acts3.js';
import { impact, dino, guard, pits } from './acts4.js';
import { mass, gravity, bend, orbit, round } from './acts5.js';
import { LOOK, makeLooks } from './starlook.js';

const RAD = Math.PI / 180, mixn = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mean = d => ((d % 360) + 360) % 360;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const spot = (T, lat, lon, r = 1) => new T.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)).multiplyScalar(r); // 지도 위의 자리
const circle = (T, R, n = 128) => Array.from({ length: n + 1 }, (_, i) => new T.Vector3(Math.cos(i / n * 2 * Math.PI) * R, 0, -Math.sin(i / n * 2 * Math.PI) * R));
// 햇빛 화살표
function rays(x, T, from, to, ys) { // 빛 알갱이가 흘러가는 화살표
  const L = from - to, t = { value: 0 }, m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t, L: { value: L } }, vertexShader: 'varying vec3 p,n,w;void main(){p=(modelMatrix*vec4(position,1.)).xyz;w=p;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: `varying vec3 p,n,w;uniform float t,L;void main(){float e=pow(abs(dot(normalize(n),normalize(cameraPosition-w))),1.3),u=(${from.toFixed(3)}-p.x)/L,f=.5+.5*sin(u*19.-t*5.);gl_FragColor=vec4(mix(vec3(1.,.66,.2),vec3(1.,.95,.72),e*f),(.25+.9*e)*(.35+.65*f)*smoothstep(-.02,.25,u));}` });
  for (const [y, z] of ys) { const g = new T.Group(), s = new T.Mesh(new T.CapsuleGeometry(.026, L - .2, 6, 14), m), h = new T.Mesh(new T.ConeGeometry(.095, .27, 28), m); s.rotation.z = h.rotation.z = Math.PI / 2; h.position.x = -L / 2; s.position.x = .1; s.onBeforeRender = () => t.value = performance.now() / 1000 % 1000; g.add(s, h); g.position.set((from + to) / 2, y, z); x.root.add(g); }
}

const moonIcon = (el, deg) => { const e = el('span', 'lune'), k = Math.cos(deg * RAD), r = deg <= 180; e.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#2b3566" stroke="#93a3dd"/><path d="M12 2A10 10 0 0 ${+r} 12 22A${Math.max(.01, Math.abs(k) * 10)} 10 0 0 ${+(r ? k < 0 : k > 0)} 12 2" fill="#fff3c8"/></svg>`; return e; };

/* ---------- 달의 나이: 해와 달 사이 각도(도) ---------- */
export function moonAngle(d) { // d: 2000-01-01 12시부터 지난 날
  const D = 297.8502 + 12.19074912 * d, M = (357.5291 + .98560028 * d) * RAD, N = (134.9634 + 13.06499295 * d) * RAD, r = D * RAD;
  return mean(D + 6.289 * Math.sin(N) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * r - N) + .658 * Math.sin(2 * r));
}

const CRISP = { crisp: 1 }; // 밝은 쪽은 더 밝게, 어두운 쪽은 더 어둡게
export const ACTS = {
  galaxy, life, hole, night, launch, air, sats, reuse, impact, dino, guard, pits, mass, gravity, bend, orbit, round,
  /* ---------- 일식과 월식 ---------- */
  eclipse(x) {
    const T = x.THREE, R = 3.6, at = new T.Vector3(-1.7, 0, 0); let lunar = false, ctl;
    const sun = x.star(2.6); sun.g.position.set(8.6, 0, 0); const earth = x.planet('earth', 1.2, { shade: { k: [.8, 2.1], c: [.01, .01, .02] } }), moon = x.planet('moon', .36, { shade: { k: [.86, 1.06], c: [1.1, .3, .12] } });
    earth.g.position.copy(at); earth.mesh.rotation.y = -2.2; x.root.add(sun.g, earth.g, moon.g); const ring = x.line(circle(T, R), 0x7f8fc8, .6); ring.position.copy(at); x.root.add(ring);
    const veil = (a, b, len, o) => { const m = new T.Mesh(new T.CylinderGeometry(a, b, len, 48, 1, true), new T.MeshBasicMaterial({ color: 0x8fa6ff, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.z = -Math.PI / 2; x.root.add(m); return m; }; // 넓은 쪽(a)이 +x
    const cone = veil(.36, .2, R - 1.75, .1), wide = veil(.36, .62, R - 1.75, .06), dark = veil(1.2, .95, 5.6, .16); dark.position.set(at.x - 2.8, 0, 0);
    x.mark('지구', earth.g.position, { r: 1.2 }); x.mark('달', moon.g.position, { r: .36 }); x.mark('해', new T.Vector3(8.6, 0, 0), { dy: 0 });
    // 지구에서 본 모습
    const eye = x.look('gl', '지구에서 보면'), s2 = x.star(1), disc = new T.Mesh(new T.CircleGeometry(1.09, 64), new T.MeshBasicMaterial({ color: 0x0a0f26 })), m2 = x.planet('moon', 1, { sun: new T.Vector3(0, 0, 1), shade: { k: [.94, 1.05], c: [1, .27, .1] } });
    disc.position.z = 1.2; m2.axis.rotation.y = -Math.PI / 2; eye.scene.add(s2.g, disc, m2.g); eye.cam.fov = 20; eye.cam.position.set(0, 0, 10.5); eye.cam.lookAt(0, 0, 0); eye.cam.updateProjectionMatrix(); const day = new T.Color(0x5fa8ee), night = new T.Color(0x060b22);
    const put = t => {
      if (!lunar && Math.abs(t) < .035) t = 0;
      const a = t * .5 + (lunar ? Math.PI : 0); moon.g.position.set(at.x + Math.cos(a) * R, 0, -Math.sin(a) * R);
      cone.visible = wide.visible = !lunar; dark.visible = lunar; const len = R - 1.75; for (const c of [cone, wide]) c.position.set(moon.g.position.x - len / 2, 0, moon.g.position.z);
      earth.u.occ.value.set(moon.g.position.x, 0, moon.g.position.z, lunar ? 0 : .36); moon.u.occ.value.set(at.x, 0, 0, lunar ? 1.12 : 0);
      s2.g.visible = disc.visible = !lunar; m2.g.visible = lunar; disc.position.x = -t * 3; m2.u.occ.value.set(t * 3.9, 0, 6, lunar ? 2.6 : 0);
      const cover = lunar ? 1 : clamp(1 - Math.abs(t) / .68), full = !lunar && t === 0; eye.scene.background.copy(day).lerp(night, lunar ? 1 : full ? 1 : cover * cover * .75); s2.glow.material.uniforms.o.value = full ? 1.6 : .25;
      const p = Math.abs(t);
      if (!lunar) p > .68 ? x.say(t < 0 ? '달이 해 앞으로 가요' : '달이 해를 지나갔어요', '달은 지구 둘레를 돌아요. 막대를 움직여서 해와 지구 사이에 달을 넣어 봐요.') : full ? x.say('해가 모두 숨었어요!', '낮인데도 깜깜해져요. 해 둘레에 하얀 빛이 보이지요? 이것을 개기 일식이라고 해요.') : x.say('해가 조금 가려졌어요', '달이 해 앞을 지나가고 있어요. 지구에 까만 달 그림자가 생겼어요. 이것이 일식이에요.');
      else p > .9 ? x.say(t < 0 ? '달이 지구 뒤로 가요' : '달이 그림자에서 나왔어요', '지구 뒤에는 커다란 그림자가 있어요. 막대를 움직여서 달을 그림자에 넣어 봐요.') : p < .41 ? x.say('달이 붉게 변했어요!', '달이 지구 그림자 속에 쏙 들어왔어요. 지구 공기를 지나온 붉은빛만 달에 닿아서 빨개요. 이것이 월식이에요.') : x.say('달이 조금 가려졌어요', '지구 그림자가 달을 덮고 있어요. 그림자 끝이 둥글지요? 지구가 둥글어서 그래요!');
    };
    const note = x.el('small'), swap = () => { note.className = lunar ? '' : 'warn'; note.textContent = lunar ? '달길이 조금 기울어 있어서 보름달마다 월식이 생기지는 않아요. 크기와 거리는 보기 좋게 바꿨어요.' : '진짜 해는 절대로 맨눈으로 보면 안 돼요! 일식을 볼 때는 일식용 안경을 꼭 써요.'; };
    x.seg(['일식', '월식'], i => { lunar = !!i; swap(); x.frameOn(5, 2.9, [1, .62, -.85], [lunar ? -1.6 : .2, 0, 0]); ctl.set(-1); });
    ctl = x.slide({ min: -1, max: 1, value: -1, label: '달 움직이기', secs: 11, hold: 0, on: put }); x.cap.low.append(note); swap(); x.frameOn(5, 2.9, [1, .62, -.85], [.2, 0, 0]);
    return { tick: d => ctl.tick(d) };
  },

  /* ---------- 달 모양 ---------- */
  phase(x) {
    const T = x.THREE, R = 3, sun = x.star(1.6), earth = x.planet('earth', .95), moon = x.planet('moon', .46, CRISP); sun.g.position.set(8.2, 0, 0); x.root.add(sun.g, earth.g, moon.g, x.line(circle(T, R), 0x7f8fc8, .6)); earth.mesh.rotation.y = -2.2;
    rays(x, T, 5.2, 4.1, [[0, -1.5], [0, 0], [0, 1.5]]); x.mark('햇빛', new T.Vector3(4.6, 0, -.75), {}); x.mark('지구', new T.Vector3(), { r: .95 }); x.mark('달', moon.g.position, { r: .46 });
    const sight = x.line([new T.Vector3(), new T.Vector3(1, 0, 0)], 0xffe08a, .7); x.root.add(sight);
    const eye = x.look('gl', '지구에서 보면'), m2 = x.planet('moon', 1, { sun: new T.Vector3(0, 0, 1), ...CRISP }), edge = x.line(circle(T, 1.012).map(p => p.set(p.x, p.z, 0)), 0x8fa0dc, .55); eye.scene.add(edge); m2.axis.rotation.y = -Math.PI / 2; eye.scene.add(m2.g); eye.cam.fov = 20; eye.cam.position.set(0, 0, 6.6); eye.cam.lookAt(0, 0, 0); eye.cam.updateProjectionMatrix();
    const NAMES = [[9, '달이 안 보여요 (삭)', '달이 해와 같은 쪽에 있어요. 햇빛이 달 뒤쪽만 비춰서 우리에게는 안 보여요.'], [62, '초승달', '오른쪽이 살짝 밝아졌어요. 해가 진 다음 서쪽 하늘에서 볼 수 있어요.'], [112, '상현달', '오른쪽 반이 밝은 반달이에요. 밝은 쪽에는 언제나 해가 있어요.'], [171, '점점 커지는 달', '밝은 쪽이 매일 조금씩 넓어져요. 곧 보름달이 돼요!'], [189, '보름달', '해와 반대쪽에 있어서 앞쪽이 모두 밝아요. 동그란 달을 밤새 볼 수 있어요!'], [248, '점점 작아지는 달', '이제 오른쪽부터 어두워져요. 밤늦게 떠올라요.'], [300, '하현달', '왼쪽 반이 밝은 반달이에요. 한밤중에 떠서 아침까지 보여요.'], [351, '그믐달', '왼쪽만 가늘게 남았어요. 해 뜨기 전 새벽에 볼 수 있어요.'], [361, '달이 안 보여요 (삭)', '달이 해와 같은 쪽에 있어요. 햇빛이 달 뒤쪽만 비춰서 우리에게는 안 보여요.']];
    let pics; const put = v => { const e = v / 29.53 * 360, a = e * RAD; moon.g.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R); moon.axis.rotation.y = a + Math.PI; m2.u.light.value.set(Math.sin(a), 0, -Math.cos(a)); sight.scale.setScalar(R - .42); sight.rotation.y = a; const n = NAMES.find(n => e <= n[0]); x.say(n[1], n[2]); pics?.set(JUMP.findIndex(([q]) => n[1].startsWith(q) || q === '삭' && n[1].includes('삭')), true); };
    // 모양을 골라서 바로 가기
    const JUMP = [['초승달', 45], ['상현달', 90], ['보름달', 180], ['하현달', 270], ['그믐달', 315], ['삭', 0]]; pics = x.roll(JUMP.map(([n]) => [n]), i => { ctl.stop(); ctl.set(JUMP[i][1] / 360 * 29.53); }, -1);
    [...pics.box.children].forEach((b, i) => b.prepend(moonIcon(x.el, JUMP[i][1])));
    const now = () => moonAngle(x.day()) / 360 * 29.53, ctl = x.slide({ min: 0, max: 29.53, value: now(), label: '달 움직이기', secs: 24, on: put, extra: ['오늘 밤', now] }); ctl.stop();
    x.note('달은 스스로 빛나지 않고 햇빛을 받아서 빛나요. 한 달에 한 번씩 모양이 돌아와요.'); x.frameOn(4.5, 3.5, [0, 1.15, -1], [.7, 0, 0]);
    return { tick: d => ctl.tick(d) };
  },

  /* ---------- 낮과 밤 ---------- */
  day(x) {
    const T = x.THREE, earth = x.planet('earth', 2), sun = x.star(2.2); sun.g.position.set(11, 0, 0); x.root.add(earth.g, sun.g); rays(x, T, 4.4, 2.9, [[1, 0], [0, 0], [-1, 0]]); x.mark('햇빛', new T.Vector3(3.7, .45, 0));
    const axis = x.line([new T.Vector3(0, -2.7, 0), new T.Vector3(0, 2.7, 0)], 0xffffff, .6); x.root.add(axis);
    const pin = (lat, lon, c, name) => { const g = new T.Group(), p = spot(T, lat, lon), b = new T.Mesh(new T.SphereGeometry(.05, 20, 14), new T.MeshBasicMaterial({ color: c })), s = new T.Mesh(new T.CylinderGeometry(.008, .008, .16, 8), new T.MeshBasicMaterial({ color: 0xffffff })); b.position.copy(p).multiplyScalar(1.16); s.position.copy(p).multiplyScalar(1.08); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p); g.add(b, s); earth.mesh.add(g);
      const m = x.mark(name, v => { b.getWorldPosition(v); const hid = v.clone().normalize().dot(x.cam.position.clone().sub(v).normalize()) < -.12; return hid ? null : v; }, { dy: -18, big: true }); return m; };
    pin(37, 127.5, 0xff5f4d, '우리나라'); pin(-15.8, -47.9, 0xffd45c, '브라질');
    const home = makeHome(T, x.look('gl', '우리 집에서 보면')), clock = h => { const m = Math.floor(h * 60) % 1440, H = Math.floor(m / 60), M = Math.floor(m % 60 / 10) * 10; return `${H < 6 ? '새벽' : H < 9 ? '아침' : H < 12 ? '오전' : H < 13 ? '낮' : H < 18 ? '오후' : H < 21 ? '저녁' : '밤'} ${H % 12 || 12}시${M ? ` ${M}분` : ''}`; };
    const put = h => { const utc = h - 9, sub = 15 * (12 - utc); earth.mesh.rotation.y = -sub * RAD; home({ h }); const t = clock(h); // 해가 비추는 쪽을 +x 에 맞춰요
      h > 7 && h < 17 ? x.say(`${t}, 낮이에요`, '우리나라가 해를 보고 있어요. 지구 반대쪽 브라질은 깜깜한 밤이라 쿨쿨 자고 있어요.') : h >= 5 && h <= 7 ? x.say(`${t}, 해가 떠요`, '지구가 돌면서 우리나라가 햇빛 쪽으로 들어가고 있어요. 브라질은 저녁이에요.') : h >= 17 && h <= 19 ? x.say(`${t}, 해가 져요`, '우리나라가 그늘 쪽으로 돌아가고 있어요. 브라질은 아침이에요.') : x.say(`${t}, 밤이에요`, '우리나라가 해를 등지고 있어요. 도시 불빛이 반짝이지요? 브라질은 환한 낮이에요!'); };
    const now = () => { const d = new Date(Date.now() + 9 * 36e5); return d.getUTCHours() + d.getUTCMinutes() / 60; }, ctl = x.slide({ min: 0, max: 24, value: now(), label: '시각 바꾸기', secs: 20, on: put, extra: ['지금', now] });
    x.note('해가 움직이는 게 아니라 지구가 하루에 한 바퀴씩 돌아요. 여기서는 낮과 밤의 길이가 같은 봄날로 그렸어요.'); x.frameOn(2.9, 2.75, [-.06, 1.05, -.8], [.5, 0, 0]);
    return { tick: d => ctl.tick(d) };
  },

  /* ---------- 계절 ---------- */
  season(x) {
    const T = x.THREE, V3 = T.Vector3, R = 4.3, ER = .85, KR = 37, KL = 127.5, sun = x.star(1), earth = x.planet('earth', ER), space = new T.Group(); earth.axis.rotation.set(-23.4 * RAD, 0, 0); space.add(sun.g, earth.g); x.root.add(space);
    const orbit = x.line(circle(T, R), 0x7f8fc8, .6); space.add(orbit); const pole = x.line([new V3(0, -1.6, 0), new V3(0, 1.6, 0)], 0xffffff, .9), eq = x.line(circle(T, 1.012), 0xffe08a, .55); earth.axis.add(pole, eq);
    const dot = new T.Mesh(new T.SphereGeometry(.05, 16, 12), new T.MeshBasicMaterial({ color: 0xff5f4d })); dot.position.copy(spot(T, KR, KL, 1.02)); earth.mesh.add(dot);
    const names = [['봄', 180, 0], ['여름', 270, .85], ['가을', 0, .85], ['겨울', 90, .85]].map(([n, L, q]) => x.mark(n, new V3(Math.cos(L * RAD) * R, 0, -Math.sin(L * RAD) * R), q ? { r: q } : { dy: -34 }));
    // 햇빛 한 줄: 흘러가는 빛 알갱이. 맞은 빛은 금색, 빗나간 빛은 파란색
    const time = { value: 0 }, beamMat = (a, b, o, add = true) => new T.ShaderMaterial({ transparent: true, depthWrite: !add, blending: add ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: time, a: { value: new V3(...a) }, b: { value: new V3(...b) }, o: { value: o } }, vertexShader: 'varying vec3 n,w;varying float u;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;u=position.y*length(modelMatrix[1].xyz);n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 n,w;varying float u;uniform float t,o;uniform vec3 a,b;void main(){float e=pow(abs(dot(normalize(n),normalize(cameraPosition-w))),1.2),f=pow(.5+.5*sin(u*9.-t*6.),2.);gl_FragColor=vec4(mix(a,b,e*f),o*(.3+.9*e)*(.42+.58*f));}' });
    const GOLD = beamMat([1, .68, .2], [1, .97, .75], 1), LOST = beamMat([.25, .42, .95], [.6, .76, 1], .75), GOLD2 = beamMat([1, .52, 0], [1, .86, .25], 2, false), LOST2 = beamMat([.12, .3, .85], [.42, .62, 1], 2, false), rod = new T.CylinderGeometry(1, 1, 1, 12, 1, true), tip = new T.ConeGeometry(1, 1, 20), UP = new V3(0, 1, 0), D = new V3(); rod.translate(0, .5, 0); tip.translate(0, -.5, 0);
    const ray = (p, w) => { const g = new T.Group(), a = new T.Mesh(rod, GOLD), b = new T.Mesh(tip, GOLD); g.add(a, b); p.add(g); return { g, set(from, to, hit) { D.copy(to).sub(from); const l = D.length(); g.position.copy(from); g.quaternion.setFromUnitVectors(UP, D.normalize()); a.scale.set(w, Math.max(.01, l - w * 7), w); b.scale.set(w * 3.4, w * 9, w * 3.4); b.position.y = l; a.material = b.material = p === yard ? hit ? GOLD2 : LOST2 : hit ? GOLD : LOST; } }; };
    // 1) 우주에서: 해에서 똑바로 오는 햇빛. beam 의 +x 가 해에서 지구 쪽
    const beam = new T.Group(), yard = new T.Group(); space.add(beam); const LINES = Array.from({ length: 13 }, (_, i) => (i - 6) * .235).filter(y => y), rods = LINES.map(y => ray(beam, .018)); const A = new V3(), B = new V3();
    LINES.forEach((y, i) => { const hit = Math.abs(y) < ER - .03; A.set(2.05, y, 0); B.set(hit ? R - Math.sqrt(ER * ER - y * y) - .02 : R + 2.6, y, 0); rods[i].set(A, B, hit); });
    // 우리나라로 오는 굵은 빛 기둥과, 땅에 닿은 자리(똑바로면 동그랗고 비스듬하면 길쭉해요)
    const PW = .13, column = new T.Mesh(new T.CylinderGeometry(PW, PW, 1, 32, 1, true).translate(0, .5, 0).rotateZ(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })), pg = new T.CircleGeometry(1, 40), patch = new T.Mesh(pg, new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })), P0 = pg.attributes.position.clone(); patch.frustumCulled = false; beam.add(column, patch);
    { const g = new T.RingGeometry(.25, 1, 40, 6), q = new Float32Array(g.attributes.position.count * 3); patch.geometry.dispose(); patch.geometry = g; g.userData.base = g.attributes.position.array.slice(); void q; }
    const kor = x.mark('우리나라', v => dot.getWorldPosition(v), { dy: -24, big: true }), miss = x.mark('빗나간 햇빛', new V3(), {}), came = x.mark('햇빛', new V3(), {});
    // 2) 마당에서: 같은 햇빛 열 줄이 마당에 몇 줄이나 닿는지
    const eyeCam = { position: new V3(), lookAt() {}, updateProjectionMatrix() {} }; yard.visible = false; x.root.add(yard); let land; const YX = .15, YZ = 2.75, YY = -.09, YW = .86, STEP = .172, lines = [], sunny = x.star(.24); yard.add(sunny.g);
    const wood = new T.MeshStandardMaterial({ color: 0xd9a566, roughness: .8, emissive: 0xffb43a, emissiveIntensity: 0 }), far = x.mark('', new V3(), { big: true }), lost = x.mark('빗나갔어요', new V3(), {});
    const makeYard = () => { land = makeHome(T, { scene: yard, cam: eyeCam }); for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.BoxGeometry(YW * 2 / 9 - .012, .07, .74), wood); m.position.set(YX - YW + (i + .5) * YW * 2 / 9, YY, YZ); m.castShadow = true; yard.add(m); } for (let i = 0; i < 10; i++) lines.push(ray(yard, .02)); };
    const eye = x.look('gl', '우리나라 한낮'), home = makeHome(T, eye), box = document.getElementById('eye'), facts = x.el('dl');
    let mode = 0, spin = 0, last = 1, deep = 1;
    const put = v => { last = v; const day = (v - 1) * 30.44, L = mean(100 + day * .9856), dec = 23.4 * Math.sin((day - 79.5) / 365.25 * 2 * Math.PI), alt = 90 - KR + dec, si = Math.sin(alt * RAD); earth.g.position.set(Math.cos(L * RAD) * R, 0, -Math.sin(L * RAD) * R); earth.u.light.value = earth.g.position.clone().negate().normalize(); beam.rotation.y = L * RAD;
      const q = Math.tan(KR * RAD) * Math.tan(dec * RAD), hours = 24 / Math.PI * Math.acos(clamp(-q, -1, 1)), n = put.n = [];
      if (mode < 2 && mode !== 1) { // 우리나라를 한낮 자리에 세워요
        D.copy(earth.u.light.value).applyQuaternion(earth.axis.quaternion.clone().invert()); if (!mode) earth.mesh.rotation.y = Math.atan2(-D.z, D.x) - KL * RAD;
        const k = (KR - dec) * RAD, y = Math.sin(k) * ER; column.position.set(2.05, y, 0); column.scale.x = R - Math.cos(k) * ER - 2.05; const p = patch.geometry.attributes.position, b = patch.geometry.userData.base; for (let i = 0; i < p.count; i++) { const a = b[i * 3] * PW, c = b[i * 3 + 1] * PW, Y = y + a, rr = ER * ER - Y * Y - c * c; p.setXYZ(i, R - Math.sqrt(Math.max(0, rr)) * 1.012, Y * 1.012, c * 1.012); } p.needsUpdate = true; patch.material.color.setRGB(1, .62 + .36 * si, .12 + .55 * si * si); patch.material.opacity = .35 + .6 * si; column.material.opacity = .16 + .2 * si;
        miss.at.set(R + 1.15, -ER - .78, 0).applyAxisAngle(UP, L * RAD); came.at.set(2.9, -ER - .78, 0).applyAxisAngle(UP, L * RAD); }
      let hits = 0; if (land) { land({ h: 12, alt, v, side: 1 }); const c = Math.cos(alt * RAD), far0 = 2.15; for (let i = 0; i < 10; i++) { const off = (i - 4.75) * STEP, X = YX + off / si, hit = Math.abs(X - YX) < YW; hits += hit; B.set(X, hit ? YY + .045 : YY + .02, YZ); const t = far0 - off * c / si; A.set(B.x - c * t, B.y + si * t, YZ); lines[i].set(A, B, hit); } sunny.g.position.set(YX - c * 2.75, YY + si * 2.75, YZ - .1); wood.emissiveIntensity = .05 + .55 * si * si; far.e.textContent = `10줄 가운데 ${hits}줄!`; far.at.set(YX, YY - .36, YZ); lost.at.set(YX - YW - .75, YY - .2, YZ); lost.on = mode === 1 && hits < 9; }
      home({ h: 12, alt, v }); const m = Math.min(12, Math.floor(v)), slant = si > .93 ? '거의 똑바로' : si > .7 ? '조금 비스듬히' : '많이 비스듬히';
      facts.replaceChildren(...[['한낮 해 높이', `${Math.round(alt)}도`], ['햇빛이 닿는 모양', slant], ['낮의 길이', `${Math.floor(hours)}시간 ${Math.round(hours % 1 * 6) * 10 % 60 || ''}${Math.round(hours % 1 * 6) * 10 % 60 ? '분' : ''}`]].map(([k, w]) => { const d = x.el('div'); d.append(x.el('dt', '', k), x.el('dd', '', w)); return d; }));
      const sea = m >= 3 && m < 6 ? 0 : m >= 6 && m < 9 ? 1 : m >= 9 && m < 12 ? 2 : 3, W = ['봄', '여름', '가을', '겨울'][sea];
      x.say(`${m}월, ${W}이에요`, mode === 1 ? [`햇빛 열 줄 가운데 ${hits}줄이 마당에 닿아요. 해가 점점 높아지면서 땅이 따뜻해져요.`, `햇빛이 위에서 쏟아져서 열 줄 가운데 ${hits}줄이나 마당에 닿아요. 그래서 땅이 뜨끈뜨끈해요!`, `열 줄 가운데 ${hits}줄이 마당에 닿아요. 해가 점점 낮아지면서 빗나가는 햇빛이 늘어나요.`, `햇빛이 비스듬히 들어와서 열 줄 가운데 ${hits}줄만 마당에 닿아요. 나머지는 빗나가서 추워요.`][sea]
        : mode === 0 ? ['북쪽과 남쪽이 햇빛을 똑같이 받아요. 우리나라에는 조금 비스듬히 닿아요.', '우리나라 쪽이 해를 향해 기울어서 햇빛을 거의 똑바로 받아요. 빛이 좁은 곳에 모여서 더워요!', '다시 북쪽과 남쪽이 햇빛을 똑같이 받아요. 햇빛이 점점 비스듬해져요.', '우리나라 쪽이 뒤로 기울어서 햇빛을 비스듬히 받아요. 같은 빛이 넓게 퍼져서 추워요.'][sea]
          : ['햇빛이 북쪽과 남쪽을 똑같이 비춰요. 날씨가 점점 따뜻해지고 꽃이 피어요.', '우리나라 쪽이 해를 향해 기울었어요. 해가 높이 뜨고 낮이 길어서 더워요!', '다시 햇빛이 골고루 비춰요. 해가 점점 낮아지고 나뭇잎이 물들어요.', '우리나라 쪽이 해에서 먼 쪽으로 기울었어요. 해가 낮게 뜨고 낮이 짧아서 추워요.'][sea]); };
    const view = () => { const a = beam.rotation.y, e = new V3(Math.cos(a), 0, -Math.sin(a)), b = new V3(Math.sin(a), 0, Math.cos(a)).multiplyScalar(.86).addScaledVector(e, -.5).setY(.2); x.frameOn(2.05, 1.75, b.toArray(), e.multiplyScalar(R - .35).toArray()); };
    const NOTE = ['금색은 지구에 닿은 햇빛, 파란색은 빗나간 햇빛이에요. 노란 자국이 동그라면 빛이 모인 거고, 길쭉하면 퍼진 거예요.', '똑같은 햇빛 열 줄이에요. 비스듬히 오면 서로 멀리 떨어져서 마당을 비켜 가요.', '하얀 막대가 언제나 같은 쪽으로 기울어 있지요? 계절은 이 기울기 때문에 생겨요. 지구가 해와 가장 가까운 때는 오히려 1월이에요!'];
    const go = i => { mode = i; if (i === 1 && !land) makeYard(); space.visible = i !== 1; yard.visible = i === 1; beam.visible = i === 0; orbit.visible = i === 2; for (const m of names) m.on = i === 2; kor.on = miss.on = came.on = i === 0; far.on = i === 1; lost.on = false; x.eye = i === 1 ? null : eye; box.hidden = i === 1; x.lamp.intensity = i === 1 ? 0 : 3.2; x.fill.intensity = i === 1 ? 0 : .7; sun.mesh.scale.setScalar(i ? 1 : 1.9); sun.glow.material.uniforms.size.value = (i ? 1 : 1.9) * 3.2; note.textContent = NOTE[i]; put(last); x.layout(true); if (i === 0) view(); else if (i === 1) x.frameOn(1.95, 2.05, [.02, .16, 1], [-.35, 1.35, 2.2]); else x.frameOn(5.9, 3.6, [1, .62, 0], [0, 0, 0]); };
    const now = () => { const d = new Date(), a = new Date(d.getFullYear(), 0, 1); return 1 + (d - a) / 864e5 / 30.44; }; x.cap.low.append(facts);
    x.seg(['우주에서', '마당에서', '한 바퀴'], i => go(i)); const JUMP = [['봄', 4.2, '#ff9ec4'], ['여름', 6.72, '#57c26a'], ['가을', 9.75, '#ff9a3d'], ['겨울', 12.7, '#dfeaff']], pics = x.roll(JUMP.map(([n, , c]) => [n, c]), i => { ctl.stop(); ctl.set(JUMP[i][1]); if (!mode) view(); }, -1); pics.box.classList.add('fill');
    const ctl = x.slide({ min: 1, max: 12.99, value: now(), label: '달 바꾸기', secs: 30, on: v => { const a = beam.rotation.y; put(v); const m = Math.floor(v); pics.set(m >= 3 && m < 6 ? 0 : m >= 6 && m < 9 ? 1 : m >= 9 && m < 12 ? 2 : 3); if (!mode && deep) { const d = beam.rotation.y - a; if (d) { x.cam.position.applyAxisAngle(UP, d); x.turn.target.applyAxisAngle(UP, d); x.cam.lookAt(x.turn.target); } } }, extra: ['오늘', now] }); // 카메라가 지구를 따라 같이 돌아요
    const note = x.note(''); go(0);
    return { tick(d) { ctl.tick(d); time.value += x.calm ? 0 : d; if (mode === 2) { spin += d * .5; earth.mesh.rotation.y = spin; } if (mode === 1) eyeCam.position.copy(x.cam.position); }, end() { x.eye = null; } };
  },

  /* ---------- 빛·로켓 여행 ---------- */
  travel(x) {
    const T = x.THREE, M = makeCraft(T, x.renderer), LEN = 74, KEYS = Object.keys(RIDES), AU = 149597870.7; let ride = 'light', to = 'mars', run = null, dest, earth, craft, passing = [], marks0;
    x.turn.enabled = false; const L = new T.Vector3(.55, .35, .75).normalize(); x.lamp.position.copy(L).multiplyScalar(5); x.lamp.intensity = 1.9; x.fill.intensity = .5;
    const real = id => id === 'moon' ? 384400 : x.au(x.by[id], x.day()).distanceTo(x.au(x.by.earth, x.day())) * AU;
    const secs = (id, k) => real(id) / RIDES[k][1];
    const long = s => { if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)}초`; if (s < 3600) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}분${r ? ` ${r}초` : ''}`; } if (s < 86400) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${h}시간${m ? ` ${m}분` : ''}`; } const d = s / 86400; if (d < 60) return `${d < 10 ? d.toFixed(1) : Math.round(d)}일`; if (d < 365.25) return `${Math.round(d / 30.44)}달`; const y = d / 365.25; return y < 10 ? `${y.toFixed(1)}년` : y < 1e4 ? `${Math.round(y).toLocaleString('ko')}년` : `${Math.round(y / 1e4).toLocaleString('ko')}만 년`; };
    // 지나가는 별빛
    const N = 260, pos = new Float32Array(N * 6), seed = Array.from({ length: N }, () => { const a = Math.random() * 6.283, r = 1.8 + Math.random() * 11; return [Math.cos(a) * r, Math.sin(a) * r, Math.random() * 60]; }), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); const streak = new T.LineSegments(sg, new T.LineBasicMaterial({ color: 0xb9d0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); streak.frustumCulled = false; x.root.add(streak);
    function light() { const g = new T.Group(), m = (o, c, w, l, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, l), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c) }, o: { value: o } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float o;void main(){float x=abs(u.x-.5)*2.;float h=u.y>.86?(1.-u.y)/.14:pow(u.y/.86,2.2);gl_FragColor=vec4(c,o*h*pow(1.-x,2.5));}' })); p.rotation.x = -Math.PI / 2; p.position.z = z; return p; }; for (const a of [0, Math.PI / 2]) { const h = new T.Group(); h.add(m(.9, 0xffd36a, 1.1, 4.4, 1.7), m(1, 0xffffff, .4, 3, 1.1)); h.rotation.z = a; g.add(h); } const b = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=position.xy/1.1;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;void main(){float r=length(u);if(r>1.)discard;float a=exp(-r*r*90.)*1.4+exp(-r*5.)*.55;gl_FragColor=vec4(mix(vec3(1.,.72,.3),vec3(1.,.98,.9),exp(-r*9.)),a*(1.-r));}' })); b.frustumCulled = false; g.add(b); return g; }
    const drop = o => { if (!o) return; const g = o.g || o; x.root.remove(g); if (!g.userData.nasa) g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); if (o.g) o.gone = true; };
    const sizeOf = id => ({ moon: 1.5, sun: 3.4, mercury: 1.4, jupiter: 3.2, saturn: 2.1, uranus: 2.1, neptune: 2.1, pluto: 1.3 })[id] || 1.7;
    function setup() {
      run = null; [dest, craft, ...passing].forEach(drop); passing = []; if (!earth) { earth = x.planet('earth', 1.5, { sun: L, tilt: 10 }); earth.mesh.rotation.y = -1.2; x.root.add(earth.g); earth.g.position.set(-1.1, -1, 1.3); }
      dest = x.planet(to, sizeOf(to), { sun: L, tilt: to === 'saturn' ? 20 : 5 }); dest.g.position.set(0, 0, -LEN); if (to === 'saturn') dest.axis.rotation.x = .3; if (x.by[to].face != null) dest.mesh.rotation.y = -Math.PI / 2 - (x.by[to].face - .5) * 2 * Math.PI; x.root.add(dest.g);
      const order = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'], n = to === 'pluto' ? 5 : order.indexOf(to), mid = to === 'sun' ? ['venus', 'mercury'] : to === 'mercury' ? ['venus'] : n > 0 ? order.slice(0, n) : []; // 가는 길에 스쳐 지나가는 행성들
      mid.forEach((id, i) => { const p = x.planet(id, sizeOf(id) * .8, { sun: L, tilt: 15 }), s = i % 2 ? 1 : -1; p.g.position.set(s * (3.4 + sizeOf(id) * .5), .6 * s, -LEN * (i + 1) / (mid.length + 1)); x.root.add(p.g); passing.push(p); });
      craft = new T.Group(); x.root.add(craft); const box = craft; if (ride === 'light') craft.add(light()); else M.get(ride, g => { if (box !== craft) return; const s = g.userData.size; box.userData.nasa = g.userData.nasa; box.add(g); if (ride === 'plane') g.scale.setScalar(.54); else { const f = M.plume(.115, 2.7); f.position.z = s ? s.y / 2 - .02 : .85; if (!s) g.scale.setScalar(.62); if (g.userData.flame) g.userData.flame.visible = false; box.add(f); box.userData.flame = f; } }); place(0); go.hidden = false; go.textContent = '출발!'; table.hidden = true;
      const n1 = x.by[to].name; x.say(`${n1}까지 얼마나 걸릴까?`, ride === 'light' ? '빛은 세상에서 가장 빨라요. 1초에 지구를 일곱 바퀴 반이나 돌아요!' : ride === 'rocket' ? '사람을 달에 데려다준 새턴 5호예요. 보이저 1호만큼 빠르다고 상상해 봐요!' : '여행 갈 때 타는 비행기예요. 우주까지 날아간다고 상상해 봐요!'); x.layout();
    }
    function place(k) { const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, end = -(LEN - sizeOf(to) * (to === 'saturn' ? 2.4 : 1) - 3.4), z = mixn(-1.2, end, e); craft.position.set(0, 0, z); const [a, b, c, u, v] = ride === 'rocket' ? [1.15, 1.42, 6.4, .12, .2] : ride === 'plane' ? [1.05, 1.55, 6.2, .03, .42] : [1, 1.15, 6.2, -.02, .12]; x.cam.position.set(a, b, z + c); x.cam.lookAt(u, v, z - 2); }
    const ride0 = x.seg(KEYS.map(k => RIDES[k][0]), i => { ride = KEYS[i]; setup(); }), places = x.roll(PLACES.map(i => [x.by[i].name, i]), i => { to = PLACES[i]; setup(); }, PLACES.indexOf(to));
    const table = x.el('dl'), go = x.go('출발!', () => { const s = secs(to, ride); run = { t: 0, s, time: ride === 'light' && to === 'moon' ? s : 6.5 }; go.hidden = true; table.hidden = true; x.layout(); }); go.before(table);
    x.note('오늘 지구와의 진짜 거리로 계산했어요. 똑바로 날아갔을 때예요. 가는 길의 행성들은 보기 좋게 세워 두었어요.'); setup();
    return { chase: true, end() { x.turn.enabled = false; }, tick(d) {
      if (dest.star) dest.mesh.rotation.y += d * .02; else dest.mesh.rotation.y += d * .03; let v = 0; if (craft.userData.flame) { craft.userData.flame.visible = !!run; craft.userData.flame.userData.t.value += d; craft.userData.flame.scale.z = .85 + Math.random() * .25; } if (ride !== 'light') craft.rotation.z = Math.sin(performance.now() / 700) * .06;
      if (run) { run.t += d; const k = Math.min(1, run.t / run.time); place(k); v = Math.sin(k * Math.PI);
        if (k < 1) x.say(`${long(run.s * k)}째 가는 중`, run.time === run.s ? '진짜 빠르기 그대로예요! 빛은 달까지 이만큼밖에 안 걸려요.' : `${josa(RIDES[ride][0], '이', '가')} ${x.by[to].name}까지 날아가고 있어요. 시간을 아주 빨리 돌리는 중이에요!`);
        else { const y = run.s / 86400 / 365.25, old = y >= 1 && y < 90 ? ` 여섯 살에 떠나면 ${6 + Math.floor(y)}살에 도착해요.` : y >= 90 ? ' 사람이 사는 동안에는 도착할 수 없어요!' : ''; x.say(`${x.by[to].name} 도착!`, `${josa(RIDES[ride][0], '은', '는')} ${long(run.s)} 걸렸어요.${old}`); table.replaceChildren(...KEYS.map(q => { const o = x.el('div'); o.append(x.el('dt', '', RIDES[q][0]), x.el('dd', '', long(secs(to, q)))); return o; })); table.hidden = false; go.hidden = false; go.textContent = '다시 출발!'; run = null; x.layout(); } }
      streak.material.opacity = v * .8; const z = craft.position.z; seed.forEach((s, i) => { const q = z + 8 - ((s[2] - z * .0 + run?.t * 14 || s[2]) % 60 + 60) % 60 * 1, l = .1 + v * 3; pos.set([s[0], s[1], q, s[0], s[1], q - l], i * 6); }); sg.attributes.position.needsUpdate = true; } };
  },

  /* ---------- 탐사선 ---------- */
  probe(x) {
    const T = x.THREE, M = makeCraft(T, x.renderer), L = new T.Vector3(.5, .45, .8).normalize(); let cur, back; x.lamp.position.copy(L).multiplyScalar(6); x.lamp.intensity = 3.4; x.fill.intensity = 1.2;
    const facts = x.el('dl'), wipe = o => { if (!o) return; const g = o.g || o; x.root.remove(g); if (!g.userData.nasa) g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); };
    // 그림자까지 있어야 진짜처럼 보여요
    const { renderer } = x, S = x.lamp.shadow, shade = g => g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; x.lamp.castShadow = true; S.mapSize.set(2048, 2048); S.bias = -.0004; S.normalBias = .012; S.radius = 2;
    let ground;
    // [보는 크기, 보는 쪽, 뒤에 둘 천체, 가운데, 기울기, 놓을 자리]
    const SET = { voyager: [2.6, [-.55, .5, 1], null, null, .12, [0, 0, 0]], iss: [3.1, [.3, .75, 1], ['earth', 9, [3, -12.5, -5]], null, 0], danuri: [2.35, [.5, .3, 1], ['moon', 5, [4.5, -5.2, -7]], null, 0], rover: [1.9, [.75, .42, 1], ['mars', 40, [0, -40, 0]], [0, .95, 0], 0], webb: [2.35, [.1, .45, 1], ['earth', .35, [-3, 2.2, -14]], null, .1], parker: [2.1, [-.9, .3, .75], ['sun', 5, [4, 2, -20]], null, 0] };
    let turnNo = 0; const show = i => { const [id, name, year, where, text, wow] = PROBES[i], [r, dir, bg, at, tilt, put] = SET[id], me = ++turnNo; wipe(cur); wipe(back); back = cur = null; if (id === 'rover' && !ground) x.root.add(ground = M.mars()); if (ground) ground.visible = id === 'rover'; x.lamp.intensity = id === 'parker' ? 3.2 : 2.5; x.fill.intensity = id === 'parker' ? 2.4 : .55;
      if (bg) { back = x.planet(bg[0], bg[1], { sun: L, tilt: 12 }); back.g.position.set(...bg[2]); back.mesh.rotation.y = 2.4; if (id === 'rover') { back.u.bump.value = 0; back.axis.rotation.x = 1.25; back.g.position.y = -40.32; } x.root.add(back.g); }
      const c = S.camera; c.left = c.bottom = -r * 1.5; c.right = c.top = r * 1.5; c.near = .5; c.far = 14; c.updateProjectionMatrix();
      M.get(id, g => { if (me !== turnNo) return; const h = new T.Group(); h.add(g); if (put) g.position.set(...put); if (id === 'rover' && g.userData.size) g.position.y = g.userData.size.y / 2; h.rotation.z = tilt; h.userData = { nasa: g.userData.nasa, spin: id !== 'rover' }; shade(h); cur = h; x.root.add(h); });
      x.say(name, text); facts.replaceChildren(...[['떠난 해', year], ['어디에', where], ['놀라운 점', wow]].map(([k, v]) => { const d = x.el('div'); d.append(x.el('dt', '', k), x.el('dd', '', v)); return d; })); x.layout(true); x.frameOn(r, r * .82, dir, at); PROBES.slice(i + 1, i + 2).forEach(p => M.preload(p[0])); };
    const list = x.roll(PROBES.map(p => [p[1]]), show); x.cap.low.append(facts); x.note('손가락으로 돌려 봐요. 다누리 말고는 NASA가 공개한 3D 모형이에요.');
    return { ready: () => show(0), end() { renderer.shadowMap.enabled = false; x.lamp.castShadow = false; S.map?.dispose(); S.map = null; }, tick(d) { if (cur?.userData.spin) cur.rotation.y += d * .22; if (back && !back.star) back.mesh.rotation.y += d * .01; } };
  },

  /* ---------- 행성 속 ---------- */
  inside(x, arg) {
    const T = x.THREE, ids = Object.keys(INSIDE), L = new T.Vector3(.35, .45, .85).normalize(); let parts = [], cur = 0, focus = 0, layers;
    const CUT = { vertexShader: 'varying vec3 p,n;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p,n;uniform vec3 c;uniform float hot,on,side,time,a,b,lit;
      float h(vec3 q){q=fract(q*.3183+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float r=length(p),k=N(p*7.+vec3(0.,time*.12*hot,0.))*.6+N(p*19.-vec3(time*.2*hot))*.4;float e=clamp((r-a)/max(b-a,.001),0.,1.);
      vec3 q=c*(.78+.42*k)*mix(1.12,.86,e);q+=c*hot*.35*k;q*=side;q*=mix(1.,.45+.75*max(dot(normalize(n),normalize(vec3(.35,.5,.8))),0.),lit);
      float gr=dot(q,vec3(.3,.55,.15)); q=mix(vec3(gr)*.42+q*.1,q*1.15,on); // 안 고른 층은 회색으로 가라앉혀요
      float d=lit>.5?min(p.z-abs(p.x),1.)*.707:min(r-a,b-r); if(lit<.5&&a<.001)d=b-r; float w=max(fwidth(d)*3.2,.02); // 고른 층의 테두리
      q=mix(q,vec3(1.,.93,.45),on*(1.-smoothstep(w*.75,w,d))*(.8+.2*sin(time*5.)));gl_FragColor=vec4(q,1.);\n#include <colorspace_fragment>\n}` };
    const mat = (c, hot, side, a, b) => new T.ShaderMaterial({ ...CUT, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { c: { value: new T.Color(c) }, hot: { value: hot }, on: { value: 1 }, side: { value: side }, time: { value: 0 }, a: { value: a }, b: { value: b }, lit: { value: 0 } } });
    let holder, chips; const dots = x.el('div');
    // 이름표와 이어 주는 줄
    const over = (o, n) => { o.material.depthTest = false; o.material.transparent = true; o.renderOrder = n; x.root.add(o); return o; }, P0 = new T.Vector3(), P1 = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3();
    const wire = over(new T.Mesh(new T.CylinderGeometry(.013, .013, 1, 8), new T.MeshBasicMaterial({ color: 0xffee73 })), 8), dot = over(new T.Mesh(new T.SphereGeometry(.055, 20, 14), new T.MeshBasicMaterial({ color: 0xffee73 })), 9), tag = x.mark('', P1, { big: true }); tag.e.classList.add('pin');
    const aimAt = () => { const a = focus ? layers[focus - 1][1] : 0, b = layers[focus][1], m = (a + b), q = .75; focus ? P0.set(Math.cos(q) * .7071, Math.sin(q), Math.cos(q) * .7071).multiplyScalar(m) : P0.set(.12, .35, .93).normalize().multiplyScalar(b * 2); };
    const follow = () => { x.cam.matrixWorld.extractBasis(X, Y, Z); P1.copy(X).multiplyScalar(1.3).addScaledVector(Y, 2.12).addScaledVector(Z, 1.2); dot.position.copy(P0); wire.position.copy(P0).add(P1).multiplyScalar(.5); X.copy(P1).sub(P0); wire.scale.y = X.length(); wire.quaternion.setFromUnitVectors(Y.set(0, 1, 0), X.normalize()); const seen = x.cam.position.z > .3; dot.visible = wire.visible = seen; };
    // 그림에서 층을 콕 누르기
    const ray = new T.Raycaster(), at = new T.Vector2(); let press = null;
    const down = e => press = e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null, up = e => { if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 10 || performance.now() - press[2] > 500) return; const [w, h] = x.sizeNow(); ray.setFromCamera(at.set(e.clientX / w * 2 - 1, 1 - e.clientY / h * 2), x.cam); const hit = ray.intersectObjects(skins, false)[0]; if (hit) choose(hit.object.userData.layer); };
    x.canvas.addEventListener('pointerdown', down); x.canvas.addEventListener('pointerup', up); let skins = [];
    function build() { const id = ids[cur]; layers = INSIDE[id]; if (holder) { x.root.remove(holder); holder.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); } holder = new T.Group(); x.root.add(holder); parts = layers.map(() => []); skins = []; const skin = (o, i) => { o.userData.layer = i; skins.push(o); };
      const S0 = 3 * Math.PI / 4, geo = new T.SphereGeometry(1, 128, 80, S0, 3 * Math.PI / 2);
      if (id === 'sun') { const s = x.star(2); s.mesh.geometry.dispose(); s.mesh.geometry = geo; s.glow.material.uniforms.o.value = .5; s.glow.position.z = -.5; s.glow.renderOrder = -1; holder.add(s.g); skin(s.mesh, layers.length - 1); } else { const p = x.planet(id, 2, { sun: L, geo }); if (x.by[id].face != null) p.axis.rotation.y = 0; holder.add(p.g); skin(p.mesh, layers.length - 1); }
      layers.forEach(([, r, c, hot], i) => { const a = i ? layers[i - 1][1] : 0; if (!i) { const m = mat(c, hot, 1, 0, r), b = new T.Mesh(new T.SphereGeometry(r * 2, 64, 48), m); m.uniforms.a.value = -9; m.uniforms.b.value = 99; m.uniforms.lit.value = 1; parts[0].push(m); holder.add(b); skin(b, 0); return; }
        for (const [ph, sd] of [[S0, .84], [S0 + 3 * Math.PI / 2, .98]]) { const m = mat(c, hot, sd, a * 2, r * 2), f = new T.Mesh(new T.RingGeometry(a * 2, r === 1 ? 2.003 : r * 2, 80, 1, -Math.PI / 2, Math.PI), m); f.rotation.y = Math.PI + ph; parts[i].push(m); holder.add(f); skin(f, i); } });
      dots.replaceChildren(); chips = x.roll(layers.map(l => [l[0], l[2]]), i => { focus = i; tell(); }, 0, dots); focus = 0; tell(); x.layout(); }
    const choose = i => { if (i === focus) return; x.hush(); focus = i; chips.set(i); tell(); };
    const tell = () => { const l = layers[focus]; tag.e.textContent = l[0]; tag.e.style.borderColor = l[2]; aimAt(); x.say(`${x.by[ids[cur]].name}: ${l[0]}`, l[4]); };
    cur = Math.max(0, ids.indexOf(arg)); x.roll(ids.map(i => [x.by[i].name, i]), i => { cur = i; build(); }, cur); x.cap.low.append(dots); x.note('그림의 층을 콕 눌러도 돼요. 얇은 껍질은 잘 보이게 두껍게 그렸고, 색도 알아보기 쉽게 골랐어요.'); build(); x.frameOn(2.35, 2.35, [-.12, .3, 1]); let t = 0;
    return { end() { x.canvas.removeEventListener('pointerdown', down); x.canvas.removeEventListener('pointerup', up); }, tick(d) { t += d; follow(); parts.forEach((p, i) => p.forEach(m => { m.uniforms.time.value = t; m.uniforms.on.value += ((i === focus) - m.uniforms.on.value) * Math.min(1, d * 7); })); } };
  },

  /* ---------- 별 크기 비교 ---------- */
  stars(x) {
    const T = x.THREE, S = x.S, AUR = 215.03, GAP = .12;
    const dress = makeLooks(T, S), dotOf = id => LOOK[id]?.dot || '#ffc93c';
    const list = STARS.map(([id, name, R, K, far, hue, text]) => { const o = x.star(1), look = dress(o, id); x.root.add(o.g); return { id, name, R, K, far, text, o, look, m: x.mark(name, o.g.position, { r: 1, shy: true }), pal: look.mate && x.mark('짝별', new T.Vector3(), { shy: true }) }; });
    // 태양에게는 지구를 옆에 세워 줘요
    const earth = x.planet('earth', 1, { sun: new T.Vector3(-.4, .4, .8).normalize() }), em = x.mark('지구', earth.g.position, { r: 1 }); x.root.add(earth.g);
    let q = 0; list.forEach((s, i) => { if (i) q += list[i - 1].R + s.R + GAP * s.R; s.line = q; });
    // 태양 자리에 놓을 때 쓰는 행성 길
    const WAY = [['수성', .387, 200, 0xb9b4ae], ['금성', .723, 335, 0xf0cf8a], ['지구', 1, 212, 0x62a8ff], ['화성', 1.524, 274, 0xff7a4a], ['목성', 5.203, 246, 0xe0b48a], ['토성', 9.537, 285, 0xf0dc9c], ['천왕성', 19.19, 215, 0x9fe6ee]].map(([name, au, deg, c]) => { const l = x.line(circle(T, 1), 0xffffff, .8), d = new T.Mesh(new T.SphereGeometry(.055, 18, 12), new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false })); l.material.depthTest = false; l.renderOrder = 5; d.renderOrder = 6; x.root.add(l, d); return { name, R: au * AUR, a: deg * RAD, l, d, m: x.mark(name, d.position, { dy: 17 }) }; });
    let mode = 0, cur = 1, L = 0, C = 0, go = null; const at = { sel: 0, ref: 0 };
    const goal = () => { const s = list[cur]; if (mode === 0) { const pv = list[cur - 1], a = pv ? pv.line - pv.R : s.line - s.R, b = s.line + s.R; return [Math.log((b - a) / 2), (a + b) / 2]; } if (mode === 1) { const rr = s.id === 'sun' ? .00916 : 1, w = s.R * (2 + GAP) + 2 * rr; at.ref = -(s.R * (1 + GAP) + rr); return [Math.log(w / 2 * 1.12), s.R - w / 2 - s.R * .06]; } const w = WAY.find(w => w.R > s.R * 1.12 && w.name >= '' && w.R >= 1.5 * AUR); return [Math.log(w.R * 1.12), 0]; };
    const move = (from, secs) => { const [l, c] = goal(); if (from) [L, C] = from; go = { l0: L, c0: C, l, c, t: 0, s: secs ?? clamp(.7 + Math.abs(l - L) * .42, .7, 3.6) }; if (x.calm) go.s = .01; };
    const times = R => R >= 100 ? Math.round(R / 10) * 10 : R >= 10 ? Math.round(R) : R < 1 ? R.toFixed(2) : +R.toFixed(1), J = (n, a, b) => /8$/.test(n) ? n + a : josa(n, a, b);
    const facts = x.el('dl');
    function tell() { const s = list[cur]; next.textContent = cur < list.length - 1 ? '더 큰 별 보기' : '처음부터 다시';
      facts.replaceChildren(...[['태양의 몇 배?', s.id === 'sun' ? '기준' : s.R < 1 ? '7분의 1쯤' : `${times(s.R).toLocaleString('ko')}배쯤`], ['겉면 온도', `약 ${(Math.round((s.K - 273) / 100) * 100).toLocaleString('ko')}℃`], ['빛으로 가면', s.far]].map(([k, v]) => { const d = x.el('div'); d.append(x.el('dt', '', k), x.el('dd', '', v)); return d; }));
      if (mode === 0) x.say(s.name, s.text);
      else if (mode === 1) x.say(s.id === 'sun' ? '태양과 지구' : `${s.name} 옆에 태양`, s.id === 'sun' ? '왼쪽의 작은 점이 지구예요. 태양은 지구보다 109배나 커요!' : s.R < 1 ? '이번에는 태양이 더 커요! 별 중에는 태양보다 작은 별이 아주 많아요.' : s.R < 3 ? `${J(s.name, '은', '는')} 태양보다 조금 더 커요. 태양과 비슷한 친구 별이에요.` : s.R < 100 ? `태양이 콩알만 해졌어요! ${J(s.name, '은', '는')} 태양을 ${times(s.R)}개나 나란히 세워야 해요.` : `태양이 점이 되었어요! ${J(s.name, '은', '는')} 태양을 ${times(s.R).toLocaleString('ko')}개나 나란히 세워야 할 만큼 커요.`);
      else { const eat = WAY.filter(w => w.R < s.R).map(w => w.name), lum = s.R ** 2 * (s.K / 5772) ** 4; x.say(s.id === 'sun' ? '태양 자리' : `태양 자리에 ${J(s.name, '이', '가')} 있다면?`, s.id === 'sun' ? '여기가 진짜 태양 자리예요. 지구는 덥지도 춥지도 않은 딱 좋은 곳에 있어요.' : eat.length ? `${eat.join(', ')}${josa(eat.at(-1), '이', '가').slice(-1)} 별 속에 쏙 들어가 버려요! 하지만 아주 멀리 있으니까 걱정하지 않아도 돼요.` : lum < .3 ? '별이 작고 어두워서 지구가 꽁꽁 얼어붙을 거예요.' : lum < 2 ? '태양과 닮은 별이지만 조금 더 밝아서 지구가 훨씬 더워질 거예요.' : '행성을 삼키지는 않지만, 너무 밝고 뜨거워서 지구에서 살 수 없을 거예요.'); }
      x.layout(); }
    const pick = (i, tap) => { const old = cur; cur = i; if (tap) chips.set(i); tell(); if (mode === 1) { const s = list[cur], rr = s.id === 'sun' ? .00916 : 1; goal(); move(s.R < 1 ? null : [Math.log(rr * 1.6), at.ref]); } else move(); };
    x.seg(['줄 세우기', '태양 옆에', '태양 자리에'], i => { mode = i; x.frameOn(2.12, i === 2 ? 1.62 : 2.12, i === 2 ? [0, .62, 1] : [0, .05, 1]); tell(); if (i === 1) pick(cur); else { const g = goal(); L = g[0] - .5; C = g[1]; move(); } });
    const chips = x.roll(list.map(s => [s.name, dotOf(s.id)]), i => pick(i), cur); x.cap.low.append(facts); const next = x.go('더 큰 별 보기', () => { x.hush(); pick(cur < list.length - 1 ? cur + 1 : 0, true); });
    x.note('크기는 진짜 비율이에요. 아주 먼 별의 크기는 어림값이에요. 겉모습은 별마다 알려진 특징을 살려 그렸어요.'); x.frameOn(2.12, 2.12, [0, .05, 1]); tell(); move(null, .01);
    // 별을 콕 누르면 그 별로 가요
    const ray = new T.Raycaster(), v2 = new T.Vector2(); let press; const down = e => press = [e.clientX, e.clientY], up = e => { if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 10 || mode) return; const [w, h] = x.sizeNow(); ray.setFromCamera(v2.set(e.clientX / w * 2 - 1, 1 - e.clientY / h * 2), x.cam); const hit = ray.intersectObjects(list.filter(s => s.o.g.visible).map(s => s.o.mesh), false)[0], i = hit ? list.findIndex(s => s.o.mesh === hit.object) : -1; if (i >= 0 && i !== cur) { x.hush(); pick(i, true); } };
    x.canvas.addEventListener('pointerdown', down); x.canvas.addEventListener('pointerup', up);
    // 숨 쉬는 별, 둘레의 가스, 짝별
    let time = 0; const dressUp = (t, sel, d, k, dot) => { const l = t.look, r = t.o.r = t.m.r, on = t.o.g.visible && sel; if (l.beat && !x.calm) { const b = r * (1 + l.beat * Math.sin(time * 1.5)); t.o.mesh.scale.setScalar(b); t.o.glow.material.uniforms.size.value = b * 3.2; } if (l.air) { l.air.visible = on; const u = l.air.material.uniforms; u.size.value = r * l.k; u.time.value = x.calm ? 0 : time; }
      if (l.mate) { const show = l.mate.visible = l.mateGlow.visible = on && mode !== 2, q = Math.max(l.mateR * k, dot * .8); t.pal.on = show; if (show) { const w = r * 1.02 + q * 1.25 + .1, a = 1.05; l.mate.position.set(Math.cos(a) * w, Math.sin(a) * w, 0); l.mate.scale.setScalar(q); l.mateGlow.position.copy(l.mate.position); l.mateGlow.material.uniforms.size.value = q * 3.2; l.mate.material.uniforms.time.value = l.mateGlow.material.uniforms.time.value = time; t.pal.at.copy(l.mate.position).add(t.o.g.position); t.pal.r = q; } } };
    return { end() { x.canvas.removeEventListener('pointerdown', down); x.canvas.removeEventListener('pointerup', up); }, tick(d) { time += d;
      if (go) { go.t += d; const k = smooth(0, go.s, go.t); L = mixn(go.l0, go.l, k); const a = Math.exp(go.l0), b = Math.exp(go.l); C = Math.abs(go.l - go.l0) < .02 ? mixn(go.c0, go.c, k) : mixn(go.c0, go.c, (Math.exp(L) - a) / (b - a)); if (go.t >= go.s) go = null; }
      const k = 2 / Math.exp(L), dot = 2.6 / (x.sizeNow()[1] / 2 / Math.tan(x.cam.fov * RAD / 2) / x.cam.position.length()), put = (o, m, X, R, on, glow, min) => { const r = Math.max(R * k, min || 0), w = (X - C) * k; o.g.visible = on && r > .002 && r < 420 && Math.abs(w) - r < 9; m.on = o.g.visible && Math.abs(w) < 3.4; if (!o.g.visible) return; o.g.position.x = w; m.r = r; if (o.star) { o.mesh.scale.setScalar(r); o.glow.material.uniforms.size.value = r * 3.2; o.glow.material.uniforms.o.value = glow; o.glow.visible = glow > .01; } else { o.g.scale.setScalar(r); o.r = r; } };
      const s = list[cur]; list.forEach((t, i) => { const sel = i === cur, ref = mode === 1 && t.id === 'sun' && !sel; put(t.o, t.m, mode === 0 ? t.line : ref ? at.ref : 0, t.R, mode === 0 || sel || ref, sel ? .55 : ref ? .5 : i < cur ? .3 : 0, ref ? dot : 0); if (mode === 0 && !sel && t.R * k < .16) t.m.on = false; t.m.e.style.fontSize = sel ? '18px' : ''; t.m.first = sel ? 2 : i === cur + 1 || i === cur - 1 ? 1 : 0; t.o.mesh.rotation.y += d * .04; const u = t.o.mesh.material.uniforms.dim; if (u) u.value = mode === 0 && !sel ? .8 : 1; dressUp(t, sel, d, k, dot); if (ref) t.m.e.textContent = t.R * k < .06 ? '태양은 이 점!' : '태양'; else if (t.id === 'sun') t.m.e.textContent = '태양'; if (mode === 2) t.m.on = false; });
      put(earth, em, at.ref, .00916, mode === 1 && s.id === 'sun', 0, dot);
      for (const w of WAY) { const r = w.R * k, on = mode === 2 && r > .16 && r < 2.6; w.l.visible = w.d.visible = w.m.on = on; if (on) { w.l.scale.setScalar(r); w.d.position.set(Math.cos(w.a) * r, 0, -Math.sin(w.a) * r); const inn = w.R < s.R; w.l.material.color.set(inn ? 0xfff0c0 : 0x8fa6ff); w.m.e.style.color = inn ? '#ffe9a8' : ''; } } } };
  },

  /* ---------- 몸무게 재기 ---------- */
  weight(x, arg) {
    const T = x.THREE, M = makeCraft(T, x.renderer), ids = Object.keys(GRAV), L = new T.Vector3(.45, .7, .75).normalize(); let cur = Math.max(0, ids.indexOf(arg)), ground, t = 0, high = 0, air = 0; x.lamp.position.copy(L).multiplyScalar(6); x.lamp.intensity = 2.6; x.fill.intensity = .6;
    const { renderer } = x, S = x.lamp.shadow; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; x.lamp.castShadow = true; S.mapSize.set(2048, 2048); S.bias = -.0004; S.normalBias = .01; S.radius = 2; { const c = S.camera; c.left = c.bottom = -2.6; c.right = c.top = 2.6; c.near = .5; c.far = 14; c.updateProjectionMatrix(); } let floor; const lands = new Map(); // 한 번 만든 땅은 다시 써요
    const man = new T.Group(); let u = {}; man.rotation.y = .32; x.root.add(man); M.get('astronaut', g => { man.add(g); u = g.userData; g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); }); const bar = x.line([new T.Vector3(-.75, 0, 0), new T.Vector3(.75, 0, 0)], 0xffe08a, .9); x.root.add(bar); const pole = x.line([new T.Vector3(.75, 0, 0), new T.Vector3(.75, 1, 0)], 0xffe08a, .5); x.root.add(pole); const tag = x.mark('', new T.Vector3(), { big: true });
    const step = x.el('div', 'step'), less = x.el('button', 'round', '−'), more = x.el('button', 'round', '+'), show = x.el('b'); less.setAttribute('aria-label', '1kg 줄이기'); more.setAttribute('aria-label', '1kg 늘리기'); step.append(less, show, more); x.cap.top.append(step);
    const set = () => { const id = ids[cur], g = GRAV[id], w = weight.kg * g, h = .35 / g; show.replaceChildren(x.el('small', '', '지구에서 내 몸무게'), `${weight.kg}kg`); x.say(`${x.by[id].name}에서는 ${w < 10 ? w.toFixed(1) : Math.round(w).toLocaleString('ko')}kg`, GRAV_TEXT[id]); tag.e.textContent = h < .1 ? `${Math.max(1, Math.round(h * 100))}cm 폴짝` : h < 1 ? `${Math.round(h * 100)}cm 폴짝` : `${h.toFixed(1)}m 폴짝!`; };
    const change = d => { weight.kg = clamp(weight.kg + d, 5, 150); set(); }; for (const [b, d] of [[less, -1], [more, 1]]) { let a, q; const stop = () => { clearTimeout(a); clearInterval(q); }; b.addEventListener('pointerdown', () => { change(d); stop(); a = setTimeout(() => q = setInterval(() => b.isConnected ? change(d) : stop(), 70), 400); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop); b.addEventListener('click', e => { if (!e.detail) change(d); }); }
    const shade = () => { const m = new T.Mesh(new T.CircleGeometry(2.4, 48), new T.ShadowMaterial({ opacity: .45 })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.receiveShadow = true; return m; };
    const world = () => { const id = ids[cur], g = GRAV[id]; if (ground) { x.root.remove(ground.g); ground.g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); } ground = x.planet(id, 14, { sun: L, tilt: 35 }); ground.g.position.y = -14; ground.mesh.rotation.y = 1.2; if (id === 'saturn') ground.axis.children[1].visible = false; if (ground.star) ground.glow.visible = false; else ground.u.bump.value *= .4; x.root.add(ground.g); if (floor) floor.visible = false; floor = lands.get(id); if (floor) { floor.visible = true; if (M.LAND[id]) ground.g.position.y = -14.62; } else if (M.LAND[id]) { x.root.add(floor = M.land(id, { R: 9, bend: 26, clear: .55 })); ground.g.position.y = -14.62; } else x.root.add(floor = shade()); lands.set(id, floor); high = .35 / g; air = 2 * Math.sqrt(2 * high / (9.81 * g)); t = -.5; bar.position.y = high; pole.scale.y = Math.max(.001, high); tag.at.set(.75, high, 0); tag.dy = -20;
      const top = Math.max(1.75, high + 1.45); set(); x.layout(true); x.frameOn(Math.max(1.35, top * .42), top / 2 + .12, [.28, .1, 1], [0, top / 2 - .12, 0]); };
    x.roll(ids.map(i => [x.by[i].name, i]), i => { cur = i; world(); }, cur); x.note('무게는 그 별이 나를 당기는 힘이에요. 어디에 가도 내 몸은 그대로예요. 지구에서 35cm 뛰는 힘으로 뛰었을 때의 높이예요.');
    return { ready: world, tick(d) { t += d; if (t > air + .7) t = 0; const k = clamp(t / air), up = t > 0 && t < air, y = up ? 4 * high * k * (1 - k) : 0, sq = up ? 0 : t <= 0 ? smooth(-.35, -.05, t) : t < air + .25 ? 1 - smooth(air, air + .25, t) : smooth(air + .4, air + .7, t); man.position.y = y; const s = up ? Math.sin(k * Math.PI) : 0; if (u.pose) { u.pose(s, sq * .55); man.position.y = y - sq * .085; } else { man.scale.set(1 + sq * .07, 1 - sq * .13, 1 + sq * .07); if (u.al) { u.al.rotation.z = -.25 - s * 2; u.ar.rotation.z = .25 + s * 2; u.ll.rotation.z = -.06 - s * .3; u.lr.rotation.z = .06 + s * .3; } } }, end() { renderer.shadowMap.enabled = false; x.lamp.castShadow = false; S.map?.dispose(); S.map = null; } };
  },
};
ACTS.weight.kg = 20; const weight = ACTS.weight;

/* ---------- 동그란 창에 그리는 풍경 ---------- */

// 우주 놀이의 3D 장면들. 각 함수는 장면을 만들고 { tick(dt), end() } 를 돌려줘요. 햇빛은 따로 말이 없으면 +x 에서 와요.
import { INSIDE, GRAV, GRAV_TEXT, PROBES, RIDES, PLACES, STARS } from './play-data.js';
import { makeModels } from './models.js';

const RAD = Math.PI / 180, mixn = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mean = d => ((d % 360) + 360) % 360;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const spot = (T, lat, lon, r = 1) => new T.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD)).multiplyScalar(r); // 지도 위의 자리
const circle = (T, R, n = 128) => Array.from({ length: n + 1 }, (_, i) => new T.Vector3(Math.cos(i / n * 2 * Math.PI) * R, 0, -Math.sin(i / n * 2 * Math.PI) * R));
// 햇빛 화살표
function rays(x, T, from, to, ys) { for (const [y, z] of ys) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .75 }), s = new T.Mesh(new T.CylinderGeometry(.018, .018, from - to, 6), m), h = new T.Mesh(new T.ConeGeometry(.08, .22, 12), m); s.rotation.z = h.rotation.z = Math.PI / 2; h.position.x = -(from - to) / 2; g.add(s, h); g.position.set((from + to) / 2, y, z); x.root.add(g); } }

/* ---------- 달의 나이: 해와 달 사이 각도(도) ---------- */
export function moonAngle(d) { // d: 2000-01-01 12시부터 지난 날
  const D = 297.8502 + 12.19074912 * d, M = (357.5291 + .98560028 * d) * RAD, N = (134.9634 + 13.06499295 * d) * RAD, r = D * RAD;
  return mean(D + 6.289 * Math.sin(N) - 2.1 * Math.sin(M) + 1.274 * Math.sin(2 * r - N) + .658 * Math.sin(2 * r));
}

export const ACTS = {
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
    const T = x.THREE, R = 3, sun = x.star(1.6), earth = x.planet('earth', .95), moon = x.planet('moon', .42); sun.g.position.set(8.2, 0, 0); x.root.add(sun.g, earth.g, moon.g, x.line(circle(T, R), 0x7f8fc8, .6)); earth.mesh.rotation.y = -2.2;
    rays(x, T, 5.2, 4.1, [[0, -1.5], [0, 0], [0, 1.5]]); x.mark('햇빛', new T.Vector3(4.6, 0, -.75), {}); x.mark('지구', new T.Vector3(), { r: .95 }); x.mark('달', moon.g.position, { r: .42 });
    const sight = x.line([new T.Vector3(), new T.Vector3(1, 0, 0)], 0xffe08a, .7); x.root.add(sight);
    const eye = x.look('gl', '지구에서 보면'), m2 = x.planet('moon', 1, { sun: new T.Vector3(0, 0, 1) }); m2.axis.rotation.y = -Math.PI / 2; eye.scene.add(m2.g); eye.cam.fov = 20; eye.cam.position.set(0, 0, 6.6); eye.cam.lookAt(0, 0, 0); eye.cam.updateProjectionMatrix();
    const NAMES = [[8, '달이 안 보여요 (삭)', '달이 해와 같은 쪽에 있어요. 햇빛이 달 뒤쪽만 비춰서 우리에게는 안 보여요.'], [80, '초승달', '오른쪽이 살짝 밝아졌어요. 해가 진 다음 서쪽 하늘에서 볼 수 있어요.'], [100, '상현달', '오른쪽 반이 밝은 반달이에요. 밝은 쪽에는 언제나 해가 있어요.'], [171, '점점 커지는 달', '밝은 쪽이 매일 조금씩 넓어져요. 곧 보름달이 돼요!'], [189, '보름달', '해와 반대쪽에 있어서 앞쪽이 모두 밝아요. 동그란 달을 밤새 볼 수 있어요!'], [260, '점점 작아지는 달', '이제 오른쪽부터 어두워져요. 밤늦게 떠올라요.'], [280, '하현달', '왼쪽 반이 밝은 반달이에요. 한밤중에 떠서 아침까지 보여요.'], [352, '그믐달', '왼쪽만 가늘게 남았어요. 해 뜨기 전 새벽에 볼 수 있어요.'], [361, '달이 안 보여요 (삭)', '달이 해와 같은 쪽에 있어요. 햇빛이 달 뒤쪽만 비춰서 우리에게는 안 보여요.']];
    const put = v => { const e = v / 29.53 * 360, a = e * RAD; moon.g.position.set(Math.cos(a) * R, 0, -Math.sin(a) * R); moon.axis.rotation.y = a + Math.PI; m2.u.light.value.set(Math.sin(a), 0, -Math.cos(a)); sight.scale.setScalar(R - .42); sight.rotation.y = a; const n = NAMES.find(n => e <= n[0]); x.say(n[1], n[2]); };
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
    const c = x.look('2d', '우리 집에서 보면'), clock = h => { const m = Math.floor(h * 60) % 1440, H = Math.floor(m / 60), M = Math.floor(m % 60 / 10) * 10; return `${H < 6 ? '새벽' : H < 9 ? '아침' : H < 12 ? '오전' : H < 13 ? '낮' : H < 18 ? '오후' : H < 21 ? '저녁' : '밤'} ${H % 12 || 12}시${M ? ` ${M}분` : ''}`; };
    const put = h => { const utc = h - 9, sub = 15 * (12 - utc); earth.mesh.rotation.y = -sub * RAD; view(c, { h }); const t = clock(h); // 해가 비추는 쪽을 +x 에 맞춰요
      h > 7 && h < 17 ? x.say(`${t}, 낮이에요`, '우리나라가 해를 보고 있어요. 지구 반대쪽 브라질은 깜깜한 밤이라 쿨쿨 자고 있어요.') : h >= 5 && h <= 7 ? x.say(`${t}, 해가 떠요`, '지구가 돌면서 우리나라가 햇빛 쪽으로 들어가고 있어요. 브라질은 저녁이에요.') : h >= 17 && h <= 19 ? x.say(`${t}, 해가 져요`, '우리나라가 그늘 쪽으로 돌아가고 있어요. 브라질은 아침이에요.') : x.say(`${t}, 밤이에요`, '우리나라가 해를 등지고 있어요. 도시 불빛이 반짝이지요? 브라질은 환한 낮이에요!'); };
    const now = () => { const d = new Date(Date.now() + 9 * 36e5); return d.getUTCHours() + d.getUTCMinutes() / 60; }, ctl = x.slide({ min: 0, max: 24, value: now(), label: '시각 바꾸기', secs: 20, on: put, extra: ['지금', now] });
    x.note('해가 움직이는 게 아니라 지구가 하루에 한 바퀴씩 돌아요. 여기서는 낮과 밤의 길이가 같은 봄날로 그렸어요.'); x.frameOn(2.9, 2.75, [-.06, 1.05, -.8], [.5, 0, 0]);
    return { tick: d => ctl.tick(d) };
  },

  /* ---------- 계절 ---------- */
  season(x) {
    const T = x.THREE, R = 4.3, sun = x.star(1), earth = x.planet('earth', .85); earth.axis.rotation.set(-23.4 * RAD, 0, 0); x.root.add(sun.g, earth.g, x.line(circle(T, R), 0x7f8fc8, .6));
    const pole = x.line([new T.Vector3(0, -1.65, 0), new T.Vector3(0, 1.65, 0)], 0xffffff, .9); earth.axis.add(pole); const eq = x.line(circle(T, 1.012), 0xffe08a, .55); earth.axis.add(eq);
    const dot = new T.Mesh(new T.SphereGeometry(.07, 16, 12), new T.MeshBasicMaterial({ color: 0xff5f4d })); dot.position.copy(spot(T, 37, 127.5, 1.03)); earth.mesh.add(dot);
    for (const [n, L, q] of [['봄', 180, 0], ['여름', 270, .85], ['가을', 0, .85], ['겨울', 90, .85]]) x.mark(n, new T.Vector3(Math.cos(L * RAD) * R, 0, -Math.sin(L * RAD) * R), q ? { r: q } : { dy: -34 });
    const c = x.look('2d', '우리나라 한낮'); let spin = 0, last = 1;
    const put = v => { last = v; const day = (v - 1) * 30.44, L = mean(100 + day * .9856), dec = 23.4 * Math.sin((day - 79.5) / 365.25 * 2 * Math.PI), alt = 53 + dec; earth.g.position.set(Math.cos(L * RAD) * R, 0, -Math.sin(L * RAD) * R); earth.u.light.value = earth.g.position.clone().negate().normalize();
      view(c, { h: 12, alt, v }); const m = Math.min(12, Math.floor(v));
      m >= 3 && m < 6 ? x.say(`${m}월, 봄이에요`, '햇빛이 북쪽과 남쪽을 똑같이 비춰요. 날씨가 점점 따뜻해지고 꽃이 피어요.') : m >= 6 && m < 9 ? x.say(`${m}월, 여름이에요`, '우리나라 쪽이 해를 향해 기울었어요. 해가 높이 뜨고 낮이 길어서 더워요!') : m >= 9 && m < 12 ? x.say(`${m}월, 가을이에요`, '다시 햇빛이 골고루 비춰요. 해가 점점 낮아지고 나뭇잎이 물들어요.') : x.say(`${m}월, 겨울이에요`, '우리나라 쪽이 해에서 먼 쪽으로 기울었어요. 해가 낮게 뜨고 낮이 짧아서 추워요.'); };
    const now = () => { const d = new Date(), a = new Date(d.getFullYear(), 0, 1); return 1 + (d - a) / 864e5 / 30.44; }, ctl = x.slide({ min: 1, max: 12.99, value: now(), label: '달 바꾸기', secs: 26, on: put, extra: ['오늘', now] });
    x.note('하얀 막대가 언제나 같은 쪽으로 기울어 있지요? 계절은 이 기울기 때문에 생겨요. 지구가 해와 가장 가까운 때는 오히려 1월이에요!'); x.frameOn(5.9, 3.6, [1, .62, 0], [0, 0, 0]);
    return { tick(d) { ctl.tick(d); spin += d * .5; earth.mesh.rotation.y = spin; } };
  },

  /* ---------- 빛·로켓 여행 ---------- */
  travel(x) {
    const T = x.THREE, M = makeModels(T), LEN = 74, KEYS = Object.keys(RIDES), AU = 149597870.7; let ride = 'light', to = 'mars', run = null, dest, earth, craft, passing = [], marks0;
    x.turn.enabled = false; const L = new T.Vector3(.55, .35, .75).normalize(); x.lamp.position.copy(L).multiplyScalar(5); x.fill.intensity = 1.1;
    const real = id => id === 'moon' ? 384400 : x.au(x.by[id], x.day()).distanceTo(x.au(x.by.earth, x.day())) * AU;
    const secs = (id, k) => real(id) / RIDES[k][1];
    const long = s => { if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)}초`; if (s < 3600) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}분${r ? ` ${r}초` : ''}`; } if (s < 86400) { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return `${h}시간${m ? ` ${m}분` : ''}`; } const d = s / 86400; if (d < 60) return `${d < 10 ? d.toFixed(1) : Math.round(d)}일`; if (d < 365.25) return `${Math.round(d / 30.44)}달`; const y = d / 365.25; return y < 10 ? `${y.toFixed(1)}년` : y < 1e4 ? `${Math.round(y).toLocaleString('ko')}년` : `${Math.round(y / 1e4).toLocaleString('ko')}만 년`; };
    // 지나가는 별빛
    const N = 260, pos = new Float32Array(N * 6), seed = Array.from({ length: N }, () => { const a = Math.random() * 6.283, r = 1.8 + Math.random() * 11; return [Math.cos(a) * r, Math.sin(a) * r, Math.random() * 60]; }), sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); const streak = new T.LineSegments(sg, new T.LineBasicMaterial({ color: 0xb9d0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); streak.frustumCulled = false; x.root.add(streak);
    function light() { const g = new T.Group(), m = (o, c, w, l, z) => { const p = new T.Mesh(new T.PlaneGeometry(w, l), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(c) }, o: { value: o } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float o;void main(){float x=abs(u.x-.5)*2.;float h=u.y>.86?(1.-u.y)/.14:pow(u.y/.86,2.2);gl_FragColor=vec4(c,o*h*pow(1.-x,2.5));}' })); p.rotation.x = -Math.PI / 2; p.position.z = z; return p; }; for (const a of [0, Math.PI / 2]) { const h = new T.Group(); h.add(m(.9, 0xffd36a, 1.1, 4.4, 1.7), m(1, 0xffffff, .4, 3, 1.1)); h.rotation.z = a; g.add(h); } const b = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=position.xy/1.1;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 u;void main(){float r=length(u);if(r>1.)discard;float a=exp(-r*r*90.)*1.4+exp(-r*5.)*.55;gl_FragColor=vec4(mix(vec3(1.,.72,.3),vec3(1.,.98,.9),exp(-r*9.)),a*(1.-r));}' })); b.frustumCulled = false; g.add(b); return g; }
    const drop = o => { if (!o) return; const g = o.g || o; x.root.remove(g); g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); if (o.g) o.gone = true; };
    const sizeOf = id => ({ moon: 1.5, sun: 3.4, mercury: 1.4, jupiter: 3.2, saturn: 2.1, uranus: 2.1, neptune: 2.1, pluto: 1.3 })[id] || 1.7;
    function setup() {
      run = null; [dest, craft, ...passing].forEach(drop); passing = []; if (!earth) { earth = x.planet('earth', 1.5, { sun: L, tilt: 10 }); earth.mesh.rotation.y = -1.2; x.root.add(earth.g); earth.g.position.set(-1.1, -1, 1.3); }
      dest = x.planet(to, sizeOf(to), { sun: L, tilt: to === 'saturn' ? 20 : 5 }); dest.g.position.set(0, 0, -LEN); if (to === 'saturn') dest.axis.rotation.x = .3; if (x.by[to].face != null) dest.mesh.rotation.y = -Math.PI / 2 - (x.by[to].face - .5) * 2 * Math.PI; x.root.add(dest.g);
      const order = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune'], n = to === 'pluto' ? 5 : order.indexOf(to), mid = to === 'sun' ? ['venus', 'mercury'] : to === 'mercury' ? ['venus'] : n > 0 ? order.slice(0, n) : []; // 가는 길에 스쳐 지나가는 행성들
      mid.forEach((id, i) => { const p = x.planet(id, sizeOf(id) * .8, { sun: L, tilt: 15 }), s = i % 2 ? 1 : -1; p.g.position.set(s * (3.4 + sizeOf(id) * .5), .6 * s, -LEN * (i + 1) / (mid.length + 1)); x.root.add(p.g); passing.push(p); });
      craft = ride === 'light' ? light() : M[ride](); if (ride !== 'light') craft.scale.setScalar(ride === 'rocket' ? .62 : .7); x.root.add(craft); place(0); go.hidden = false; go.textContent = '출발!'; table.hidden = true;
      const n1 = x.by[to].name; x.say(`${n1}까지 얼마나 걸릴까?`, ride === 'light' ? '빛은 세상에서 가장 빨라요. 1초에 지구를 일곱 바퀴 반이나 돌아요!' : ride === 'rocket' ? '보이저 1호만큼 빠른 로켓이에요. 총알보다 훨씬 빨라요!' : '여행 갈 때 타는 비행기예요. 우주까지 날아간다고 상상해 봐요!'); x.layout();
    }
    function place(k) { const e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, end = -(LEN - sizeOf(to) * (to === 'saturn' ? 2.4 : 1) - 3.4), z = mixn(-1.2, end, e); craft.position.set(0, 0, z); x.cam.position.set(1, 1.15, z + 6.2); x.cam.lookAt(-.02, .12, z - 2); }
    const ride0 = x.seg(KEYS.map(k => RIDES[k][0]), i => { ride = KEYS[i]; setup(); }), places = x.roll(PLACES.map(i => [x.by[i].name, i]), i => { to = PLACES[i]; setup(); }, PLACES.indexOf(to));
    const table = x.el('dl'), go = x.go('출발!', () => { const s = secs(to, ride); run = { t: 0, s, time: ride === 'light' && to === 'moon' ? s : 6.5 }; go.hidden = true; table.hidden = true; x.layout(); }); go.before(table);
    x.note('오늘 지구와의 진짜 거리로 계산했어요. 똑바로 날아갔을 때예요. 가는 길의 행성들은 보기 좋게 세워 두었어요.'); setup();
    return { chase: true, end() { x.turn.enabled = false; }, tick(d) {
      if (dest.star) dest.mesh.rotation.y += d * .02; else dest.mesh.rotation.y += d * .03; let v = 0; if (craft.userData.flame) { craft.userData.flame.visible = !!run; craft.userData.flame.scale.set(1, .8 + Math.random() * .5, 1); } if (ride !== 'light') craft.rotation.z = Math.sin(performance.now() / 700) * .06;
      if (run) { run.t += d; const k = Math.min(1, run.t / run.time); place(k); v = Math.sin(k * Math.PI);
        if (k < 1) x.say(`${long(run.s * k)}째 가는 중`, run.time === run.s ? '진짜 빠르기 그대로예요! 빛은 달까지 이만큼밖에 안 걸려요.' : `${josa(RIDES[ride][0], '이', '가')} ${x.by[to].name}까지 날아가고 있어요. 시간을 아주 빨리 돌리는 중이에요!`);
        else { const y = run.s / 86400 / 365.25, old = y >= 1 && y < 90 ? ` 여섯 살에 떠나면 ${6 + Math.floor(y)}살에 도착해요.` : y >= 90 ? ' 사람이 사는 동안에는 도착할 수 없어요!' : ''; x.say(`${x.by[to].name} 도착!`, `${josa(RIDES[ride][0], '은', '는')} ${long(run.s)} 걸렸어요.${old}`); table.replaceChildren(...KEYS.map(q => { const o = x.el('div'); o.append(x.el('dt', '', RIDES[q][0]), x.el('dd', '', long(secs(to, q)))); return o; })); table.hidden = false; go.hidden = false; go.textContent = '다시 출발!'; run = null; x.layout(); } }
      streak.material.opacity = v * .8; const z = craft.position.z; seed.forEach((s, i) => { const q = z + 8 - ((s[2] - z * .0 + run?.t * 14 || s[2]) % 60 + 60) % 60 * 1, l = .1 + v * 3; pos.set([s[0], s[1], q, s[0], s[1], q - l], i * 6); }); sg.attributes.position.needsUpdate = true; } };
  },

  /* ---------- 탐사선 ---------- */
  probe(x) {
    const T = x.THREE, M = makeModels(T), L = new T.Vector3(.5, .45, .8).normalize(); let cur, back; x.lamp.position.copy(L).multiplyScalar(6); x.lamp.intensity = 3.4; x.fill.intensity = 1.2;
    const facts = x.el('dl'), wipe = o => { if (!o) return; const g = o.g || o; x.root.remove(g); g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); };
    const SET = { voyager: [2.7, [.4, .5, 1], null, null, .2], iss: [3.1, [.3, .75, 1], ['earth', 9, [3, -12.5, -5]], null, 0], danuri: [2.3, [.35, .35, 1], ['moon', 5, [4.5, -5.2, -7]], null, 0], rover: [1.9, [.75, .42, 1], ['mars', 40, [0, -40, 0]], [0, 1, 0], 0], webb: [2.2, [.55, .5, 1], ['earth', .35, [-3, 2.2, -14]], [0, .9, 0], .3], parker: [2.1, [-.9, .3, .75], ['sun', 5, [4, 2, -20]], null, 0] };
    const show = i => { const [id, name, year, where, text, wow] = PROBES[i], [r, dir, bg, at, tilt] = SET[id]; wipe(cur); wipe(back); back = null; cur = M[id](); cur.rotation.z = tilt; x.root.add(cur);
      if (bg) { back = x.planet(bg[0], bg[1], { sun: L, tilt: 12 }); back.g.position.set(...bg[2]); back.mesh.rotation.y = 2.4; if (id === 'rover') back.u.bump.value = 0; x.root.add(back.g); }
      cur.userData.spin = id !== 'rover'; x.say(name, text); facts.replaceChildren(...[['떠난 해', year], ['어디에', where], ['놀라운 점', wow]].map(([k, v]) => { const d = x.el('div'); d.append(x.el('dt', '', k), x.el('dd', '', v)); return d; })); x.layout(true); x.frameOn(r, r * .82, dir, at); };
    const list = x.roll(PROBES.map(p => [p[1]]), show); x.cap.low.append(facts); x.note('손가락으로 돌려 봐요. 모형은 알아보기 쉽게 간단히 만들었어요.');
    return { ready: () => show(0), tick(d) { if (cur?.userData.spin) cur.rotation.y += d * .22; if (back && !back.star) back.mesh.rotation.y += d * .01; } };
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

  /* ---------- 별 크기 대보기 ---------- */
  stars(x) {
    const T = x.THREE, S = x.S, V = c => new T.Vector3(...c), AUR = 215.03, GAP = .12;
    const HUE = { red: [[.3, .02, .005], [.9, .17, .025], [1, .58, .2], '#ff5a2a'], orange: [[.55, .12, .01], [1, .4, .07], [1, .78, .36], '#ff9a3d'], yellow: [[.85, .55, .16], [1, .84, .46], [1, .97, .8], '#ffe08a'], white: [[.5, .64, .95], [.8, .88, 1], [1, 1, 1], '#e4edff'], blue: [[.2, .4, 1], [.48, .7, 1], [.9, .96, 1], '#7fb2ff'], sun: [0, 0, 0, '#ffc93c'] };
    const GLOW = S.corona.fragmentShader.replace('uniform float time,k,o;', 'uniform float time,k,o; uniform vec3 g1,g2;').replace('mix(vec3(1.,.32,.06),vec3(1.,.72,.36),', 'mix(g1,g2,');
    const list = STARS.map(([id, name, R, K, far, hue, text]) => { const o = x.star(1), h = HUE[hue]; if (hue !== 'sun') { o.mesh.geometry.dispose(); o.mesh.geometry = new T.SphereGeometry(1, 96, 64); o.mesh.material.dispose(); const big = R > 500; o.mesh.material = new T.ShaderMaterial({ ...S.giant, uniforms: { time: { value: 0 }, dim: { value: 1 }, c0: { value: V(h[0]) }, c1: { value: V(h[1]) }, c2: { value: V(h[2]) }, cell: { value: big ? 2.6 : R > 20 ? 4.5 : 8 }, lump: { value: big ? .1 : 0 } } }); const u = o.glow.material.uniforms; o.glow.material.dispose(); o.glow.material = new T.ShaderMaterial({ ...S.corona, fragmentShader: GLOW, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...u, g1: { value: V(h[1]) }, g2: { value: V(h[2]) } } }); }
      x.root.add(o.g); return { id, name, R, K, far, text, hue, o, m: x.mark(name, o.g.position, { r: 1 }) }; });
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
    const chips = x.roll(list.map(s => [s.name, HUE[s.hue][3]]), i => pick(i), cur); x.cap.low.append(facts); const next = x.go('더 큰 별 보기', () => { x.hush(); pick(cur < list.length - 1 ? cur + 1 : 0, true); });
    x.note('크기는 진짜 비율이에요. 아주 먼 별의 크기는 어림값이에요.'); x.frameOn(2.12, 2.12, [0, .05, 1]); tell(); move(null, .01);
    // 별을 콕 누르면 그 별로 가요
    const ray = new T.Raycaster(), v2 = new T.Vector2(); let press; const down = e => press = [e.clientX, e.clientY], up = e => { if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 10 || mode) return; const [w, h] = x.sizeNow(); ray.setFromCamera(v2.set(e.clientX / w * 2 - 1, 1 - e.clientY / h * 2), x.cam); const hit = ray.intersectObjects(list.filter(s => s.o.g.visible).map(s => s.o.mesh), false)[0], i = hit ? list.findIndex(s => s.o.mesh === hit.object) : -1; if (i >= 0 && i !== cur) { x.hush(); pick(i, true); } };
    x.canvas.addEventListener('pointerdown', down); x.canvas.addEventListener('pointerup', up);
    return { end() { x.canvas.removeEventListener('pointerdown', down); x.canvas.removeEventListener('pointerup', up); }, tick(d) {
      if (go) { go.t += d; const k = smooth(0, go.s, go.t); L = mixn(go.l0, go.l, k); const a = Math.exp(go.l0), b = Math.exp(go.l); C = Math.abs(go.l - go.l0) < .02 ? mixn(go.c0, go.c, k) : mixn(go.c0, go.c, (Math.exp(L) - a) / (b - a)); if (go.t >= go.s) go = null; }
      const k = 2 / Math.exp(L), dot = 2.6 / (x.sizeNow()[1] / 2 / Math.tan(x.cam.fov * RAD / 2) / x.cam.position.length()), put = (o, m, X, R, on, glow, min) => { const r = Math.max(R * k, min || 0), w = (X - C) * k; o.g.visible = on && r > .002 && r < 420 && Math.abs(w) - r < 9; m.on = o.g.visible && Math.abs(w) < 3.4; if (!o.g.visible) return; o.g.position.x = w; m.r = r; if (o.star) { o.mesh.scale.setScalar(r); o.glow.material.uniforms.size.value = r * 3.2; o.glow.material.uniforms.o.value = glow; o.glow.visible = glow > .01; } else { o.g.scale.setScalar(r); o.r = r; } };
      const s = list[cur]; list.forEach((t, i) => { const sel = i === cur, ref = mode === 1 && t.id === 'sun' && !sel; put(t.o, t.m, mode === 0 ? t.line : ref ? at.ref : 0, t.R, mode === 0 || sel || ref, sel ? .55 : ref ? .5 : i < cur ? .3 : 0, ref ? dot : 0); if (mode === 0 && !sel && t.R * k < .16) t.m.on = false; t.m.e.style.fontSize = sel ? '18px' : ''; t.o.mesh.rotation.y += d * .04; const u = t.o.mesh.material.uniforms.dim; if (u) u.value = mode === 0 && !sel ? .8 : 1; if (ref) t.m.e.textContent = t.R * k < .06 ? '태양은 이 점!' : '태양'; else if (t.id === 'sun') t.m.e.textContent = '태양'; if (mode === 2) t.m.on = false; });
      put(earth, em, at.ref, .00916, mode === 1 && s.id === 'sun', 0, dot);
      for (const w of WAY) { const r = w.R * k, on = mode === 2 && r > .16 && r < 2.6; w.l.visible = w.d.visible = w.m.on = on; if (on) { w.l.scale.setScalar(r); w.d.position.set(Math.cos(w.a) * r, 0, -Math.sin(w.a) * r); const inn = w.R < s.R; w.l.material.color.set(inn ? 0xfff0c0 : 0x8fa6ff); w.m.e.style.color = inn ? '#ffe9a8' : ''; } } } };
  },

  /* ---------- 몸무게 재기 ---------- */
  weight(x, arg) {
    const T = x.THREE, M = makeModels(T), ids = Object.keys(GRAV), L = new T.Vector3(.45, .7, .75).normalize(); let cur = Math.max(0, ids.indexOf(arg)), ground, t = 0, high = 0, air = 0; x.lamp.position.copy(L).multiplyScalar(6);
    const man = M.astronaut(), u = man.userData; x.root.add(man); const bar = x.line([new T.Vector3(-.75, 0, 0), new T.Vector3(.75, 0, 0)], 0xffe08a, .9); x.root.add(bar); const pole = x.line([new T.Vector3(.75, 0, 0), new T.Vector3(.75, 1, 0)], 0xffe08a, .5); x.root.add(pole); const tag = x.mark('', new T.Vector3(), { big: true });
    const step = x.el('div', 'step'), less = x.el('button', 'round', '−'), more = x.el('button', 'round', '+'), show = x.el('b'); less.setAttribute('aria-label', '1kg 줄이기'); more.setAttribute('aria-label', '1kg 늘리기'); step.append(less, show, more); x.cap.top.append(step);
    const set = () => { const id = ids[cur], g = GRAV[id], w = weight.kg * g, h = .35 / g; show.replaceChildren(x.el('small', '', '지구에서 내 몸무게'), `${weight.kg}kg`); x.say(`${x.by[id].name}에서는 ${w < 10 ? w.toFixed(1) : Math.round(w).toLocaleString('ko')}kg`, GRAV_TEXT[id]); tag.e.textContent = h < .1 ? `${Math.max(1, Math.round(h * 100))}cm 폴짝` : h < 1 ? `${Math.round(h * 100)}cm 폴짝` : `${h.toFixed(1)}m 폴짝!`; };
    const change = d => { weight.kg = clamp(weight.kg + d, 5, 150); set(); }; for (const [b, d] of [[less, -1], [more, 1]]) { let a, q; const stop = () => { clearTimeout(a); clearInterval(q); }; b.addEventListener('pointerdown', () => { change(d); stop(); a = setTimeout(() => q = setInterval(() => b.isConnected ? change(d) : stop(), 70), 400); }); for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop); b.addEventListener('click', e => { if (!e.detail) change(d); }); }
    const world = () => { const id = ids[cur], g = GRAV[id]; if (ground) { x.root.remove(ground.g); ground.g.traverse(q => { q.geometry?.dispose(); q.material?.dispose?.(); }); } ground = x.planet(id, 14, { sun: L, tilt: 35 }); ground.g.position.y = -14; ground.mesh.rotation.y = 1.2; if (id === 'saturn') ground.axis.children[1].visible = false; if (ground.star) ground.glow.visible = false; else ground.u.bump.value *= .4; x.root.add(ground.g); high = .35 / g; air = 2 * Math.sqrt(2 * high / (9.81 * g)); t = -.5; bar.position.y = high; pole.scale.y = Math.max(.001, high); tag.at.set(.75, high, 0); tag.dy = -20;
      const top = Math.max(1.75, high + 1.45); set(); x.layout(true); x.frameOn(Math.max(1.35, top * .42), top / 2 + .12, [.28, .1, 1], [0, top / 2 - .12, 0]); };
    x.roll(ids.map(i => [x.by[i].name, i]), i => { cur = i; world(); }, cur); x.note('무게는 그 별이 나를 당기는 힘이에요. 어디에 가도 내 몸은 그대로예요. 지구에서 35cm 뛰는 힘으로 뛰었을 때의 높이예요.');
    return { ready: world, tick(d) { t += d; if (t > air + .7) t = 0; const k = clamp(t / air), up = t > 0 && t < air, y = up ? 4 * high * k * (1 - k) : 0, sq = up ? 0 : t <= 0 ? smooth(-.35, -.05, t) : t < air + .25 ? 1 - smooth(air, air + .25, t) : smooth(air + .4, air + .7, t); man.position.y = y; man.scale.set(1 + sq * .07, 1 - sq * .13, 1 + sq * .07); const s = up ? Math.sin(k * Math.PI) : 0; u.al.rotation.z = -.25 - s * 2; u.ar.rotation.z = .25 + s * 2; u.ll.rotation.z = -.06 - s * .3; u.lr.rotation.z = .06 + s * .3; } };
  },
};
ACTS.weight.kg = 20; const weight = ACTS.weight;

/* ---------- 동그란 창에 그리는 풍경 ---------- */
function view(c, { h, alt, v }) { // h: 시각, alt: 한낮 해 높이(계절 놀이), v: 몇 월
  const S = 400, sun = Math.sin((h - 6) / 12 * Math.PI), day = smooth(-.12, .22, sun), low = Math.exp(-Math.pow(sun / .22, 2)), mix = (a, b, t) => `rgb(${a.map((q, i) => Math.round(mixn(q, b[i], t))).join()})`;
  const g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, mix([8, 13, 44], [72, 150, 232], day)); g.addColorStop(1, mix(day < .5 ? [28, 36, 86] : [150, 205, 250], [255, 150, 90], low * .8)); if (day >= .5 && low < .1) g.addColorStop(.99, 'rgb(170,215,250)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  if (day < .8) { c.fillStyle = `rgba(255,250,225,${1 - day})`; for (let i = 0; i < 40; i++) { const a = i * 97.3 % 380 + 10, b = i * 53.7 % 230 + 8; c.beginPath(); c.arc(a, b, 1.4 + i % 3, 0, 7); c.fill(); } }
  const X = alt ? 200 : mixn(40, 360, (h - 6) / 12), Y = alt ? 300 - alt * 3.35 : 300 - sun * 215;
  if (sun > -.25) { const r = c.createRadialGradient(X, Y, 10, X, Y, 90); r.addColorStop(0, 'rgba(255,240,170,.95)'); r.addColorStop(.35, 'rgba(255,215,110,.4)'); r.addColorStop(1, 'rgba(255,215,110,0)'); c.fillStyle = r; c.fillRect(0, 0, S, S); c.fillStyle = low > .4 ? '#ffb45c' : '#fff3b8'; c.beginPath(); c.arc(X, Y, 27, 0, 7); c.fill(); }
  const m = v ? Math.min(12, Math.floor(v)) : 5, sea = m >= 3 && m < 6 ? 0 : m >= 6 && m < 9 ? 1 : m >= 9 && m < 12 ? 2 : 3, lit = .32 + .68 * day, shade = (a) => mix([a[0] * .22, a[1] * .24, a[2] * .42], a, lit);
  c.fillStyle = shade([[118, 190, 96], [72, 160, 74], [196, 156, 78], [232, 240, 250]][sea]); c.beginPath(); c.ellipse(120, 400, 330, 125, 0, 0, 7); c.fill(); c.fillStyle = shade([[140, 205, 110], [92, 180, 86], [214, 172, 92], [246, 250, 255]][sea]); c.beginPath(); c.ellipse(330, 420, 300, 120, 0, 0, 7); c.fill();
  // 집
  c.fillStyle = shade([250, 236, 214]); c.fillRect(92, 250, 86, 66); c.fillStyle = shade(sea === 3 ? [240, 246, 255] : [226, 96, 78]); c.beginPath(); c.moveTo(78, 254); c.lineTo(135, 204); c.lineTo(192, 254); c.fill(); c.fillStyle = day < .6 ? '#ffd766' : shade([120, 180, 230]); c.fillRect(106, 270, 24, 22); c.fillStyle = shade([150, 96, 66]); c.fillRect(142, 274, 22, 42);
  // 나무
  c.fillStyle = shade([128, 88, 60]); c.fillRect(272, 236, 15, 84); if (sea === 3) { c.strokeStyle = shade([128, 88, 60]); c.lineWidth = 8; c.lineCap = 'round'; for (const [a, b] of [[238, 196], [322, 190], [262, 172], [300, 168]]) { c.beginPath(); c.moveTo(280, 256); c.lineTo(a, b); c.stroke(); } c.fillStyle = '#fff'; for (let i = 0; i < 34; i++) { c.beginPath(); c.arc(i * 71.3 % 400, (i * 47.9 + v * 220) % 400, 3.5, 0, 7); c.fill(); } }
  else { c.fillStyle = shade([[255, 176, 208], [58, 150, 70], [240, 130, 48]][sea]); for (const [a, b, r] of [[248, 212, 36], [312, 212, 36], [280, 184, 44], [280, 222, 38]]) { c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); } }
}

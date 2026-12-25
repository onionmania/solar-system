// 로켓, 비행기, 탐사선, 우주 비행사: 도형을 모아 만든 모형이에요.
export function makeModels(T) {
  const std = (color, metal = .1, rough = .6, more = {}) => new T.MeshStandardMaterial({ color, metalness: metal, roughness: rough, ...more });
  const white = () => std(0xf2f4fb), dark = () => std(0x3a4160, .3), gold = () => std(0xe0a63a, .35, .45, { emissive: 0x3a2400 }), blue = () => std(0x2c4fc4, .3, .4, { emissive: 0x0a1640, side: T.DoubleSide });
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const tube = (a, b, h, m, x = 0, y = 0, z = 0, seg = 24) => { const o = new T.Mesh(new T.CylinderGeometry(a, b, h, seg), m); o.position.set(x, y, z); return o; };
  const ball = (r, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(new T.SphereGeometry(r, 32, 24), m); o.position.set(x, y, z); return o; };
  const lay = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
  const rod = (a, b, r, m) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), o = new T.Mesh(new T.CylinderGeometry(r, r, p.distanceTo(q), 8), m); o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize()); return o; };
  const dish = (r, m) => new T.Mesh(new T.SphereGeometry(r * 1.6, 40, 12, 0, Math.PI * 2, 0, .675), m); // 접시 안테나(볼록한 쪽이 위)
  const G = (...c) => { const g = new T.Group(); if (c.length) g.add(...c); return g; };
  // 태양 전지판: 칸이 보이는 판
  const wing = (w, h, nx, ny, x, y, z) => { const g = new T.Group(), m = blue(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) g.add(box(w / nx * .94, .02, h / ny * .94, m, (i + .5) / nx * w - w / 2, 0, (j + .5) / ny * h - h / 2)); g.position.set(x, y, z); return g; };

  return {
    rocket() { // 코가 -z 를 향해요
      const red = std(0xff5f4d), pts = [[0, 1.5], [.12, 1.35], [.27, 1.05], [.36, .65], [.38, .2], [.36, -.35], [.28, -.75], [.22, -.85]].map(p => new T.Vector2(...p)).reverse();
      const body = new T.Mesh(new T.LatheGeometry(pts, 40), white()), nose = new T.Mesh(new T.LatheGeometry([[0, 1.53], [.13, 1.36], [.285, 1.04]].map(p => new T.Vector2(...p)).reverse(), 40), red);
      const g = G(body, nose, tube(.18, .27, .16, dark(), 0, -.92)), win = lay(new T.Mesh(new T.TorusGeometry(.15, .035, 12, 32), dark()), 0, 0, 0); win.position.set(0, .55, .345); g.add(win, ball(.14, std(0x67b7ff, .2, .2, { emissive: 0x12386e }), 0, .55, .28));
      const fin = new T.Shape([[0, 0], [.45, -.45], [.45, -.85], [0, -.5]].map(p => new T.Vector2(...p)));
      for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.ExtrudeGeometry(fin, { depth: .05, bevelEnabled: false }), red), h = new T.Group(); f.position.set(.3, -.25, -.025); h.add(f); h.rotation.y = i * Math.PI / 2 + Math.PI / 4; g.add(h); }
      const fire = (r, h, c, o) => { const m = new T.Mesh(new T.ConeGeometry(r, h, 24, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI; m.position.y = -1 - h / 2; return m; };
      const flame = G(fire(.22, 1.3, 0xff6a1a, .8), fire(.13, .8, 0xffe28a, .9)); g.add(flame); g.rotation.x = -Math.PI / 2; const o = G(g); o.userData.flame = flame; return o;
    },
    plane() {
      const body = lay(new T.Mesh(new T.CapsuleGeometry(.2, 1.7, 10, 24), white()), Math.PI / 2, 0, 0), m = std(0x4b7bff), sh = pts => new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: .04, bevelEnabled: false });
      const w = lay(new T.Mesh(sh([[0, .35], [1.35, -.25], [1.35, -.5], [0, -.25], [-1.35, -.5], [-1.35, -.25]]), m), -Math.PI / 2, 0, 0), t = lay(new T.Mesh(sh([[0, .15], [.5, -.12], [.5, -.25], [0, -.12], [-.5, -.25], [-.5, -.12]]), m), -Math.PI / 2, 0, 0); t.position.z = .95;
      const v = lay(new T.Mesh(sh([[-.05, 0], [.35, 0], [.42, .5], [.25, .5]]), std(0xff5f4d)), 0, -Math.PI / 2, 0); v.position.set(.02, .15, .75); const e = s => lay(tube(.09, .08, .34, dark(), s * .55, -.12, -.02), Math.PI / 2, 0, 0);
      return G(body, w, t, v, e(1), e(-1), ball(.13, std(0x26346e, .2, .2), 0, .1, -.93));
    },
    voyager() {
      const d = dish(.95, std(0xf2f4fb, .05, .7, { side: T.DoubleSide })); d.rotation.x = Math.PI; d.position.y = 1.95; const g = G(d, tube(.5, .5, .3, dark(), 0, .18, 0, 10), tube(.05, .05, .6, white(), 0, .72), tube(.16, .1, .14, white(), 0, 1));
      for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(rod([Math.cos(a) * .5, .5, Math.sin(a) * .5], [0, 1.02, 0], .015, white())); }
      const rec = lay(tube(.2, .2, .03, gold(), 0, .18, .5, 40), Math.PI / 2, 0, 0); rec.userData.name = 'record'; g.add(rec, rod([.4, .15, 0], [3.1, .35, 0], .025, white()), rod([-.4, .15, 0], [-1.5, 0, 0], .04, white()));
      for (let i = 0; i < 3; i++) g.add(lay(tube(.12, .12, .3, dark(), -1.6 - i * .33, 0, 0), 0, 0, Math.PI / 2)); g.add(rod([0, .1, -.4], [0, .1, -1.4], .035, white()), box(.35, .3, .3, gold(), 0, .1, -1.5), rod([.2, 0, -.4], [1.2, -1.4, -1.4], .012, white()), rod([-.2, 0, -.4], [-1.2, -1.4, -1.4], .012, white())); return g;
    },
    iss() {
      const g = G(box(4.6, .14, .14, std(0xb9c0d8, .4))), m = white(), z = (r, l, x, y, zz) => lay(tube(r, r, l, m, x, y, zz), Math.PI / 2, 0, 0), x = (r, l, a, y, zz) => lay(tube(r, r, l, m, a, y, zz), 0, 0, Math.PI / 2);
      g.add(z(.2, .8, 0, -.25, .1), z(.2, .7, 0, -.25, .95), z(.17, .8, 0, -.25, -.75), z(.2, .6, 0, -.25, -1.5), x(.19, .7, .55, -.25, .85), x(.19, .9, -.6, -.25, .85), tube(.14, .14, .5, gold(), 0, -.6, -.6));
      for (const s of [-1, 1]) { for (const a of [1.55, 2.15]) for (const b of [-1, 1]) g.add(wing(.42, 1.5, 2, 9, s * a, 0, b * .95)); g.add(box(.5, .5, .02, std(0xe8ebf5), s * .8, -.35, -.25)); } return g;
    },
    danuri() {
      const g = G(box(.95, 1.05, .95, gold()), wing(1.3, .85, 4, 3, 1.25, .1, 0), wing(1.3, .85, 4, 3, -1.25, .1, 0), rod([-.5, .1, 0], [-.62, .1, 0], .05, dark()), rod([.5, .1, 0], [.62, .1, 0], .05, dark())); g.children[1].rotation.x = g.children[2].rotation.x = .9;
      const d = dish(.36, std(0xf2f4fb, .05, .7, { side: T.DoubleSide })); d.rotation.x = -Math.PI / 2; d.position.set(.1, .2, 1.16); const h = G(d); g.add(h, lay(tube(.13, .13, .3, dark(), -.25, -.65, .1), 0, 0, 0), lay(tube(.09, .09, .26, dark(), .15, -.64, .15), 0, 0, 0), tube(.12, .2, .2, dark(), 0, .62), rod([.3, .5, -.3], [.3, 1.35, -.6], .02, white())); return g;
    },
    rover() {
      const g = G(box(1.5, .4, 1.05, white(), 0, .95), box(1.3, .06, .95, dark(), 0, 1.18), lay(tube(.24, .24, .5, dark(), -.98, 1.08, 0, 18), 0, 0, Math.PI / 2 + .5)), w = () => std(0x2b3046, .5, .5);
      for (const s of [-1, 1]) { for (const x of [-.85, 0, .85]) { g.add(lay(tube(.29, .29, .26, w(), x, .29, s * .8, 28), Math.PI / 2, 0, 0), lay(tube(.1, .1, .28, gold(), x, .29, s * .8), Math.PI / 2, 0, 0)); } g.add(rod([.85, .35, s * .66], [.3, .85, s * .62], .045, white()), rod([.3, .85, s * .62], [-.4, .6, s * .66], .045, white()), rod([-.4, .6, s * .66], [0, .35, s * .66], .04, white()), rod([-.4, .6, s * .66], [-.85, .35, s * .66], .04, white())); }
      g.add(rod([.5, 1.15, -.3], [.5, 1.95, -.3], .05, white()), box(.26, .22, .42, white(), .52, 2.03, -.3)); for (const z of [-.42, -.18]) g.add(lay(tube(.055, .055, .06, std(0x101632, .3, .2), .66, 2.03, z), 0, 0, Math.PI / 2)); g.add(lay(tube(.075, .075, .05, std(0x5fb4ff, .2, .2), .66, 2.03, -.3), 0, 0, Math.PI / 2));
      g.add(rod([.75, .95, .25], [1.35, 1.35, .3], .05, white()), rod([1.35, 1.35, .3], [1.75, .75, .35], .045, white()), tube(.13, .13, .24, dark(), 1.76, .65, .35)); return g;
    },
    webb() {
      const g = new T.Group(), hex = (r, h) => new T.CylinderGeometry(r, r, h, 6), mir = std(0xffc23d, .45, .28, { emissive: 0x5a3600 }), R = .25, s = Math.sqrt(3) * R * 1.03, back = G(); let n = 0;
      for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if (Math.abs(q + r) <= 2 && (q || r)) { const m = new T.Mesh(hex(R, .05), mir), x = s * (q + r / 2), y = s * Math.sqrt(3) / 2 * r; m.rotation.x = Math.PI / 2; m.position.set(x, y, .06 * (x * x + y * y)); back.add(m); n++; }
      back.position.y = 1.5; back.add(rod([0, .95, .2], [0, .1, 1.3], .02, dark()), rod([-.8, -.55, .2], [0, .1, 1.3], .02, dark()), rod([.8, -.55, .2], [0, .1, 1.3], .02, dark()), lay(tube(.13, .13, .05, mir, 0, .1, 1.32), Math.PI / 2, 0, 0), box(.35, .35, .5, dark(), 0, 0, -.25)); g.add(back, rod([0, .1, -.1], [0, .8, -.15], .07, dark()));
      const kite = new T.Shape([[-1.35, .75], [0, 1.3], [1.35, .75], [1.35, -.75], [0, -1.7], [-1.35, -.75]].map(p => new T.Vector2(...p))); for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.ShapeGeometry(kite), std(i ? 0xb9a5c4 : 0xe6d9ee, .3, .45, { side: T.DoubleSide, emissive: 0x1d1626 })); m.rotation.x = Math.PI / 2; m.position.y = .08 - i * .08; m.scale.setScalar(1 - i * .025); g.add(m); } g.add(box(.5, .3, .5, gold(), 0, -.45, -.1)); return g;
    },
    parker() { // 방패가 -z(태양 쪽)를 향해요
      const g = G(lay(tube(.95, .95, .14, white(), 0, 0, -.95, 48), Math.PI / 2, 0, 0), lay(tube(.95, .95, .04, dark(), 0, 0, -.85, 48), Math.PI / 2, 0, 0), lay(tube(.42, .5, 1.1, gold(), 0, 0, .1, 6), Math.PI / 2, 0, 0), lay(tube(.2, .2, .6, dark(), 0, 0, .9), Math.PI / 2, 0, 0));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.add(rod([Math.cos(a) * .4, Math.sin(a) * .4, -.4], [Math.cos(a) * .7, Math.sin(a) * .7, -.8], .025, white()), rod([Math.cos(a) * .7, Math.sin(a) * .7, -.8], [Math.cos(a) * 1.9, Math.sin(a) * 1.9, -.3], .014, white())); }
      for (const s of [-1, 1]) { const w = wing(.8, .4, 4, 2, s * .85, 0, .55); w.rotation.y = s * -.5; g.add(w); } g.add(rod([0, 0, 1.1], [0, 0, 2.2], .025, white())); return g;
    },
    astronaut() { // 발이 y=0, 키 1.25
      const m = white(), g = G(ball(.23, m, 0, 1.02), box(.34, .42, .2, std(0xd5daec), 0, .72, -.19)), body = new T.Mesh(new T.CapsuleGeometry(.19, .22, 8, 20), m); body.position.y = .66; const vis = ball(.185, std(0x1c2a63, .5, .15, { emissive: 0x0a1233 }), 0, 1.03, .075); vis.scale.set(1, .8, 1); g.add(body, vis, box(.18, .11, .06, std(0xff8f5a), 0, .69, .185));
      const limb = (x, y, len, w) => { const p = new T.Group(), c = new T.Mesh(new T.CapsuleGeometry(w, len, 6, 14), m); c.position.y = -len / 2; p.add(c); p.position.set(x, y, 0); g.add(p); return p; };
      const al = limb(-.22, .8, .24, .072), ar = limb(.22, .8, .24, .072), ll = limb(-.1, .45, .3, .088), lr = limb(.1, .45, .3, .088); for (const l of [ll, lr]) l.add(box(.17, .1, .25, std(0x8fa2ff), 0, -.37, .03)); for (const a of [al, ar]) a.add(ball(.08, std(0x8fa2ff), 0, -.3)); g.userData = { al, ar, ll, lr }; return g;
    },
  };
}

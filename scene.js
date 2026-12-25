/* 3D model: atlas meshes plus modelled nerves, pathways, eyes and eye muscles. */
(function (root) {
'use strict';
const S = root.EyeSim, Q = root.EyeLesions, T = root.THREE;
const V = a => new T.Vector3(a[0], a[1], a[2]), flip = a => [-a[0], a[1], a[2]];
const COL = { cortex: [.86, .66, .62], deep: [.78, .60, .66], stem: [.93, .80, .66], cerebellum: [.80, .56, .53], optic: [.95, .86, .55], hit: [1, .16, .12] };
const SCALE = 1.15, GLOBE = 12 * SCALE;
const VIEWS = {
  cortex: { at: [-6, 14, -6], from: [-150, 60, 95], o: { cortex: .34, deep: .35, stem: .55, cerebellum: .4 } },
  back: { at: [-4, 12, -22], from: [-150, 80, -150], o: { cortex: .34, deep: .35, stem: .55, cerebellum: .4 } },
  nerves: { at: [-15, -12, 26], from: [-88, 52, 105], o: { cortex: 0, deep: 0, stem: .95, cerebellum: .55 } },
  stem: { at: [-1, -11, -7], from: [-42, 12, -62], o: { cortex: 0, deep: .16, stem: .24, cerebellum: .04, optic: .1 } },
  olive: { at: [-1, -30, -8], from: [-46, -12, -62], o: { cortex: 0, deep: .16, stem: .24, cerebellum: .04, optic: .1 } },
  cereb: { at: [0, -24, -24], from: [-78, 10, -108], o: { cortex: 0, deep: .1, stem: .4, cerebellum: .26, optic: .12 } },
  thal: { at: [-9, 11, -4], from: [-78, 52, 62], o: { cortex: 0, deep: .26, stem: .34, cerebellum: .08, optic: .1 } },
  ear: { at: [0, 0, 0], from: [-66, 22, 63], o: {} },
  orbit: { at: [-24, -17, 50], from: [-82, 12, 132], o: { cortex: 0, deep: 0, stem: .5, cerebellum: .2 } }
};
const TH = ['thalM', 'thalL', 'thalA', 'thalD', 'cap', 'verg', 'ped'];
class Scene {
  constructor(el, labels, onPick) {
    this.el = el; this.labels = labels; this.onPick = onPick; this.side = 'R'; this.les = null; this.view = 'nerves'; this.time = 0; this.extra = false; this.step = null; this.brain = null;
    const r = this.r = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding;
    const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(32, 1, 1, 900);
    s.add(new T.HemisphereLight(0xfff1ea, 0x55303f, .62)); const k = new T.DirectionalLight(0xffffff, .5); this.key = k; s.add(k); s.add(k.target);
    this.ctl = new T.OrbitControls(this.cam, el); this.ctl.enableDamping = true; this.ctl.dampingFactor = .12; this.ctl.minDistance = 25; this.ctl.maxDistance = 420; this.ctl.addEventListener('start', () => { this.fly = null; });
    this.mesh = []; this.build(); this.go('nerves', true);
    let down = null; el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) this.pick(e); down = null; });
  }
  build() {
    const s = this.s; this.marks = new T.Group(); this.wires = new T.Group(); s.add(this.marks, this.wires);
    /* eyes */
    this.eyes = {}; this.mus = [];
    const tex = irisTexture();
    for (const e of ['R', 'L']) {
      const c = e === 'R' ? Q.A.eye : flip(Q.A.eye), g = new T.Group(); g.position.set(...c);
      const ball = new T.Mesh(new T.SphereGeometry(GLOBE, 40, 28, 0, 6.2832, .5, 2.6416), new T.MeshPhongMaterial({ color: 0xe6dcd2, shininess: 40, specular: 0x333333, side: T.DoubleSide })); ball.rotation.x = Math.PI / 2; ball.userData.name = (e === 'R' ? 'Right' : 'Left') + ' eye';
      const iris = new T.Mesh(new T.CircleGeometry(6.7, 40), new T.MeshPhongMaterial({ map: tex, shininess: 10 })); iris.position.z = GLOBE * .88;
      const pupil = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshBasicMaterial({ color: 0x000000 })); pupil.position.z = GLOBE * .887;
      const bar = new T.Mesh(new T.CylinderGeometry(.35, .35, 13, 6), new T.MeshBasicMaterial({ color: 0x7fe3e0 })); bar.position.z = GLOBE * .93; bar.visible = false;
      g.add(ball, iris, pupil, bar); s.add(g); this.eyes[e] = { g, pupil, bar, c };
      for (const m of S.MUS) {
        const geo = new T.BufferGeometry(), N = 22, M = 10; geo.setAttribute('position', new T.BufferAttribute(new Float32Array(N * M * 3), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * M * 3), 3));
        const ix = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; ix.push(a, a + M, b, b, a + M, b + M); } geo.setIndex(ix);
        const me = new T.Mesh(geo, new T.MeshPhongMaterial({ color: 0xb04038, shininess: 22, side: T.DoubleSide })); me.frustumCulled = false; me.userData.name = (e === 'R' ? 'Right ' : 'Left ') + { LR: 'lateral rectus', MR: 'medial rectus', SR: 'superior rectus', IR: 'inferior rectus', SO: 'superior oblique', IO: 'inferior oblique' }[m];
        s.add(me); this.mus.push({ e, m, me, N, M });
      }
    }
    /* inner ears: three semicircular canals each */
    for (const k of [-1, 1]) { const g = new T.Group(); g.position.set(38 * k, -27, -6); const mt = new T.MeshPhongMaterial({ color: 0xb59c70, shininess: 50 });
      [[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]].forEach((q, i) => { const o = new T.Mesh(new T.TorusGeometry(3.6, .7, 8, 28), mt); o.rotation.set(q[0], q[1] + k * .78, q[2]); o.position.set(i === 1 ? k * 2 : 0, i === 1 ? -2 : 2, i === 2 ? -3 : 1); o.userData.name = 'Inner ear canals'; g.add(o); });
      const co = new T.Mesh(new T.SphereGeometry(2.3, 14, 10), mt); co.position.set(-2 * k, -3, 3); g.add(co); s.add(g); }
    /* nuclei */
    this.nuc = [];
    for (const key of ['III', 'IV', 'VI', 'PPRF', 'MLF', 'riMLF', 'INC', 'PC', 'NPH', 'VN', 'floc', 'nod', 'verm', 'fast', 'SC', 'SNr', 'IO', 'FEF', 'PEF', 'MT', 'V1', 'cav', 'lab', 'thalM', 'thalL', 'thalA', 'thalD', 'cap', 'verg', 'ped']) for (const k of [1, -1]) {
      const p = Q.A[key]; if (k < 0 && p[0] === 0) continue; const big = ['FEF', 'PEF', 'MT', 'V1'].includes(key) ? 2.6 : ['floc', 'verm', 'nod', 'lab', 'cav'].includes(key) ? 1.7 : 1.05;
      const o = new T.Mesh(new T.SphereGeometry(big, 16, 12), new T.MeshPhongMaterial({ color: 0xd9a63a, emissive: 0x2a1804 })); const q = k > 0 ? p : flip(p); o.position.set(...q);
      o.userData = { key, name: (q[0] === 0 ? '' : q[0] < 0 ? 'Right: ' : 'Left: ') + Q.NAMES[key], side: q[0] <= 0 ? 'R' : 'L' }; this.nuc.push(o); s.add(o); }
    this.lab = new root.EyeEarView.Lab();
    this.pulse = new T.InstancedMesh(new T.SphereGeometry(.62, 8, 6), new T.MeshBasicMaterial({ color: 0xc9fffb }), 260); this.pulse.frustumCulled = false; s.add(this.pulse);
  }
  /* add atlas meshes once downloaded */
  anatomy(list) {
    const dec = (b, C) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new C(u.buffer); };
    for (const m of list) {
      const q = dec(m.v, Uint16Array), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(dec(m.i, Uint16Array), 1)); g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(new Float32Array(p.length), 3));
      const o = new T.Mesh(g, new T.MeshPhongMaterial({ vertexColors: true, shininess: 14, specular: 0x331a1a, transparent: true, opacity: 1 }));
      const sd = m.n.endsWith('_R') ? 'Right ' : m.n.endsWith('_L') ? 'Left ' : ''; o.userData = { group: m.g, name: sd ? sd + m.n.slice(0, -2) : m.n[0].toUpperCase() + m.n.slice(1) }; this.mesh.push(o); this.s.add(o);
    }
    this.tint(); this.fade(true);
  }
  mir(p) { p = typeof p === 'string' ? Q.A[p] : p; return this.side === 'L' ? flip(p) : p; }
  setLesion(les, side, k) {
    this.les = les; this.side = les && les.sided ? side : 'R'; this.k = k; this.step = null; this.tint(); this.wire();
    while (this.marks.children.length) this.marks.remove(this.marks.children[0]);
    if (les) for (const s of les.sites) { const p = this.mir(s.p); for (const [f, o] of [[1, .34], [.55, .92]]) { const b = new T.Mesh(new T.SphereGeometry(Math.max(2.7, Math.min(s.r, 6)) * f * (.65 + .35 * k), 20, 14), new T.MeshBasicMaterial({ color: s.late ? 0xffb020 : 0xff3b30, transparent: true, opacity: o, depthWrite: false, depthTest: f === 1 })); b.position.set(...p); b.renderOrder = 5; b.userData = { base: o }; this.marks.add(b); } }
  }
  tint() {
    const les = this.les, sites = les ? les.sites.map(s => [this.mir(s.p), s.r]) : [];
    for (const o of this.mesh) { const a = o.geometry.attributes.color, p = o.geometry.attributes.position.array, b = COL[o.userData.group]; let any = 0;
      for (let i = 0; i < p.length; i += 3) { let h = 0; for (const [c, r] of sites) { const R = r * (.5 + .5 * this.k) + 1, d = Math.hypot(p[i] - c[0], p[i + 1] - c[1], p[i + 2] - c[2]); h = Math.max(h, Math.min(1, Math.max(0, (R * 1.15 - d) / (R * .3)))); } if (h) any = 1; for (let j = 0; j < 3; j++) a.array[i + j] = (b[j] + (COL.hit[j] - b[j]) * h) ** 1.7; }
      a.needsUpdate = true; o.userData.hit = any; }
  }
  /* nerves and pathways; a cut one carries signal only as far as the lesion */
  wire() {
    while (this.wires.children.length) { const c = this.wires.children[0]; c.geometry.dispose(); this.wires.remove(c); }
    this.runs = []; const les = this.les, cut = les ? les.cut : [], sites = les ? les.sites.map(s => V(this.mir(s.p))) : [];
    for (const [id, kind, name, pts] of Q.PATHS) for (const sd of ['R', 'L']) {
      const own = (sd === 'R') === (this.side === 'R'), hit = cut.includes(own ? id : id + '*'), rel = cut.includes(id) || cut.includes(id + '*');
      if (id === 'n3x' && !hit) continue; if (kind === 'p' && !rel && !this.extra) continue;
      const cv = new T.CatmullRomCurve3(pts.map(p => V(sd === 'R' ? p : flip(p))), false, 'centripetal'), rad = kind === 'n' ? .62 : .42;
      let stop = 1; if (hit) { let best = 1e9; for (let i = 0; i <= 80; i++) { const q = cv.getPointAt(i / 80); for (const s of sites) { const d = q.distanceTo(s); if (d < best) { best = d; stop = i / 80; } } } }
      const tube = (a, b, color, op, k) => { if (b - a < .015) return; const seg = new T.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => cv.getPointAt(a + (b - a) * i / 23))); const o = new T.Mesh(new T.TubeGeometry(seg, 48, rad * k, 7), new T.MeshPhongMaterial({ color, transparent: op < 1, opacity: op, shininess: 30, emissive: color, emissiveIntensity: .3 })); o.userData.name = (sd === 'R' ? 'Right: ' : 'Left: ') + name; this.wires.add(o); };
      const live = kind === 'n' ? 0xc98f12 : 0x159a96; tube(0, stop, live, rel || kind === 'n' ? 1 : .5, 1); if (stop < 1) tube(stop, 1, 0x4d3b47, .85, .8);
      if (stop > .03 && (rel || this.extra)) this.runs.push({ cv, stop, len: cv.getLength() });
    }
  }
  go(name, now) { this.view = name; const v = VIEWS[name], m = p => this.side === 'L' ? flip(p) : p; if (name !== 'ear') this.hub = this.lab.hub = null; this.fly = { at: V(m(v.at)), from: V(name === 'ear' && this.earFrom ? this.earFrom : m(v.from)) }; this.aspect(); if (this.near && name === 'ear') this.fly.from.sub(this.fly.at).multiplyScalar(this.near).add(this.fly.at); if (this.hub) { this.fly.at.add(this.hub); this.fly.from.add(this.hub); } if (now) { this.ctl.target.copy(this.fly.at); this.cam.position.copy(this.fly.from); this.fly = null; } this.fade(now); }
  /* keep the subject in frame on narrow panes */
  aspect() { const a = this.cam.aspect; if (this.fly && a < 1.15) this.fly.from.sub(this.fly.at).multiplyScalar(1.15 / Math.max(.6, a)).add(this.fly.at); }
  look(key) { this.step = key; if (!Q.A[key]) return; const ear = this.les && this.les.bppv && ['lab', 'canP', 'canH', 'canA', 'cup', 'utr'].includes(key); if (ear) { this.go('ear'); return; }
    if (this.view === 'ear') this.view = 'stem'; if (['sup', 'inf'].includes(key)) { this.go('orbit'); return; } if (key === 'nerves') { this.go('nerves'); return; }
    if (['thal', 'thalM', 'thalL', 'thalA', 'thalD', 'cap', 'verg', 'ped'].includes(key)) { this.go('thal'); return; }
    const p = V(this.mir(key)), v = VIEWS[this.view], base = V(this.mir(v.from)).sub(V(this.mir(v.at))); const wide = ['FEF', 'PEF', 'MT', 'V1', 'thal', 'caud'].includes(key), eye = key.startsWith('eye');
    if (wide) { this.go(['PEF', 'MT', 'V1'].includes(key) ? 'back' : 'cortex'); return; } if (eye) { this.view = 'orbit'; const f = V(this.mir(key)); this.fly = { at: f.clone(), from: f.clone().add(V(this.mir([key === 'eyeL' ? 50 : -50, 26, 88]))) }; this.fade(); return; }
    if (['lab', 'cav', 'sof', 'pcom', 'VIex', 'IVx'].includes(key)) { const q = key === 'IVx' ? [-40, 34, -58] : [-52, 40, 62]; this.view = 'nerves'; this.fly = { at: p, from: p.clone().add(V(this.mir(q))) }; this.fade(); return; }
    if (['floc', 'nod', 'verm', 'fast'].includes(key)) this.view = 'cereb'; else this.view = 'stem';
    this.fly = { at: p, from: p.clone().add(V(this.mir(this.view === 'cereb' ? [-60, 30, -72] : [-38, 22, -52]))) }; this.fade(); }
  fade(now) { const o = VIEWS[this.view].o; for (const m of this.mesh) { const g = m.userData.group; let t = o[g] === undefined ? (this.view === 'cortex' || this.view === 'back' ? .4 : .9) : o[g]; if (this.brain !== null && (g === 'cortex' || g === 'deep')) t = this.brain; if (m.userData.hit && t > 0 && t < .5 && g !== 'stem') t = Math.min(1, t + .3); m.userData.to = t; if (now) m.material.opacity = t; }
    const st = this.view === 'back' ? 'cortex' : this.view; for (const n of this.nuc) { const k = n.userData.key, ctx = ['FEF', 'PEF', 'MT', 'V1'].includes(k); n.visible = ctx ? st === 'cortex' : st === 'orbit' ? false : st === 'cortex' ? ['SC', 'SNr', 'PPRF', 'lab'].includes(k) : st === 'nerves' ? ['lab', 'cav'].includes(k) : TH.includes(k) ? st === 'thal' : st === 'thal' ? ['riMLF', 'INC', 'PC', 'III', 'PPRF'].includes(k) : true; } }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || (w === this.w && h === this.h)) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.go(this.view, true); }
  muscle(o, sim) {
    const eye = sim.eye[o.e], c = this.eyes[o.e].c, g = S.G[o.e][o.m], sc = a => a.map(x => x * SCALE), I = V(sc(S.rot(g.i, eye.r))).setLength(GLOBE + .5), O = V(sc(g.o)), n = new T.Vector3().crossVectors(I, O).normalize();
    const d = O.length(), phi = I.angleTo(O), wrap = Math.max(0, phi - Math.acos(Math.min(1, (GLOBE + .5) / d))), pts = [];
    for (let i = 0; i <= 8; i++) pts.push(I.clone().applyAxisAngle(n, wrap * i / 8)); if (wrap < .01) pts.splice(1); for (let i = 1; i <= 8; i++) pts.push(pts[wrap < .01 ? 0 : 8].clone().lerp(O, i / 8));
    if (o.m === 'SO') { const ap = V(sc([(o.e === 'R' ? 1 : -1) * 18, 6, -31])); for (let i = 1; i <= 9; i++) pts.push(O.clone().lerp(ap, i / 9)); }
    const cv = new T.CatmullRomCurve3(pts), P = o.me.geometry.attributes.position, NN = o.me.geometry.attributes.normal, ob = o.m === 'SO' || o.m === 'IO', act = eye.F[o.m];
    const x = new T.Vector3(), tan = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(), nn = new T.Vector3();
    for (let i = 0; i < o.N; i++) {
      const u = i / (o.N - 1); cv.getPoint(u, x); cv.getTangent(u, tan); side.copy(n).addScaledVector(tan, -n.dot(tan)).normalize(); up.crossVectors(tan, side);
      const belly = o.m === 'SO' ? Math.exp(-(((u - .78) / .17) ** 2)) : Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .05) / .98))) ** 1.2, wd = (ob ? 1.1 : 3.4 * (1 - .55 * u)) + belly * (ob ? 1.5 : 1.3), th = .5 + belly * (1.7 + Math.min(1, act / 45) * 1.1);
      for (let j = 0; j < o.M; j++) { const a = j / o.M * 6.2832, ca = Math.cos(a), sa = Math.sin(a), q = i * o.M + j; P.setXYZ(q, c[0] + x.x + side.x * ca * wd + up.x * sa * th, c[1] + x.y + side.y * ca * wd + up.y * sa * th, c[2] + x.z + side.z * ca * wd + up.z * sa * th); nn.copy(side).multiplyScalar(ca / wd).addScaledVector(up, sa / th).normalize(); NN.setXYZ(q, nn.x, nn.y, nn.z); }
    }
    P.needsUpdate = NN.needsUpdate = true;
    const st = sim.p[o.e].mus[o.m] * (sim.p.fatigue ? 1 - .75 * sim.p.fatigue * sim.fat : 1), k = Math.min(1, act / 34), tight = sim.p[o.e].res[o.m];
    const col = o.me.material.color; col.setRGB(.30 + .55 * k, .07 + .07 * k, .06 + .04 * k); col.lerp(new T.Color(.20, .17, .22), Math.max(0, 1 - st) * (sim.p[o.e].duane && o.m === 'LR' ? .3 : .95)); if (tight && tight.k > 2) col.lerp(new T.Color(.93, .82, .68), .6);
    o.me.material.emissive.setRGB(.22 * k * st, .02, 0);
  }
  draw(sim, dt, marks) {
    this.size(); this.time += dt;
    for (const e of ['R', 'L']) { const E = this.eyes[e], q = sim.eye[e], a = Math.hypot(...q.r); E.g.quaternion.setFromAxisAngle(a > 1e-4 ? new T.Vector3(q.r[0] / a, q.r[1] / a, q.r[2] / a) : new T.Vector3(0, 1, 0), a * S.D); E.g.position.set(E.c[0], E.c[1], E.c[2] - q.back + sim.p.prop[e] * .8); const pr = sim.pupil[e] * .57; E.pupil.scale.set(pr, pr, 1); E.bar.visible = marks; }
    for (const m of this.mus) this.muscle(m, sim);
    let n = 0; const M = new T.Matrix4(); for (const r of this.runs || []) { const c = Math.max(1, Math.round(r.len / 9)); for (let i = 0; i < c && n < 260; i++) { const u = ((this.time * 26 / r.len + i / c) % 1); if (u > r.stop) continue; const p = r.cv.getPointAt(u); M.setPosition(p.x, p.y, p.z); this.pulse.setMatrixAt(n++, M); } } this.pulse.count = n; this.pulse.instanceMatrix.needsUpdate = true;
    const b = .75 + .25 * Math.sin(this.time * 4); for (const m of this.marks.children) m.material.opacity = m.userData.base * b;
    for (const m of this.mesh) { const o = m.material; o.opacity += (m.userData.to - o.opacity) * Math.min(1, dt * 7); m.visible = o.opacity > .012; o.transparent = o.opacity < .97; o.depthWrite = o.opacity > .6; m.renderOrder = o.opacity < .5 ? 3 : 0; }
    if (this.fly) { const k = 1 - Math.exp(-dt * 5); this.ctl.target.lerp(this.fly.at, k); this.cam.position.lerp(this.fly.from, k); if (this.cam.position.distanceTo(this.fly.from) < .3) this.fly = null; }
    this.ctl.update(); this.key.position.copy(this.cam.position).add(new T.Vector3(20, 60, 0)); this.key.target.position.copy(this.ctl.target);
    if (this.view === 'ear') { this.lab.draw(sim.ear, sim.body, this.side, dt, this.cam); this.center(!!this.near && !!sim.ear); this.ear = sim.ear; this.r.render(this.lab.s, this.cam); } else this.r.render(this.s, this.cam);
    this.tags();
  }
  /* in the maneuver player the camera stays on the affected canal while the head turns; everywhere else it looks at the middle of the ear */
  center(on) {
    if (!on && !this.hub) return; const c = on ? this.lab.middle() : V(0, 0, 0), d = c.clone().sub(this.hub || V(0, 0, 0)); for (const p of [this.ctl.target, this.cam.position, this.fly && this.fly.at, this.fly && this.fly.from]) if (p) p.add(d); this.hub = this.lab.hub = on ? c : null; this.cam.updateMatrixWorld();
  }
  tags() {
    const les = this.les, want = []; const add = (k, p, t, c) => { if (!want.some(w => w.t === t)) want.push({ k, p, t, c }); };
    if (this.view === 'ear') for (const [t, p, c] of this.lab.tags(this.ear)) if (!this.brief) add(t, p, t, c); else if (c === 'hit') add(t, p, this.ear.gone ? 'In the utricle' : this.ear.stuck ? 'Stuck to cupula' : t, c); else if (t === 'Down') add(t, p, t, c);
    else if (les) { const s = this.mir(les.sites[0].p); add('site', s, les.sites[0].t || 'Lesion', 'hit'); for (const q of les.sites) if (q.late && q.t) add(q.t, this.mir(q.p), q.t, 'late'); }
    if (this.view === 'thal') { const k = this.side === 'R' ? 1 : -1; for (const [t, q] of [['Anterior', 'thalA'], ['Medial', 'thalM'], ['Posterolateral', 'thalL'], ['Dorsal', 'thalD'], ['Internal capsule', 'cap']]) add(t, this.mir(Q.A[q]), t, ''); add('mb', [12 * k, 0, 2], 'Midbrain', ''); }
    if (this.view !== 'ear' && this.view !== 'thal' && this.step && Q.A[this.step]) add('step', this.mir(this.step), Q.NAMES[this.step].replace('Opposite s', 'S').replace('Opposite e', 'E').replace('Opposite P', 'P'), 'on');
    if (this.view === 'orbit') { const e = this.ctl.target.x < 0 ? 'R' : 'L', c = this.eyes[e].c, k = e === 'R' ? 1 : -1; for (const [t, q] of [['Lateral rectus', [-15 * k, 0, -8]], ['Medial rectus', [13 * k, 0, -10]], ['Superior rectus', [2 * k, 14, -6]], ['Inferior rectus', [2 * k, -15, -6]], ['Superior oblique', [16 * k, 15, 3]], ['Inferior oblique', [-1 * k, -15, 6]]]) add(t, [c[0] + q[0], c[1] + q[1], c[2] + q[2]], t, ''); }
    if (this.view === 'nerves') { const k = this.side === 'R' ? 1 : -1; add('3', [-6.5 * k, -5, 11], 'III', ''); add('4', [-15 * k, -8, -3], 'IV', ''); add('6', [-7.5 * k, -20, 12.5], 'VI', ''); add('p', [0, -4, 20], 'Pituitary', ''); add('po', [-18 * k, -17, -5], 'Pons', ''); }
    if (this.view === 'stem' && !this.step) { add('m', [9, 4, -6], 'Midbrain', ''); add('p', [14, -20, -6], 'Pons', ''); add('d', [9, -42, -14], 'Medulla', ''); }
    if ((this.view === 'cortex' || this.view === 'back') && !this.step) { const k = this.side === 'R' ? 1 : -1; add('f', [-35 * k, 60, 2], 'Frontal eye field', ''); add('pp', [-31 * k, 46, -48], 'Parietal eye field', ''); add('m', [-49 * k, 8, -56], 'MT and MST', ''); }
    const L = this.labels, used = []; while (L.children.length < want.length) L.appendChild(document.createElement('span'));
    for (let i = 0; i < L.children.length; i++) { const el = L.children[i], w = want[i]; if (!w) { el.style.display = 'none'; continue; } const v = V(w.p).project(this.cam), x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h; if (v.z > 1 || x < 0 || x > this.w || y < 0 || y > this.h) { el.style.display = 'none'; continue; }
      let yy = y - 14; const wd = w.t.length * 7.4 + 18, xx = Math.max(4, Math.min(x + 9, this.w - wd - 4)); for (const u of used) if (Math.abs(u[1] - yy) < 23 && xx < u[0] + u[2] && xx + wd > u[0]) yy = u[1] + 24; used.push([xx, yy, wd]); el.style.display = ''; if (el.textContent !== w.t) el.textContent = w.t; el.className = w.c; el.style.transform = `translate(${xx.toFixed(1)}px,${yy.toFixed(1)}px)`; }
  }
  pick(ev) {
    const b = this.el.getBoundingClientRect(), m = new T.Vector2((ev.clientX - b.left) / b.width * 2 - 1, 1 - (ev.clientY - b.top) / b.height * 2), rc = new T.Raycaster(); rc.setFromCamera(m, this.cam);
    /* nearest nucleus within a finger's width wins over surfaces */
    if (this.view === 'ear') { const h = rc.intersectObjects(this.lab.g ? this.lab.g.children.filter(x => x.userData.name) : []); this.onPick(h.length ? { name: h[0].object.userData.name } : null, ev.clientX - b.left, ev.clientY - b.top); return; }
    let best = null, bd = 22; for (const n of this.nuc) if (n.visible) { const v = n.position.clone().project(this.cam), d = Math.hypot((v.x - m.x) * b.width / 2, (v.y - m.y) * b.height / 2); if (d < bd) { bd = d; best = n; } }
    let o = best; if (!o) { const h = rc.intersectObjects([...this.wires.children, ...this.mus.map(x => x.me), ...this.mesh.filter(x => x.visible && x.material.opacity > .2), this.eyes.R.g.children[0], this.eyes.L.g.children[0]]); if (h.length) o = h[0].object; }
    this.onPick(o ? { name: o.userData.name, key: o.userData.key, side: o.userData.side } : null, ev.clientX - b.left, ev.clientY - b.top);
  }
}
function irisTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5b3a22'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); const r = S.clamp; let s = 9; const rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const a = rn() * 6.283, l = 60 + rn() * 66; g.strokeStyle = `hsla(${22 + rn() * 16},${45 + rn() * 20}%,${26 + rn() * 30}%,.55)`; g.lineWidth = 1 + rn() * 2; g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a + .05) * l, Math.sin(a + .05) * l); g.stroke(); }
  g.strokeStyle = '#1c0f0a'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 124, 0, 7); g.stroke(); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
}
root.EyeScene = { Scene, VIEWS };
})(this);

/* The whole patient on the examination couch, for positional tests and repositioning maneuvers.
   Body: MakeHuman base mesh and rig (CC0). Head and neck: the face model in face.js, on the same bones, so eyes and lids move here too.
   Nothing is keyframed: trunk and head follow ear.js exactly, limbs are placed by inverse kinematics, and the couch carries the lowest point.
   Units: cm. Axes as in sim.js: X patient's left, Y up, Z forward (toward the feet when lying). */
(function (root) {
'use strict';
const T = root.THREE, S = root.EyeSim, D = Math.PI / 180, F = root.EyeFace, clamp = S.clamp;
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1), rot = (ax, d) => Q().setFromAxisAngle(ax, d * D), rx = d => rot(AX, d), ry = d => rot(AY, d), rz = d => rot(AZ, d);
const hex = c => new T.Color(c).convertSRGBToLinear();
/* rotation taking direction a (with b setting the twist) to direction c (with d setting the twist) */
const basis = (a, b) => { const x = a.clone().normalize(), z = x.clone().cross(b).normalize(), y = z.clone().cross(x); return new T.Matrix4().makeBasis(x, y, z); };
const map = (a, b, c, d) => Q().setFromRotationMatrix(basis(c, d).multiply(basis(a, b).transpose()));
const FINGERS = [1, 2, 3, 4, 5];

class Body {
  constructor(cv, face, d) {
    this.cv = cv; this.face = face; this.key = '';
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    const s = this.s = new T.Scene(); s.background = new T.Color(0x54344a); s.fog = new T.Fog(0, 380, 760); s.fog.color.copy(s.background); this.cam = new T.PerspectiveCamera(27, 1, 10, 1400);
    this.ctl = new T.OrbitControls(this.cam, cv); this.ctl.enablePan = false; this.ctl.minDistance = 90; this.ctl.maxDistance = 620; this.ctl.maxPolarAngle = 1.62; this.ctl.addEventListener('start', () => { this.held = true; });
    const k = this.sun = new T.DirectionalLight(0xfff1e4, .95), c = k.shadow.camera; k.position.set(-110, 230, 130); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); c.left = -130; c.right = 130; c.top = 130; c.bottom = -130; c.near = 60; c.far = 520; k.shadow.radius = 4; k.shadow.bias = -.0006; k.shadow.normalBias = .35; s.add(k, k.target);
    const f = new T.DirectionalLight(0xcad8ff, .28); f.position.set(180, 90, 120); s.add(f); const b = new T.DirectionalLight(0xffd9c4, .4); b.position.set(60, 120, -200); s.add(b); s.add(new T.HemisphereLight(0xfff2ea, 0x6a4a58, .34));
    s.environment = this.env(); this.figure(d); this.couch(); this.ctl.target.set(0, 12, 0);
  }
  env() {
    const s = new T.Scene(), p = (c, i, q, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...q); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.MeshBasicMaterial({ color: 0x5a4e54, side: T.BackSide }))); p(0xfff4ea, 5, [-16, 26, 18], 14, 14); p(0xffffff, 1.3, [0, 34, 0], 34, 34); p(0xcfdcff, 1.4, [28, 6, 12], 12, 20);
    const g = new T.PMREMGenerator(this.r), t = g.fromScene(s, .03).texture; g.dispose(); return t;
  }
  /* ---------- the figure ---------- */
  figure(d) {
    const { unq, dec, lin, skinMat, eyeMat, hairMat } = F.kit, N = this.N = {}, B = this.B = d.bones.map(([name, p, at], i) => { N[name] = i; return { p, at: V(...at), q: Q(), x: V(...at), b: new T.Bone() }; });
    for (const o of B) { o.b.matrixAutoUpdate = false; o.off = o.p < 0 ? o.at.clone() : o.at.clone().sub(B[o.p].at); }
    this.sk = new T.Skeleton(B.map(o => o.b), B.map(o => new T.Matrix4().makeTranslation(-o.at.x, -o.at.y, -o.at.z)));
    const cloth = (c, k) => { const m = skinMat({ color: hex(c), roughness: .93, clearcoat: 0, reflectivity: .15, skinning: true, envMapIntensity: .5, side: T.DoubleSide }), old = m.onBeforeCompile; m.onBeforeCompile = q => { old(q); /* a fine weave */
      q.vertexShader = q.vertexShader.replace('#include <begin_vertex>\nvAo', 'vR = position;\n#include <begin_vertex>\nvAo').replace('#include <common>', '#include <common>\nvarying vec3 vR;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR;').replace('#include <map_fragment>', `float wv = sin( vR.x * ${k}. ) * sin( vR.y * ${k}. ) * sin( vR.z * ${k}. ); diffuseColor.rgb *= 1. + .05 * wv * smoothstep( .5, .1, fwidth( vR.y ) * ${k}. * .3 );`); }; m.customProgramCacheKey = () => 'cloth' + k; return m; };
    const put = (g, m, bind) => { const o = new T.SkinnedMesh(g, m); o.bindMode = 'detached'; o.bind(this.sk, bind || new T.Matrix4()); if (bind) { o.matrix.copy(bind); o.matrixAutoUpdate = false; } o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.s.add(o); return o; };
    const skin = (g, q) => { g.setAttribute('skinIndex', new T.BufferAttribute(dec(q.i, Uint8Array), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(dec(q.w, Uint8Array), 4, true)); return g; };
    this.probe = [];
    for (const [n, m] of [['skin', skinMat({ vertexColors: true, skinning: true })], ['shirt', cloth(0x6f9fae, 9)], ['pants', cloth(0x4b5670, 11)]]) {
      const q = d[n], g = new T.BufferGeometry(), v = unq(q.v), ao = Float32Array.from(dec(q.ao, Uint8Array), x => x / 255); g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setAttribute('ao', new T.BufferAttribute(ao, 1)); if (q.col) g.setAttribute('color', new T.BufferAttribute(Float32Array.from(dec(q.col, Uint8Array), x => lin(x / 255)), 3)); g.setIndex(new T.BufferAttribute(dec(q.f, Uint16Array), 1)); skin(g, q); g.computeVertexNormals(); put(g, m);
      if (n !== 'skin') { const I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, limb = new Set(Object.keys(N).filter(k => /arm|wrist|finger|foot|toe|clav/.test(k)).map(k => N[k])); for (let i = 0; i < v.length / 3; i += 5) { let bad = 0; const w = []; for (let j = 0; j < 4; j++) { const a = W[i * 4 + j] / 255; if (a) { w.push([I[i * 4 + j], a]); if (limb.has(I[i * 4 + j])) bad += a; } } if (bad < .3) this.probe.push([V(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]), w, w.reduce((x, [j, a]) => x + (/leg/.test(d.bones[j][0]) ? a : 0), 0) > .5]); } }
    }
    /* head and neck: the same geometry as the close-up, so lids and brows move together */
    const fc = this.face, H = this.headAt = new T.Matrix4().makeTranslation(...d.head.at), tri = fc.tri, P = fc.v0, keep = (ix) => { const o = []; for (let i = 0; i < ix.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const k = ix[i + j] * 3; if (P[k + 1] < d.head.cut || Math.hypot(P[k] - 0, P[k + 2] + 9) > 10.5 && P[k + 1] < -13) ok = false; } if (ok) o.push(ix[i], ix[i + 1], ix[i + 2]); } return new T.BufferAttribute(new Uint16Array(o), 1); };
    for (const [g0, m] of [[fc.fg, fc.skin.material], [fc.hg, null]]) { const g = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'ao', 'color']) g.setAttribute(k, g0.attributes[k]); g.setIndex(keep(g0.index.array)); skin(g, d.head); put(g, skinMat(m ? { map: m.map, bumpMap: m.bumpMap, bumpScale: .036, vertexColors: true, skinning: true } : { vertexColors: true, skinning: true }), H); }
    this.head = new T.Group(); this.head.matrixAutoUpdate = false; this.s.add(this.head);
    const hg = new T.InstancedBufferGeometry(), h0 = fc.hair.geometry; for (const k in h0.attributes) hg.setAttribute(k, h0.attributes[k]); hg.setIndex(fc.hairTri.filter((_, i) => { const j = i - i % 3; return [0, 1, 2].every(q => P[fc.hairTri[j + q] * 3 + 1] > -10); })); hg.instanceCount = h0.instanceCount; this.hair = new T.Mesh(hg, hairMat()); this.hair.frustumCulled = false; this.hair.castShadow = false; this.head.add(this.hair); this.head.add(new T.Mesh(fc.lash.geometry, fc.lash.material), Object.assign(new T.Mesh(fc.browMesh.geometry, fc.browMesh.material), { frustumCulled: false }));
    this.eye = {}; for (const e of ['R', 'L']) { const u = fc.eye[e].m.uniforms2, m = eyeMat(u.uTex.value, u.uIris.value), o = new T.Mesh(fc.eye[e].o.geometry, m); m.uniforms2.uLid = u.uLid; m.uniforms2.uGaze = u.uGaze; m.uniforms2.uPupil = u.uPupil; this.head.add(o); this.eye[e] = { o, m }; }
    this.mark = new T.Mesh(new T.TorusGeometry(4.3, .32, 12, 48), new T.MeshBasicMaterial({ color: hex(0xff4438) })); this.mark.rotation.y = Math.PI / 2; this.head.add(this.mark);
    /* rest directions of the hands */
    this.hand = {}; for (const q of ['L', 'R']) { const at = n => B[N[n + '.' + q]].at, w = at('wrist'), fd = at('finger3-1').clone().sub(w).normalize(); let pn = at('finger2-1').clone().sub(w).cross(at('finger5-1').clone().sub(w)).normalize(); if (q === 'L') pn.negate(); /* out of the palm */ if (pn.y > 0) pn.negate(); this.hand[q] = { fd, pn }; }
  }
  couch() {
    const m = (c, r, o) => new T.MeshStandardMaterial(Object.assign({ color: hex(c), roughness: r, envMapIntensity: .5 }, o)), G = this.bed = new T.Group(); this.s.add(G);
    const slab = (w, l, h, rad, mat) => { const s = new T.Shape(), a = w / 2 - rad, b = l / 2 - rad, q = 5; s.moveTo(-a, -b - rad + 1); s.lineTo(a, -b - rad + 1); s.absarc(a, -b, rad - 1, -Math.PI / 2, 0); s.lineTo(a + rad - 1, b); s.absarc(a, b, rad - 1, 0, Math.PI / 2); s.lineTo(-a, b + rad - 1); s.absarc(-a, b, rad - 1, Math.PI / 2, Math.PI); s.lineTo(-a - rad + 1, -b); s.absarc(-a, -b, rad - 1, Math.PI, 1.5 * Math.PI); const g = new T.ExtrudeGeometry(s, { depth: h - 2, bevelThickness: 1, bevelSize: 1, bevelSegments: q, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, -h + 1, 0); const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return o; };
    const pad = m(0x2f6f74, .62), paper = m(0xf3efe9, .95), steel = m(0xc9c4c8, .35, { metalness: .6 }), base = m(0xe9e3e3, .7);
    this.long = new T.Group(); this.wide = new T.Group(); G.add(this.long, this.wide);
    const make = (g, w, l) => { const p = slab(w, l, 9, 6, pad), s = slab(w * .8, l - 2, 2.02, 2, paper), u = slab(w - 8, l - 16, 5, 4, base); p.position.y = -.3; s.position.y = 0; u.position.y = -9.3; g.add(p, s, u); for (const x of [-1, 1]) for (const z of [-1, 1]) { const leg = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 52, 16), steel); leg.position.set(x * (w / 2 - 9), -40, z * (l / 2 - 22)); leg.castShadow = true; g.add(leg); } };
    make(this.long, 72, 160); make(this.wide, 72, 196);
    this.pillow = new T.Mesh(new T.SphereGeometry(1, 48, 32), m(0xffffff, .9)); { const p = this.pillow.geometry.attributes.position, f = (x, e) => Math.sign(x) * Math.abs(x) ** e; for (let i = 0; i < p.count; i++) { const x = f(p.getX(i), .42), z = f(p.getZ(i), .42); p.setXYZ(i, x, f(p.getY(i), .62) * (1 - .25 * Math.max(Math.abs(x), Math.abs(z)) ** 4), z); } this.pillow.geometry.computeVertexNormals(); } this.pillow.castShadow = this.pillow.receiveShadow = true; G.add(this.pillow);
    const fl = new T.Mesh(new T.CircleGeometry(900, 48), m(0x6d4a60, .95, { envMapIntensity: .15 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -66; fl.receiveShadow = true; this.s.add(fl);
  }
  /* ---------- posing ---------- */
  set(n, q) { const o = this.B[this.N[n]]; o.q.copy(q); if (o.p >= 0) { const p = this.B[o.p]; o.x.copy(o.off).applyQuaternion(p.q).add(p.x); } return o; }
  /* two-bone reach: wrist to a point, elbow toward a pole; the hand gets its own direction */
  reach(q, to, pole, fdir, palm, curl) {
    const B = this.B, N = this.N, at = n => B[N[n + '.' + q]], s = at('upperarm01').x, u0 = at('lowerarm01').at.clone().sub(at('upperarm01').at), f0 = at('wrist').at.clone().sub(at('lowerarm01').at), a = u0.length(), b = f0.length();
    const d = to.clone().sub(s), l = clamp(d.length(), Math.abs(a - b) + 3, (a + b) * .985); d.normalize(); const x = (a * a + l * l - b * b) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    const u = d.clone().multiplyScalar(x).addScaledVector(p, h), f = d.clone().multiplyScalar(l).sub(u), qu = map(u0, f0, u, f), qf = map(f0, u0, f, u), H = this.hand[q]; const qh = map(H.fd, H.pn, fdir, palm);
    this.set('upperarm01.' + q, qu); this.set('lowerarm01.' + q, qf);
    /* the wrist turns through the forearm, half of it before the hand */
    const rel = qh.clone().multiply(qf.clone().invert()), ax = f.clone().normalize(), t = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; let tw = 2 * Math.atan2(t, rel.w); if (tw > Math.PI) tw -= 2 * Math.PI; if (tw < -Math.PI) tw += 2 * Math.PI;
    this.set('lowerarm02.' + q, Q().setFromAxisAngle(ax, tw * .5).multiply(qf)); this.set('wrist.' + q, qh); const side = H.fd.clone().cross(H.pn).applyQuaternion(qh).normalize();
    for (const i of FINGERS) for (let j = 1, c = 0; j < 4; j++) { c += i === 1 ? curl * .25 : curl * [0, .75, 1, .8][j] * (1 + (i - 3) * .12); this.set(`finger${i}-${j}.${q}`, Q().setFromAxisAngle(side, c * D).multiply(qh)); }
  }
  pose(b, opt) {
    const p = b.p, edge = p.edge > .5, B = this.B, N = this.N, lieR = clamp(p.rec / 90, 0, 1), lieS = clamp(Math.abs(p.side) / 90, 0, 1), lie = Math.max(lieR, lieS), qm = m => Q().setFromRotationMatrix(new T.Matrix4().set(m[0][0], m[0][1], m[0][2], 0, m[1][0], m[1][1], m[1][2], 0, m[2][0], m[2][1], m[2][2], 0, 0, 0, 0, 1));
    const Tq = rz(clamp(p.side, -90, 90)).multiply(rx(-p.rec)).multiply(ry(-p.roll)), Hq = qm(b.head), bow = Math.min(0, p.rec);
    /* which way the front of the body faces while lying */
    const ang = edge ? 90 * Math.sign(p.side) * lieS : p.roll * lieR, sn = Math.sin(ang * D), cs = Math.cos(ang * D), low = sn > 0 ? 'R' : 'L', on = edge ? sm(.35, .9, lieS) : sm(.15, .95, Math.abs(sn)), pr = edge ? 0 : sm(.1, .9, -cs), up = 1 - sm(.1, .75, lie);
    this.B[0].x.set(0, 0, 0).sub(V(0, 0, 0)); const pq = bow ? rx(-bow * .45) : Tq; const R0 = B[0]; R0.q.copy(pq); R0.x.copy(R0.at).applyQuaternion(pq);
    const mix = (a, c, t) => a.clone().slerp(c, t); this.set('spine05', mix(pq, Tq, .35)); this.set('spine03', mix(pq, Tq, .75)); const ch = bow ? rx(-bow * 1.25) : Tq; this.set('spine01', ch);
    this.set('neck01', mix(ch, Hq, .28)); this.set('neck02', mix(ch, Hq, .62)); this.set('head', Hq);
    /* legs */
    const legS = sm(.3, 1, lieS), base = edge ? rz(90 * Math.sign(p.side) * legS) : rx(-90).multiply(ry(-p.roll));
    for (const q of ['L', 'R']) {
      const s = q === 'L' ? 1 : -1, bot = q === low; let hip, knee, foot, turn = 0, add = 1.5; const under = on * (1 - pr);
      if (edge) { hip = 88 + (38 - 88) * legS + (bot ? 0 : 8) * legS; knee = 86 + (72 - 86) * legS; foot = 22 * (.5 + .5 * lieS); turn = 0; add += (bot ? -4 : 17) * legS; }
      else { hip = under * (bot ? 22 : 44) + 3 * up; knee = under * (bot ? 38 : 74) + 5 * up + 3; foot = 22 + 38 * pr; turn = 13 * (1 - under) * (1 - pr); add += under * (bot ? -4 : 17); }
      const g = base.clone().multiply(ry(s * turn)); this.set('upperleg01.' + q, g.clone().multiply(rx(-hip)).multiply(rz(-s * add))); this.set('lowerleg01.' + q, g.clone().multiply(rx(-hip + knee)).multiply(rz(-s * add))); const fq = g.clone().multiply(rx(-hip + knee + foot)); this.set('foot.' + q, fq); this.set('toe1-1.' + q, fq); this.set('toe3-1.' + q, fq);
    }
    /* rest on the couch: the lowest point of trunk and thighs touches it */
    let y = 1e9, yl = 1e9; const v = V(0, 0, 0), a = V(0, 0, 0); for (const [x, w, leg] of this.probe) { a.set(0, 0, 0); for (const [i, k] of w) { v.copy(x).sub(B[i].at).applyQuaternion(B[i].q).add(B[i].x); a.addScaledVector(v, k); } if (edge && leg) yl = Math.min(yl, a.y); else y = Math.min(y, a.y); } if (edge) y += Math.min(0, yl - y) * sm(.45, .95, lieS); const lift = .9 - y; for (const o of B) o.x.y += lift; this.lift = lift;
    /* arms */
    const L = v => v.applyQuaternion(ch).add(B[N.spine01].x), C = B[N.spine01].at, ln = v => v.applyQuaternion(ch), w0 = up, w2 = (1 - up) * under2(on, pr), w3 = (1 - up) * pr, w1 = Math.max(0, 1 - w0 - w2 - w3);
    for (const q of ['L', 'R']) {
      const s = q === 'L' ? 1 : -1, bot = q === low, X = s * -(low === 'L' ? -1 : 1), to = V(0, 0, 0), po = V(0, 0, 0), fd = V(0, 0, 0), pa = V(0, 0, 0); let cu = 0; const add = (w, t, p, f, m, c) => { if (w < .001) return; to.addScaledVector(t, w); po.addScaledVector(p, w); fd.addScaledVector(f.normalize(), w); pa.addScaledVector(m.normalize(), w); cu += c * w; }, sl = low === 'L' ? 1 : -1;
      this.set('clavicle.' + q, ch.clone().multiply(rz(s * (w3 * 16)))); this.set('upperarm01.' + q, ch);
      { const h = B[N['upperleg01.' + q]], k = B[N['lowerleg01.' + q]], t = k.x.clone().sub(h.x).normalize(), t0 = h.x.clone().addScaledVector(t, edge ? 25 : 22); t0.y += edge ? 12.6 : 12.4; t0.x += s * 1; add(w0, t0, V(s * 1, -.1, -.75), t.clone().add(V(-s * .28, -.12, 0)), V(0, -1, 0).addScaledVector(t, .12), 5); }
      const rel = (x, y, z) => L(V(x, y, z).sub(C));
      add(w1, rel(s * 9.5, q === 'L' ? 15.5 : 8.5, 14.8), ln(V(s, -.35, -.25)), ln(V(-s, -.3, .05)), ln(V(0, .05, -1)), 14);
      if (bot) add(w2, rel(sl * 16, 11, 24), ln(V(sl * .5, .1, 1)), ln(V(-sl * .1, -1, -.12)), ln(V(sl, 0, 0)), 12);
      else add(w2, rel(sl * 12.5, 27, 31), ln(V(-sl * .9, -.6, .3)), ln(V(sl * .12, .85, .5)), ln(V(sl, 0, 0)), 8);
      add(w3, rel(s * 27, 60, 9), ln(V(s, -.6, -.1)), ln(V(-s * .15, 1, 0)), ln(V(0, 0, 1)), 10);
      if (Math.abs(to.x) < 34 || !edge) to.y = Math.max(to.y, w0 > .5 ? -99 : 3.4); this.reach(q, to, po, fd, pa, cu);
    }
    function under2(o, r) { return o * (1 - r); }
    for (const o of B) { o.b.matrixWorld.compose(o.x, o.q, ONE); }
    const h = B[N.head]; this.head.matrix.copy(h.b.matrixWorld).multiply(new T.Matrix4().makeTranslation(-h.at.x, -h.at.y, -h.at.z)).multiply(this.headAt); this.head.matrixWorldNeedsUpdate = true;
    /* couch: head end at the shoulders when the head has to hang, otherwise a full couch with a pillow */
    const hang = !!opt.hang, e = edge; this.long.visible = !e && hang; this.wide.visible = e || !hang; this.long.position.z = 34; this.wide.rotation.y = e ? Math.PI / 2 : 0; this.wide.position.set(0, 0, e ? -7 : 5);
    this.pillow.visible = !e && !hang; if (this.pillow.visible) { let m = 99; if (lieR > .97) { for (const i of this.scalp()) { v.fromArray(this.face.v0, i * 3).applyMatrix4(this.head.matrix); if (v.y < m) m = v.y; } this.pt = clamp(m + 1.2, 3, 30); } this.pn = this.pn === undefined ? 9 : this.pn + ((this.pt || 9) - this.pn) * (opt.snap ? 1 : .12); this.pillow.scale.set(27, this.pn / 2 + .6, 17); this.pillow.position.set(0, this.pn / 2 - .4, -74); }
  }
  scalp() { if (!this.sc) { this.sc = []; const P = this.face.v0; for (let i = 0; i < this.face.ns; i += 9) if (P[i * 3 + 1] > -8) this.sc.push(i); } return this.sc; }
  size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return false; if (w !== this.cw || h !== this.ch) { this.cw = w; this.ch = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (!this.held) this.key = ''; } return true; }
  /* swing round to the side the face is turned to, unless the viewer has taken over */
  follow(dt) {
    if (this.held || !this.az) return; const f = V(0, 0, 1).applyQuaternion(this.B[this.N.head].q), c = this.cam.position.clone().sub(this.ctl.target), l = Math.hypot(f.x, f.z), z = this.az; if (!z.edge && l > .45 && f.x * z.want < -.35) z.want = -z.want; const goal = z.edge ? z.m * -.21 : z.want * .92;
    z.now += clamp(goal - z.now, -dt * 1.5, dt * 1.5) * Math.min(1, .12 + Math.abs(goal - z.now) * 1.2); const r = Math.hypot(c.x, c.z); this.cam.position.set(Math.sin(z.now) * r, c.y, Math.cos(z.now) * r).add(V(this.ctl.target.x, this.ctl.target.y, this.ctl.target.z));
  }
  view(edge, m) { this.az = { edge, m, want: -m, now: edge ? m * -.21 : -m * .92 }; const a = this.cam.aspect, k = Math.max(1, (edge ? 1.6 : 1.85) / a) * (this.near || 1); this.ctl.target.set(edge ? 0 : 0, edge ? 25 : 32, edge ? 0 : 2); this.cam.position.set(...(edge ? [m * -70, 105, 330] : [m * -245, 150, 185]).map(x => x * k * (edge ? .98 : .93))).add(this.ctl.target); this.ctl.maxDistance = 520 * k; this.held = false; }
  draw(sim, o) {
    if (!sim.body || !this.size()) return; const edge = sim.body.p.edge > .5, key = o.id + o.side, snap = key !== this.key; if (snap) { this.key = key; this.view(edge, o.side === 'L' ? -1 : 1); }
    /* when nobody moves, only the eyes do: redraw less often */
    const p = sim.body.p, sig = [p.rec, p.side, p.roll, p.yaw, p.ext, ...this.cam.position.toArray().map(x => x.toFixed(1)), this.cw, this.ch, o.ear].join(); this.idle = sig === this.sig ? (this.idle || 0) + 1 : 0; this.sig = sig; if (this.idle > 90 && this.idle % 4) { this.ctl.update(); return; }
    this.pose(sim.body, { hang: o.hang, snap }); this.follow(o.dt || 0); this.ctl.update();
    for (const e of ['R', 'L']) { const a = this.eye[e], c = this.face.eye[e].o; a.o.position.copy(c.position); a.o.quaternion.copy(c.quaternion); }
    this.mark.visible = !!o.ear; if (o.ear) this.mark.position.set(o.ear === 'R' ? -8.4 : 8.4, -2.2, -9.5);
    this.s.updateMatrixWorld(true); for (const e of ['R', 'L']) { const a = this.eye[e]; a.m.uniforms2.uCam.value.copy(this.cam.position); a.o.worldToLocal(a.m.uniforms2.uCam.value); }
    this.hair.material.uniforms.uL.value.copy(this.sun.position).normalize().transformDirection(this.cam.matrixWorldInverse); this.r.render(this.s, this.cam);
  }
}
const ONE = V(1, 1, 1);
root.EyeBody = { Body };
})(this);

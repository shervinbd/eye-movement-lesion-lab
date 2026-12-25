/* Enlarged inner ear inside a see-through head: canals, cupula and moving crystals, turned with the patient. */
(function (root) {
'use strict';
const T = root.THREE, E = root.EyeEar, S = root.EyeSim, D = Math.PI / 180;
const V = a => new T.Vector3(a[0], a[1], a[2]), hex = c => new T.Color(c).convertSRGBToLinear();
const R = 10, TUBE = 1.35, NAMES = { posterior: 'Posterior canal', horizontal: 'Horizontal canal', anterior: 'Anterior canal' };
const COL = { posterior: 0xff8f6b, horizontal: 0x67d3cf, anterior: 0xc4a2ff };
const N = 26, CUP = 6;
/* centre of each ring, with the utricle at the origin: the open side of the ring faces the utricle */
const centre = (side, c) => { const C = E.CANAL[c], m = (C.to + C.from + 360) / 2, p = E.point(side, c, m); return p.map(x => -x * R * .86); };
const on = (side, c, phi, r) => { const o = centre(side, c), p = E.point(side, c, phi); return o.map((x, i) => x + p[i] * (r === undefined ? R : r)); };
class Lab {
  constructor() {
    const s = this.s = new T.Scene(); this.side = ''; this.labels = [];
    s.add(new T.HemisphereLight(0xffffff, 0x6b4358, .8)); this.key = new T.DirectionalLight(0xffffff, .6); s.add(this.key);
    this.turn = new T.Group(); s.add(this.turn);
    /* gravity arrow, fixed in the room */
    const g = this.grav = new T.Group(), m = new T.MeshBasicMaterial({ color: hex(0xffffff) }), a = new T.Mesh(new T.CylinderGeometry(.35, .35, 11, 10), m), b = new T.Mesh(new T.ConeGeometry(1.3, 3.2, 16), m); a.position.y = 1.6; b.position.y = -5.3; b.rotation.x = Math.PI; g.add(a, b); s.add(g);
    const r = []; let k = 5; for (let i = 0; i < N; i++) { k = (k * 16807) % 2147483647; const x = k / 2147483647; k = (k * 16807) % 2147483647; const y = k / 2147483647; k = (k * 16807) % 2147483647; r.push([x - .5, y - .5, k / 2147483647]); } this.rnd = r;
    this.cr = new T.InstancedMesh(new T.DodecahedronGeometry(.58), new T.MeshPhongMaterial({ color: hex(0xffffff), emissive: hex(0x8a8078), shininess: 60 }), N); this.cr.frustumCulled = false; this.turn.add(this.cr); this.cpos = r.map(() => new T.Vector3());
  }
  /* see-through head from the patient's face model */
  setHead(face) {
    if (this.head || !face.fg) return; const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: hex(0xffc9b0) } }, vertexShader: 'varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=1.-abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;varying float f;void main(){gl_FragColor=vec4(c,.05+.5*pow(f,2.2));}' });
    this.head = new T.Mesh(face.fg, mt); this.head.renderOrder = -1; this.head.scale.setScalar(2.4); this.eyeAt = face.eye; this.turn.add(this.head); this.side = '';
  }
  build(side, canal) {
    if (side === this.side && canal === this.canal) return; this.side = side; this.canal = canal; if (this.g) { this.turn.remove(this.g); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const g = this.g = new T.Group(); this.turn.add(g);
    if (this.head) { const c = this.eyeAt[side].c; this.head.position.set(-(c[0] * 1.5) * 2.4, -(c[1] - 1.2) * 2.4, -(c[2] - 7.6) * 2.4); }
    for (const c in E.CANAL) {
      const C = E.CANAL[c], act = c === canal, col = hex(COL[c]), mt = new T.MeshPhongMaterial({ color: col, emissive: col, emissiveIntensity: act ? .22 : .1, transparent: true, opacity: act ? .42 : canal ? .3 : .6, shininess: 90, side: T.DoubleSide, depthWrite: false });
      const pts = [[0, 0, 0]]; for (let a = C.from - 6; a <= C.to; a += 8) pts.push(on(side, c, a)); pts.push(on(side, c, C.to)); pts.push([0, 0, 0]);
      const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V), false, 'centripetal'), 120, act ? TUBE : TUBE * .72, 14), mt); o.renderOrder = 2; o.userData.name = NAMES[c]; g.add(o);
      const am = new T.Mesh(new T.SphereGeometry(act ? 2.5 : 1.8, 24, 18), mt); am.position.set(...on(side, c, C.from)); am.renderOrder = 2; am.userData.name = 'Ampulla, ' + NAMES[c].toLowerCase(); g.add(am);
    }
    const u = new T.Mesh(new T.SphereGeometry(3.4, 28, 20), new T.MeshPhongMaterial({ color: hex(0xd7b98a), transparent: true, opacity: .42, depthWrite: false })); u.scale.set(1, .8, 1.3); u.renderOrder = 2; u.userData.name = 'Utricle'; g.add(u); this.utr = u;
    this.cup = null; if (!canal) return;
    const C = E.CANAL[canal], cg = new T.CircleGeometry(1, 28), rg = new T.RingGeometry(0, 2.3, 28, 7); cg.dispose(); this.cup0 = rg.attributes.position.array.slice(); this.cup = new T.Mesh(rg, new T.MeshPhongMaterial({ color: hex(0xfff0c9), emissive: hex(0x6a5a30), side: T.DoubleSide })); this.cup.position.set(...on(side, canal, C.from)); this.cup.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), V(E.tangent(side, canal, C.from))); this.cup.userData.name = 'Cupula'; g.add(this.cup);
    /* arrow showing which way the fluid is pushed */
    const am = new T.MeshBasicMaterial({ color: hex(0xffffff) }); this.flow = new T.Group(); const mid = canal === 'horizontal' ? 100 : 95, arc = []; for (let i = 0; i <= 14; i++) arc.push(V(on(side, canal, mid - 26 + i * 52 / 14, R + 3.4))); const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arc), 24, .22, 7), am); this.flow.add(t); this.tip = new T.Mesh(new T.ConeGeometry(.85, 2.2, 14), am); this.flow.add(this.tip); this.ends = [mid - 28, mid + 28]; g.add(this.flow);
  }
  draw(ear, body, side, dt, cam) {
    const canal = ear ? ear.spec.canal : ''; this.build(ear ? ear.spec.side : side, canal); side = this.side;
    const h = body ? body.head : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; this.turn.quaternion.setFromRotationMatrix(new T.Matrix4().set(h[0][0], h[0][1], h[0][2], 0, h[1][0], h[1][1], h[1][2], 0, h[2][0], h[2][1], h[2][2], 0, 0, 0, 0, 1)); this.turn.updateMatrixWorld(true);
    this.key.position.copy(cam.position).add(new T.Vector3(10, 40, 0));
    const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0); this.grav.position.copy(right).multiplyScalar(this.hub ? -17 : -19).add(this.hub || new T.Vector3(0, 3, 0));
    this.cr.visible = !!ear; if (!ear) return; const dn = E.down(body), C = E.CANAL[canal], M = new T.Matrix4(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), snap = this.cs !== side + canal; this.cs = side + canal;
    for (let i = 0; i < N; i++) {
      const r = this.rnd[i]; let p;
      if (ear.gone) { const w = V(dn).multiplyScalar(2); p = [w.x + r[0] * 3, w.y + r[1] * 2.2, w.z + r[2] * 3 - 1.5]; }
      else if (ear.stuck) { const c = on(side, canal, C.from + 3.5 + r[2] * 3 + ear.q * .5), a = r[0] * 6.28, d = Math.sqrt(r[1] + .5) * 1.7, o = E.point(side, canal, C.from), n = E.G[side][canal].n; p = c.map((x, j) => x + (o[j] * Math.cos(a) + n[j] * Math.sin(a)) * d); }
      else { const a = Math.min(C.to + 4, Math.max(C.from + 4, ear.phi + r[0] * 15)), c = on(side, canal, a), t = E.tangent(side, canal, a), dt0 = dn[0] * t[0] + dn[1] * t[1] + dn[2] * t[2], w = dn.map((x, j) => x - t[j] * dt0), wl = Math.hypot(...w) || 1, f = .85 - r[2] * .55, s = r[1] * .9, n = [t[1] * w[2] - t[2] * w[1], t[2] * w[0] - t[0] * w[2], t[0] * w[1] - t[1] * w[0]]; p = c.map((x, j) => x + w[j] / wl * f + n[j] / wl * s); }
      this.cpos[i].lerp(V(p), snap ? 1 : 1 - Math.exp(-dt * 12)); q.set(r[0], r[1], r[2], 1).normalize(); M.compose(this.cpos[i], q, one); this.cr.setMatrixAt(i, M);
    }
    this.cr.instanceMatrix.needsUpdate = true;
    /* the cupula bends with the fluid */
    const P = this.cup.geometry.attributes.position, b = S.clamp(ear.q * .16, -2.4, 2.4); for (let i = 0; i < P.count; i++) { const x = this.cup0[i * 3], y = this.cup0[i * 3 + 1]; P.setZ(i, b * (1 - (x * x + y * y) / 5.29)); } P.needsUpdate = true; this.cup.geometry.computeVertexNormals();
    const fl = Math.abs(ear.q); this.flow.visible = fl > 1.2 && !ear.stuck; if (this.flow.visible) { const sg = ear.q > 0 ? 1 : -1, a = this.ends[sg > 0 ? 1 : 0]; this.tip.position.set(...on(side, canal, a, R + 3.4)); this.tip.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), V(E.tangent(side, canal, a)).multiplyScalar(sg)); }
  }
  /* middle of the affected canal, utricle included, in room coordinates */
  middle() { const C = E.CANAL[this.canal], c = new T.Vector3(); for (let i = 0; i <= 6; i++) c.add(V(on(this.side, this.canal, C.from + (C.to - C.from) * i / 6))); return this.turn.localToWorld(c.multiplyScalar(1 / 8)); }
  /* label anchors in room coordinates */
  tags(ear) {
    const w = p => { const v = this.turn.localToWorld(V(p)); return [v.x, v.y, v.z]; }, L = [], s = this.side; if (!this.g) return L; const c = this.canal;
    for (const k in E.CANAL) L.push([NAMES[k], w(on(s, k, k === 'horizontal' ? 75 : k === 'anterior' ? 70 : 140, R + 3)), k === c ? 'on ' + k : '']);
    if (c) { L.push([ear.gone ? 'Crystals, back in the utricle' : ear.stuck ? 'Crystals stuck to the cupula' : 'Crystals', (p => [p[0], p[1] - 6, p[2]])(w(this.cpos[0].toArray())), 'hit']); if (!ear.stuck) L.push(['Cupula', w(on(s, c, E.CANAL[c].from, R + 2)), '']); }
    if (!ear || !ear.gone) L.push(['Utricle', w([0, 0, 0]), '']); L.push(['Down', [this.grav.position.x, this.grav.position.y - 8, this.grav.position.z], '']); return L;
  }
}
root.EyeEarView = { Lab };
})(this);

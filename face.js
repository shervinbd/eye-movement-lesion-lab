/* The patient as the examiner sees them: a 3D head whose lids and eyes follow the simulation.
   Head shape and lid shapes: ICT FaceKit light model (MIT), a statistical face, not a real person. Units: about 1 cm. */
(function (root) {
'use strict';
const S = root.EyeSim, T = root.THREE, D = S.D;
const dec = (b, C) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new C(u.buffer); };
const unq = q => { const a = dec(q.d, Uint16Array), o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) o[i] = q.lo[i % 3] + a[i] / 65535 * (q.hi[i % 3] - q.lo[i % 3]); return o; };
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const PIVOT = [0, -5, -7];               /* where the head turns on the neck */
const SPAN = 52;                         /* degrees of gaze from the middle of the pane to its edge */

/* skin: light bleeds past the shadow edge, more in red, and creases glow slightly red */
function skinMat(o) {
  const m = new T.MeshPhysicalMaterial(Object.assign({ roughness: .52, metalness: 0, reflectivity: .38, clearcoat: .07, clearcoatRoughness: .45, envMapIntensity: .55 }, o));
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAo = ao;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAo;')
      .replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * irradiance * BRDF_Diffuse_Lambert( material.diffuseColor );',
        `float nl = dot( geometry.normal, directLight.direction ); vec3 wr = vec3( .42, .17, .10 );
         vec3 soft = clamp( ( vec3( nl ) + wr ) / ( 1. + wr ), 0., 1. ); soft *= soft * .35 + .65;
         reflectedLight.directDiffuse += soft * directLight.color * PI * BRDF_Diffuse_Lambert( material.diffuseColor );`))
      .replace('#include <aomap_fragment>', 'vec3 aoc = pow( vec3( clamp( vAo, .02, 1. ) ), vec3( .80, .96, 1. ) ); reflectedLight.indirectDiffuse *= aoc; reflectedLight.indirectSpecular *= vAo * vAo; reflectedLight.directDiffuse *= mix( vec3( 1. ), aoc, .55 ); reflectedLight.directSpecular *= mix( 1., vAo, .8 );');
  };
  return m;
}
/* front of the eyeball painted as a disc: whites, vessels */
function scleraTex() {
  const n = 1024, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let sd = 91; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#ddd0c8'; g.fillRect(0, 0, n, n); g.translate(n / 2, n / 2);
  for (const [x, w] of [[-1, .5], [1, .5]]) { const q = g.createRadialGradient(x * n * .48, 0, 10, x * n * .48, 0, n * w); q.addColorStop(0, 'rgba(214,140,122,.55)'); q.addColorStop(1, 'rgba(226,170,150,0)'); g.fillStyle = q; g.fillRect(-n / 2, -n / 2, n, n); }
  g.lineCap = 'round';
  const vein = (a, r, w, o, k) => { let x = Math.cos(a) * r, y = Math.sin(a) * r, d = a + Math.PI + (rn() - .5) * .5; for (let i = 0; i < 46; i++) { const l = 4 + rn() * 5; d += (rn() - .5) * .62; d += (Math.atan2(-y, -x) - d + 9.425) % 6.283 * .05 - .157; const u = x + Math.cos(d) * l, v = y + Math.sin(d) * l, R = Math.hypot(u, v); if (R < n * .118) return; g.strokeStyle = `rgba(${176 + rn() * 20},${48 + rn() * 22},${44 + rn() * 18},${o * Math.min(1, (R - n * .11) / (n * .12))})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); x = u; y = v; w *= .972; if (k && rn() < .09) vein(Math.atan2(y, x) + (rn() - .5) * .08, R, w * .62, o * .8, 0); } };
  for (let i = 0; i < 74; i++) { const side = i % 2 ? 0 : Math.PI, a = side + (rn() - .5) * 1.5 * (rn() < .75 ? 1 : 2); vein(a, n * (.36 + rn() * .14), 1.6 + rn() * 3.2, .26 + rn() * .4, 1); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
/* light grey-green iris, so pupil size is easy to read */
function irisTex() {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); let sd = 17; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R = n / 2;
  g.translate(R, R); const q = g.createRadialGradient(0, 0, R * .2, 0, 0, R); q.addColorStop(0, '#6b4d2b'); q.addColorStop(.32, '#6d6440'); q.addColorStop(.5, '#5f6d62'); q.addColorStop(.86, '#4c5f5f'); q.addColorStop(.97, '#2c3b40'); q.addColorStop(1, '#20292c'); g.fillStyle = q; g.fillRect(-R, -R, n, n);
  for (let i = 0; i < 1500; i++) { const a = rn() * 6.283, i0 = R * (.2 + rn() * .32), i1 = R * (.5 + rn() * .45), w = (rn() - .5) * .09, L = rn(); g.strokeStyle = L > .52 ? `hsla(${50 + rn() * 90},${8 + rn() * 16}%,${66 + rn() * 22}%,${.10 + rn() * .22})` : `hsla(${120 + rn() * 60},${18 + rn() * 14}%,${14 + rn() * 14}%,${.12 + rn() * .22})`; g.lineWidth = .7 + rn() * 1.5; g.beginPath(); g.moveTo(Math.cos(a) * i0, Math.sin(a) * i0); g.quadraticCurveTo(Math.cos(a + w) * (i0 + i1) / 2, Math.sin(a + w) * (i0 + i1) / 2, Math.cos(a + w * .4) * i1, Math.sin(a + w * .4) * i1); g.stroke(); }
  g.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * 6.283, r = R * (.46 + .035 * Math.sin(a * 9 + 1) + .025 * Math.sin(a * 23)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = 'rgba(214,190,130,.34)'; g.lineWidth = 9; g.stroke();
  for (let i = 0; i < 26; i++) { const a = rn() * 6.283, r = R * (.52 + rn() * .3); g.fillStyle = 'rgba(28,34,34,.34)'; g.beginPath(); g.ellipse(Math.cos(a) * r, Math.sin(a) * r, 8 + rn() * 9, 2 + rn() * 3, a, 0, 7); g.fill(); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
const LIMB = .405, IRIS_R = .605;        /* sine of the limbus angle; iris radius on the globe */
function eyeMat(tex, iris) {
  const m = new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: 1, clearcoatRoughness: .035, reflectivity: .4, envMapIntensity: .9 });
  m.uniforms2 = { uTex: { value: tex }, uIris: { value: iris }, uPupil: { value: .2 }, uCam: { value: new T.Vector3(0, 0, 40) }, uMark: { value: 0 }, uLid: { value: new T.Vector4(1, -1, 0, 0) }, uGaze: { value: new T.Matrix3() }, uRed: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.uniforms2);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL; uniform sampler2D uTex, uIris; uniform float uPupil, uMark, uRed; uniform vec3 uCam; uniform vec4 uLid; uniform mat3 uGaze; float gEyeAo;`)
      .replace('#include <map_fragment>', `
      vec3 d = normalize( vL ); float rs = length( d.xy ); vec3 view = normalize( vL - uCam );
      vec3 white = sRGBToLinear( texture2D( uTex, d.xy / ( 1. + max( d.z, -.2 ) ) * .5 + .5 ) ).rgb; white *= mix( vec3( 1. ), vec3( 1., .72, .68 ), uRed );
      vec3 bent = refract( view, d, 1. / 1.336 ); float pz = ${(1.5 * Math.sqrt(1 - LIMB * LIMB) - .02).toFixed(3)}; float k = ( pz - vL.z ) / min( bent.z, -.2 ); vec2 ip = ( vL + bent * max( k, 0. ) ).xy; float ir = length( ip ) / ${IRIS_R};
      float pr = uPupil / ${IRIS_R}; float rr = ir < pr ? 0. : mix( .3, 1., ( ir - pr ) / max( 1. - pr, .01 ) );
      vec3 col = sRGBToLinear( texture2D( uIris, normalize( ip + 1e-5 ) * rr * .495 + .5 ) ).rgb * 1.25; col *= smoothstep( 1.02, .86, ir ) * .8 + .2; col = mix( vec3( .004 ), col, smoothstep( pr - .02, pr + .03, ir ) );
      float lim = smoothstep( ${(LIMB + .022).toFixed(3)}, ${(LIMB - .03).toFixed(3)}, rs ) * step( 0., d.z ); white *= mix( 1., .62, smoothstep( ${(LIMB + .085).toFixed(3)}, ${LIMB}, rs ) );
      col = mix( white, col, lim );
      if ( uMark > .5 && d.z > 0. && abs( d.x ) < .022 && rs > .2 && rs < .82 ) col = vec3( .02, .72, .70 );
      vec3 h = uGaze * d; float ang = h.y; float up = uLid.x * ( 1. - h.x * h.x * .5 ), lo = uLid.y * ( 1. - h.x * h.x * .5 );
      gEyeAo = ( .30 + .70 * smoothstep( up + .03, up - .30, ang ) ) * ( .62 + .38 * smoothstep( lo - .02, lo + .14, ang ) ) * ( 1. - .45 * smoothstep( .55, .95, abs( h.x ) ) );
      col = mix( col, vec3( .52, .17, .13 ), .85 * smoothstep( .74, .86, h.x * uLid.z ) * step( 0., h.z ) ); diffuseColor.rgb = col;`)
      .replace('#include <aomap_fragment>', 'vec3 ea = pow( vec3( gEyeAo ), vec3( .8, 1., 1.05 ) ); reflectedLight.directDiffuse *= ea; reflectedLight.indirectDiffuse *= ea; reflectedLight.indirectSpecular *= gEyeAo;');
  };
  return m;
}
/* short cropped hair in layers over the scalp */
const HAIR_N = 20;
const hairMat = () => new T.ShaderMaterial({
  uniforms: { uL: { value: new T.Vector3(.4, .6, .7) }, uI: { value: 1 } }, side: T.DoubleSide,
  vertexShader: `attribute float layer, hair, ao; varying float vH, vC, vAo; varying vec3 vP, vN, vV, vT;
    void main() { float len = .80 * smoothstep( .05, .9, hair ); vec3 comb = vec3( .55 * sign( position.x + .8 ) * ( .35 + abs( position.x ) * .12 ), -.12 - .5 * smoothstep( 3., 8., abs( position.x ) ), .75 * smoothstep( 2., 7., position.y ) ); comb -= normal * dot( comb, normal );
      vec3 q = position + normal * len * layer * ( 1. - .30 * layer ) + comb * len * layer * layer * .85; vP = position + comb * layer * .12; vH = layer; vC = hair; vAo = ao; vN = normalMatrix * normal; vT = normalize( normalMatrix * ( normal * .5 + comb ) ); vec4 m = modelViewMatrix * vec4( q, 1. ); vV = -m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `varying float vH, vC, vAo; varying vec3 vP, vN, vV, vT; uniform vec3 uL; uniform float uI;
    float h3( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
    float ns( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f ); return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
    void main() { float n = ns( vP * vec3( 13., 13., 9. ) ) * .72 + ns( vP * 27. ) * .28; if ( n < .20 + .52 * vH + .45 * ( 1. - smoothstep( .0, .55, vC ) ) ) discard;
      vec3 T1 = normalize( vT ), V = normalize( vV ), H = normalize( uL + V ); float td = dot( T1, uL ), th = dot( T1, H ); float dif = sqrt( max( 0., 1. - td * td ) ) * ( .45 + .55 * max( 0., dot( normalize( vN ), uL ) + .25 ) ); float sp = pow( sqrt( max( 0., 1. - th * th ) ), 60. ) * max( 0., dot( normalize( vN ), uL ) + .2 );
      vec3 c = mix( vec3( .018, .011, .008 ), vec3( .040, .023, .015 ), h3( floor( vP * 13. ) ) ) * ( .25 + .75 * vH ); c = c * ( .55 + 2.1 * dif ) + vec3( .10, .075, .055 ) * sp * vH * .7; gl_FragColor = LinearTosRGB( vec4( c * uI * mix( .5, 1., vAo ), 1. ) ); }`
});

class Face {
  constructor(cv, d, skinUrl, bumpUrl) {
    this.cv = cv; this.time = 0; this.zoom = 'face'; this.w = {}; this.blink = 0; this.nextBlink = 3;
    const r = this.r = new T.WebGLRenderer({ canvas: cv, antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false;
    const s = this.s = new T.Scene(); this.cam = new T.PerspectiveCamera(17, 1, 5, 200); s.background = new T.Color(0x2a1622);
    this.head = new T.Group(); this.head.position.set(...PIVOT); this.in = new T.Group(); this.in.position.set(...PIVOT.map(x => -x)); this.head.add(this.in); s.add(this.head);
    /* soft window light, fill, and a rim from behind */
    this.key = new T.DirectionalLight(0xfff2e6, 1.02); this.key.position.set(-13, 15, 26); this.key.castShadow = true; const c = this.key.shadow; c.mapSize.set(1024, 1024); c.camera.left = -11; c.camera.right = 11; c.camera.top = 12; c.camera.bottom = -14; c.camera.near = 5; c.camera.far = 60; c.radius = 5; c.bias = -.0012; c.normalBias = .05; s.add(this.key, this.key.target);
    this.fill = new T.DirectionalLight(0xc9d8ff, .20); this.fill.position.set(20, 2, 18); s.add(this.fill); this.rim = new T.DirectionalLight(0xffd9c4, .55); this.rim.position.set(14, 12, -22); s.add(this.rim); this.amb = new T.HemisphereLight(0xfff0e8, 0x5a3a38, .16); s.add(this.amb);
    this.pen = new T.PointLight(0xfff4d8, 0, 60); this.pen.position.set(0, .4, 22); s.add(this.pen);
    s.environment = this.env(); this.load(d, skinUrl, bumpUrl); this.paddle = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, .16, 40), new T.MeshStandardMaterial({ color: 0x090706, roughness: .9, transparent: true, opacity: .82, envMapIntensity: .1 })); this.paddle.rotation.x = Math.PI / 2; const stick = new T.Mesh(new T.CylinderGeometry(.28, .28, 9, 12), this.paddle.material); stick.position.set(0, 0, 6.4); stick.rotation.x = Math.PI / 2; this.paddle.add(stick); this.paddle.visible = false; s.add(this.paddle);
  }
  env() {
    const s = new T.Scene(), box = (c, i, p, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.MeshBasicMaterial({ color: 0x4a4246, side: T.BackSide }))); box(0xfff4ea, 7, [-13, 15, 26], 9, 12); box(0xcfdcff, 1.6, [24, 3, 16], 10, 18); box(0xffffff, 1.2, [0, 34, 0], 30, 30); box(0x241a1c, 1, [0, -34, 0], 60, 60);
    const g = new T.PMREMGenerator(this.r), t = g.fromScene(s, .02).texture; g.dispose(); return t;
  }
  load(d, skinUrl, bumpUrl) {
    const v0 = this.v0 = unq(d.v), nv = v0.length / 3, uvq = dec(d.uv, Uint16Array), uv = new Float32Array(uvq.length); for (let i = 0; i < uv.length; i++) uv[i] = uvq[i] / 65535;
    const [nf, ns, nl, no] = d.n; this.ns = ns; const ao = new Float32Array(nv).fill(1), hr = new Float32Array(nv), col = new Float32Array(nv * 3).fill(1); dec(d.ao, Uint8Array).forEach((x, i) => { ao[i] = x / 255; }); dec(d.hair, Uint8Array).forEach((x, i) => { hr[i] = x / 255; }); dec(d.col, Uint8Array).forEach((x, i) => { col[nf * 3 + i] = lin(x / 255); });
    /* scalp under the hair is darker */
    for (let i = 0; i < ns; i++) { const k = 1 - .62 * hr[i]; for (let j = 0; j < 3; j++) col[i * 3 + j] *= k; }
    for (let i = no; i < nv; i++) if (uv[i * 2] > .49) { const t = uv[i * 2 + 1]; v0[i * 3 + 1] += .34 * t ** 1.6; v0[i * 3 + 2] -= .16 * t * t; } /* curl the upper lashes */
    const F = {}; for (const k in d.f) F[k] = dec(d.f[k], Uint16Array); this.F = F;
    this.pos = new T.BufferAttribute(new Float32Array(v0), 3); this.weld = dec(d.weld, Uint16Array); this.tri = new Uint16Array(F.face.length + F.head.length); this.tri.set(F.face); this.tri.set(F.head, F.face.length);
    this.n0 = this.normals(v0, this.tri, null); this.nor = new T.BufferAttribute(new Float32Array(this.n0), 3);
    const geo = ix => { const g = new T.BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', UV); g.setAttribute('ao', AO); g.setAttribute('color', COL); g.setIndex(new T.BufferAttribute(ix, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, -4, -5), 30); return g; };
    const UV = new T.BufferAttribute(uv, 2), AO = new T.BufferAttribute(ao, 1), COL = new T.BufferAttribute(col, 3), L = new T.TextureLoader(), map = L.load(skinUrl, () => { this.dirty = true; }), bump = L.load(bumpUrl, () => { this.dirty = true; }); map.encoding = T.sRGBEncoding; map.anisotropy = bump.anisotropy = 8;
    const add = (g, m, sh) => { const o = new T.Mesh(g, m); o.castShadow = !!sh; o.receiveShadow = true; this.in.add(o); return o; };
    const fg = geo(F.face), hg = geo(F.head); this.fg = fg; this.hg = hg;
    /* the back of the head borrows edge points from the textured face; give those the neighboring skin color instead of white */
    { const c2 = new Float32Array(col), done = new Uint8Array(nv); for (let i = nf; i < nv; i++) done[i] = 1; for (let n = 0; n < 6; n++) { const sum = {}; for (let i = 0; i < F.head.length; i += 3) for (const a of [0, 1, 2]) { const p = F.head[i + a]; if (done[p]) continue; for (const b of [1, 2]) { const q = F.head[i + (a + b) % 3]; if (!done[q]) continue; const s = sum[p] = sum[p] || [0, 0, 0, 0]; for (let j = 0; j < 3; j++) s[j] += c2[q * 3 + j]; s[3]++; } } for (const p in sum) { for (let j = 0; j < 3; j++) c2[p * 3 + j] = sum[p][j] / sum[p][3]; done[p] = 1; } } hg.setAttribute('color', new T.BufferAttribute(c2, 3)); }
    this.skin = add(fg, skinMat({ map, bumpMap: bump, bumpScale: .036, vertexColors: true }), 1); add(hg, skinMat({ vertexColors: true }), 1);
    /* eyes */
    this.eye = {}; const st = scleraTex(), it = irisTex(), R = this.R = d.eye.r - .012; const g = new T.SphereGeometry(1, 72, 72); g.rotateX(Math.PI / 2); const p = g.attributes.position, lim = Math.asin(LIMB);
    for (let i = 0; i < p.count; i++) { const q = new T.Vector3().fromBufferAttribute(p, i), a = Math.acos(S.clamp(q.z, -1, 1)); const b = a < lim * 1.12 ? .062 * (1 - (a / lim / 1.12) ** 2) ** 1.4 : 0; q.setLength(R + b); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals();
    for (const e of ['R', 'L']) { const m = eyeMat(st, it), o = new T.Mesh(g, m); o.position.set(...d.eye[e]); o.receiveShadow = true; this.in.add(o); this.eye[e] = { o, m, c: d.eye[e] }; }
    /* lashes */
    const lc = document.createElement('canvas'); lc.width = 1024; lc.height = 128; const c = lc.getContext('2d'); let sd = 5; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.lineCap = 'round';
    for (const [x0, n, w, len] of [[0, 30, 3.4, .50], [512, 50, 5, .86]]) for (let i = 0; i < n; i++) { const x = x0 + 14 + (i + rn() * .8) / n * 484, h = len * (.62 + .38 * rn()), b = (rn() - .5) * 24; for (let k = 0; k < 12; k++) { const a = k / 12, z = (k + 1) / 12; c.strokeStyle = `rgba(255,255,255,${.95 - .5 * a})`; c.lineWidth = w * (1 - .8 * a); c.beginPath(); c.moveTo(x + b * a * a, 128 - 124 * h * a); c.lineTo(x + b * z * z, 128 - 124 * h * z); c.stroke(); } }
    const lt = new T.CanvasTexture(lc); lt.flipY = true; this.lash = add(geo(F.lash), new T.MeshBasicMaterial({ color: 0x120a08, alphaMap: lt, transparent: true, side: T.DoubleSide, depthWrite: false })); this.lash.renderOrder = 4;
    /* brows as fine ribbons */
    const B = this.brow = dec(d.brow, Float32Array), nb = B.length / 11, SEG = 4, bp = new Float32Array(nb * (SEG + 1) * 2 * 3), bn = new Float32Array(bp.length), bi = []; let k = 0; const x = new T.Vector3(), dv = new T.Vector3(), nn = new T.Vector3(), sd2 = new T.Vector3();
    for (let i = 0; i < nb; i++) { const o = i * 11; dv.set(B[o + 3], B[o + 4], B[o + 5]); nn.set(B[o + 6], B[o + 7], B[o + 8]); sd2.crossVectors(dv, nn); const len = B[o + 9]; for (let j = 0; j <= SEG; j++) { const u = j / SEG, w = .0125 * (1 - .8 * u * u); x.set(B[o], B[o + 1], B[o + 2]).addScaledVector(dv, len * u).addScaledVector(nn, .012 + len * (.34 * u - .36 * u * u) * .7); x.y -= len * .1 * u * u; for (const q of [-1, 1]) { bp[k] = x.x + sd2.x * w * q; bp[k + 1] = x.y + sd2.y * w * q; bp[k + 2] = x.z + sd2.z * w * q; bn[k] = nn.x; bn[k + 1] = nn.y; bn[k + 2] = nn.z; k += 3; } if (j < SEG) { const a = (i * (SEG + 1) + j) * 2; bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
    const bg = new T.BufferGeometry(); this.bp0 = bp; bg.setAttribute('position', this.bpos = new T.BufferAttribute(new Float32Array(bp), 3)); bg.setAttribute('normal', new T.BufferAttribute(bn, 3)); bg.setIndex(bi); this.SEG = SEG; const bm = new T.Mesh(bg, new T.MeshStandardMaterial({ color: 0x160c08, roughness: .7, side: T.DoubleSide, envMapIntensity: .15 })); bm.frustumCulled = false; this.in.add(bm); this.browMesh = bm;
    /* scalp hair */
    const ht = []; for (let i = 0; i < this.tri.length; i += 3) if (hr[this.tri[i]] + hr[this.tri[i + 1]] + hr[this.tri[i + 2]] > .1) ht.push(this.tri[i], this.tri[i + 1], this.tri[i + 2]);
    const hb = new T.InstancedBufferGeometry(); hb.setAttribute('position', this.pos); hb.setAttribute('normal', this.nor); hb.setAttribute('ao', AO); hb.setAttribute('hair', new T.BufferAttribute(hr, 1)); hb.setIndex(ht); const ly = new Float32Array(HAIR_N); for (let i = 0; i < HAIR_N; i++) ly[i] = (i + .5) / HAIR_N; hb.setAttribute('layer', new T.InstancedBufferAttribute(ly, 1)); hb.instanceCount = HAIR_N; this.hair = new T.Mesh(hb, hairMat()); this.hair.frustumCulled = false; this.in.add(this.hair); this.hairTri = ht;
    /* lid and brow shapes */
    this.m = {}; const hit = new Uint8Array(nv); for (const k in d.m) { const q = d.m[k], ix = dec(q.i, Uint16Array), e = dec(q.d, Int16Array), a = new Float32Array(e.length); for (let i = 0; i < a.length; i++) a[i] = e[i] / 32767 * q.s; this.m[k] = { i: ix, d: a }; for (const j of ix) hit[j] = 1; }
    for (let i = 0; i < ns; i++) if (hit[i]) hit[this.weld[i]] = 1; for (let i = 0; i < ns; i++) if (hit[this.weld[i]]) hit[i] = 1;
    this.act = []; for (let i = 0; i < nv; i++) if (hit[i]) this.act.push(i); const at = []; for (let i = 0; i < this.tri.length; i += 3) if (hit[this.tri[i]] || hit[this.tri[i + 1]] || hit[this.tri[i + 2]]) at.push(this.tri[i], this.tri[i + 1], this.tri[i + 2]); this.actTri = new Uint16Array(at); this.hit = hit;
    /* how firmly each point rides on the globe: 1 at the lid edge, 0 beyond the orbit */
    this.ride = new Float32Array(nv); this.r0 = new Float32Array(nv); this.sideOf = new Int8Array(nv); for (const i of this.act) { const e = v0[i * 3] > 0 ? 'L' : 'R', c = d.eye[e], r = Math.hypot(v0[i * 3] - c[0], v0[i * 3 + 1] - c[1], v0[i * 3 + 2] - c[2]); this.r0[i] = r; this.sideOf[i] = e === 'L' ? 1 : -1; this.ride[i] = v0[i * 3 + 2] > c[2] - .3 ? S.clamp((2.7 - r) / .7, 0, 1) : 0; }
    for (const k in this.m) { const m = this.m[k]; m.r = new Float32Array(m.i.length); for (let j = 0; j < m.i.length; j++) { const i = m.i[j], c = d.eye[this.sideOf[i] > 0 ? 'L' : 'R']; m.r[j] = Math.hypot(v0[i * 3] + m.d[j * 3] - c[0], v0[i * 3 + 1] + m.d[j * 3 + 1] - c[1], v0[i * 3 + 2] + m.d[j * 3 + 2] - c[2]) - this.r0[i]; } }
    /* lid edge probes, for shading the eye under the lids */
    this.edge = {}; for (const e of ['R', 'L']) { const c = d.eye[e]; let u = -1, l = -1, bu = 9, bl = 9; for (let i = no; i < nv; i++) { const x = v0[i * 3] - c[0], y = v0[i * 3 + 1] - c[1], z = v0[i * 3 + 2] - c[2]; if (Math.abs(x) > .25 || Math.abs(y) > 1.2) continue; const r = Math.hypot(x, y, z) + Math.abs(x) * .3; if (y > 0 && r < bu) { bu = r; u = i; } if (y < 0 && r < bl) { bl = r; l = i; } } this.edge[e] = [u, l]; }
  }
  normals(v, tri, out) {
    const n = out || new Float32Array(v.length), W = this.weld, H = out ? this.hit : null; if (out) for (const i of this.act) if (i < this.ns) n[i * 3] = n[i * 3 + 1] = n[i * 3 + 2] = 0;
    for (let i = 0; i < tri.length; i += 3) { const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (const q of [tri[i], tri[i + 1], tri[i + 2]]) { if (H && !H[q]) continue; const j = W[q] * 3; n[j] += x; n[j + 1] += y; n[j + 2] += z; } }
    const fin = i => { const j = W[i] * 3; if (j === i * 3) { const l = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1; n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; } else { n[i * 3] = n[j]; n[i * 3 + 1] = n[j + 1]; n[i * 3 + 2] = n[j + 2]; } };
    if (out) { for (const i of this.act) if (i < this.ns) fin(i); } else for (let i = 0; i < this.ns; i++) fin(i); return n;
  }
  /* blend the lid shapes; near the globe a lid slides over it instead of cutting through */
  shape(w, push) {
    let ch = false; for (const k in this.m) if (Math.abs((w[k] || 0) - (this.w[k] || 0)) > .002) ch = true; for (const e of ['R', 'L']) if (Math.abs(push[e] - (this.w['p' + e] || 0)) > .003) ch = true; if (!ch && this.w.on) return; this.w = Object.assign({ on: 1, pR: push.R, pL: push.L }, w);
    const P = this.pos.array, v0 = this.v0; if (!this.dr) this.dr = new Float32Array(this.r0.length); const dr = this.dr; for (const i of this.act) { const j = i * 3; P[j] = v0[j]; P[j + 1] = v0[j + 1]; P[j + 2] = v0[j + 2]; dr[i] = 0; }
    for (const k in this.m) { const a = w[k]; if (!a) continue; const m = this.m[k]; for (let q = 0; q < m.i.length; q++) { const j = m.i[q] * 3; P[j] += m.d[q * 3] * a; P[j + 1] += m.d[q * 3 + 1] * a; P[j + 2] += m.d[q * 3 + 2] * a; dr[m.i[q]] += m.r[q] * a; } }
    for (const i of this.act) { const g = this.ride[i]; if (!g) continue; const e = this.sideOf[i] > 0 ? 'L' : 'R', c = this.eye[e].c, j = i * 3, x = P[j] - c[0], y = P[j + 1] - c[1], z = P[j + 2] - c[2], l = Math.hypot(x, y, z), want = Math.max(this.r0[i] + dr[i], this.R + .012), k = 1 + (want / l - 1) * g; P[j] = c[0] + x * k; P[j + 1] = c[1] + y * k; P[j + 2] = c[2] + z * k + push[e] * g * .85; }
    /* brows follow the skin */
    const B = this.brow, b = this.bpos.array, n = (this.SEG + 1) * 2; for (let i = 0; i < B.length / 11; i++) { const j = B[i * 11 + 10] * 3, dx = P[j] - v0[j], dy = P[j + 1] - v0[j + 1], dz = P[j + 2] - v0[j + 2]; for (let q = 0; q < n; q++) { const o = (i * n + q) * 3; b[o] = this.bp0[o] + dx; b[o + 1] = this.bp0[o + 1] + dy; b[o + 2] = this.bp0[o + 2] + dz; } }
    this.normals(P, this.actTri, this.nor.array); this.pos.needsUpdate = this.nor.needsUpdate = this.bpos.needsUpdate = true;
  }
  size() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w) return false; if (w !== this.cw || h !== this.ch) { this.cw = w; this.ch = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; } return true; }
  frame(lie) {
    const a = this.cam.aspect, eyes = lie || this.zoom === 'eyes', wide = eyes ? 12.6 : 19.5, tall = eyes ? 5 : 11.4, t = Math.tan(this.cam.fov * D / 2), dist = Math.max(wide / 2 / t / a, tall / 2 / t) + 2, y = eyes ? .1 : -.55; this.cam.position.set(0, y + (eyes ? 0 : .3), dist); this.cam.lookAt(0, y, 0); this.cam.updateProjectionMatrix();
  }
  draw(sim, o, dt) {
    if (!this.size()) return; this.time += dt; this.frame(!!sim.body); const H = sim.head, hr = S.toVec(H.yaw, H.pitch, H.roll + sim.p.roll), a = Math.hypot(...hr); this.head.quaternion.setFromAxisAngle(a > 1e-4 ? new T.Vector3(hr[0] / a, hr[1] / a, hr[2] / a) : new T.Vector3(0, 1, 0), a * D);
    /* an ordinary blink now and then */
    if (this.time > this.nextBlink) { this.b0 = this.time; this.nextBlink = this.time + 4.5 + (this.time * 7919 % 1) * 3.5; } const bt = (this.time - (this.b0 || -9)) / .19; const blink = o.lift || o.noBlink || sim.p.still || bt > 1 || bt < 0 ? 0 : Math.sin(Math.PI * bt) ** 1.3;
    const w = {}, push = {}; let br = 0;
    for (const e of ['R', 'L']) {
      const E = sim.eye[e], L = sim.lid(e), pt = o.lift ? 0 : L.pto, v = E.v, tight = Math.min(.42, E.back * .15), cl = Math.max(S.clamp(pt, 0, 1), blink, tight), k = 1 - cl;
      w['eyeBlink' + e] = cl; w['eyeLookDown' + e] = S.clamp(-v / 33, 0, 1.12) * k; w['eyeLookUp' + e] = S.clamp(v / 27, 0, 1.15) * k; const out = (e === 'R' ? 1 : -1) * E.h / 42; w['eyeLookOut' + e] = S.clamp(out, 0, 1.1) * k; w['eyeLookIn' + e] = S.clamp(-out, 0, 1.1) * k; w['eyeWide' + e] = (S.clamp(L.ret * 1.25, 0, 1.3) + (o.lift ? .55 : 0) + S.clamp((v - 18) / 40, 0, .4)) * k; br = Math.max(br, pt < .97 ? pt * .8 : .45); push[e] = Math.max(0, sim.p.prop[e] * .1 - E.back * .11);
      const y = this.eye[e], q = Math.hypot(...E.r); y.o.quaternion.setFromAxisAngle(q > 1e-4 ? new T.Vector3(E.r[0] / q, E.r[1] / q, E.r[2] / q) : new T.Vector3(0, 1, 0), q * D); y.o.position.set(y.c[0], y.c[1], y.c[2] + sim.p.prop[e] * .1 - E.back * .11); y.m.uniforms2.uPupil.value = sim.pupil[e] * .05 * 1.12; y.m.uniforms2.uMark.value = o.marks ? 1 : 0; y.m.uniforms2.uRed.value = Math.min(1, sim.p.prop[e] / 5);
    }
    for (const e of ['R', 'L']) { w['browInnerUp' + e] = br * .45; w['browOuterUp' + e] = br * .75; } this.shape(w, push);
    this.head.updateMatrixWorld(true); const P = this.pos.array; for (const e of ['R', 'L']) { const y = this.eye[e], u = y.m.uniforms2, c = y.o.position; u.uCam.value.copy(this.cam.position); y.o.worldToLocal(u.uCam.value); u.uGaze.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(y.o.quaternion)); const f = i => { const j = this.edge[e][i] * 3; return (P[j + 1] - c.y) / Math.hypot(P[j] - c.x, P[j + 1] - c.y, P[j + 2] - c.z); }; u.uLid.value.set(f(0), f(1), e === 'R' ? 1 : -1, 0); }
    this.paddle.visible = !!sim.cover; if (sim.cover) { const q = this.head.localToWorld(new T.Vector3(...this.eye[sim.cover].c).sub(new T.Vector3(...PIVOT))); this.paddle.position.set(q.x * .93, q.y * .93, Math.max(5.6, q.z + 5)); }
    const dk = sim.dark ? .42 : 1; this.key.intensity = 1.02 * dk; this.amb.intensity = .16 * dk; this.fill.intensity = .2 * dk; this.rim.intensity = .55 * dk; this.r.toneMappingExposure = .92 * (sim.dark ? .72 : 1); this.pen.intensity = sim.light ? .8 : 0; this.hair.material.uniforms.uI.value = dk * 1.1; this.hair.material.uniforms.uL.value.copy(this.key.position).normalize().transformDirection(this.cam.matrixWorldInverse);
    const r = this.r, W = this.cw, Hh = this.ch; r.setScissorTest(false); r.setViewport(0, 0, W, Hh); r.clear(); r.render(this.s, this.cam);
  }
}
/* target position on the pane, in pixels from its middle, and back */
const dotAt = (cv, h, v) => { const k = cv.clientWidth / 2 / SPAN, q = cv.clientHeight / 2 / 40; return [cv.clientWidth / 2 - h * k * .96, cv.clientHeight / 2 - v * q * .92]; };
function toTarget(cv, x, y) { const w = cv.clientWidth, h = cv.clientHeight; return { h: S.clamp(-(x - w / 2) / (w / 2) * SPAN / .96, -48, 48), v: S.clamp(-(y - h / 2) / (h / 2) * 40 / .92, -36, 30) }; }

/* rolling eye position record */
class Trace {
  constructor(cv) { this.cv = cv; this.clear(); }
  clear() { this.d = []; this.t = 0; }
  push(dt, s) { this.t += dt; if (this.d.length && this.t - this.d[this.d.length - 1].t < .008) return; this.d.push({ t: this.t, R: [s.pos.R.h, s.pos.R.v, s.pos.R.t], L: [s.pos.L.h, s.pos.L.v, s.pos.L.t], g: [s.target.h - s.head.yaw, s.target.v - s.head.pitch] }); while (this.d[0].t < this.t - 8) this.d.shift(); }
  draw(tor) {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); const rows = tor ? 3 : 2, rh = h / rows, x0 = 58, X = t => x0 + (w - x0 - 6) * (1 - (this.t - t) / 8);
    const small = rh < 40; g.font = (small ? 11 : 13) + 'px "Schibsted Grotesk", system-ui, sans-serif'; g.lineJoin = 'round';
    for (let r = 0; r < rows; r++) {
      const mid = rh * (r + .5), sc = rh * .46 / [52, 42, 14][r];
      const line = (f, c, wd, dash) => { g.strokeStyle = c; g.lineWidth = wd; g.setLineDash(dash || []); g.beginPath(); this.d.forEach((q, i) => { const y = mid - S.clamp(f(q), -54, 54) * sc; i ? g.lineTo(X(q.t), y) : g.moveTo(X(q.t), y); }); g.stroke(); g.setLineDash([]); };
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x0, mid); g.lineTo(w - 6, mid); g.stroke();
      if (r) { g.strokeStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(0, rh * r); g.lineTo(w, rh * r); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.82)'; g.textBaseline = 'middle'; g.fillText(['Right', 'Up', 'Roll R'][r], 6, rh * r + (small ? 9 : 13)); g.fillText(['Left', 'Down', 'Roll L'][r], 6, rh * (r + 1) - (small ? 8 : 12));
      if (r < 2) line(q => q.g[r], 'rgba(255,255,255,.42)', 1, [2, 4]);
      line(q => q.L[r], '#5cb8ff', 2.4); line(q => q.R[r], '#ffb067', 1.7);
    }
  }
}
root.EyeFace = { Face, dotAt, toTarget, Trace, kit: { unq, dec, lin, skinMat, eyeMat, hairMat } };
})(this);

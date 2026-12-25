/* Eye movement simulation.
   Angles in degrees. h > 0: patient's right. v > 0: up. t > 0: upper pole of the eye toward patient's right.
   Two layers: (1) central commands (saccades, pursuit, vestibular, gaze holding, vergence) for both eyes,
   (2) a mechanical plant per eye in which six muscles balance against the orbit.
   Weak nerves only change muscle strength in layer 2; the misalignment then follows from the mechanics. */
(function (root) {
'use strict';
const EAR = typeof module !== 'undefined' ? require('./ear.js') : root.EyeEar;
const MUS = ['LR', 'MR', 'SR', 'IR', 'SO', 'IO'];
/* Insertion and effective origin (mm; lateral, up, forward) after the Miller & Robinson 1984 geometry. */
const GEO = {
  LR: { i: [10.08, 0, 6.5], o: [-13, 0.6, -34] },   MR: { i: [-9.65, 0, 8.84], o: [-17, 0.6, -30] },
  SR: { i: [0, 10.48, 7.63], o: [-16, 3.8, -31.8] }, IR: { i: [0, -10.24, 8.02], o: [-16, -2.4, -31.7] },
  SO: { i: [2.9, 11.05, -4.41], o: [-15.27, 12.25, 8.24] }, IO: { i: [8.7, 0, -7.18], o: [-11.1, -15.46, 11.34] }
};
const TONE = { LR: 12, MR: 12, SR: 10, IR: 10, SO: 8, IO: 8 };
/* How far each pulling direction turns with the eye (recti are held by pulleys, so less than the obliques). */
const FOLLOW = { LR: .5, MR: .5, SR: .75, IR: .75, SO: 1, IO: 1 };
const D = Math.PI / 180;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
/* rotate p by rotation vector r (degrees) */
function rot(p, r, k) {
  k = k === undefined ? 1 : k;
  const a = Math.hypot(r[0], r[1], r[2]) * D * k; if (a < 1e-7) return p.slice();
  const n = unit(r), c = Math.cos(a), s = Math.sin(a), x = cross(n, p), q = dot(n, p) * (1 - c);
  return [p[0] * c + x[0] * s + n[0] * q, p[1] * c + x[1] * s + n[1] * q, p[2] * c + x[2] * s + n[2] * q];
}
/* scene axes: X = patient's left, Y = up, Z = forward. The right eye's lateral side is -X. */
function geometry(eye) {
  const s = eye === 'R' ? -1 : 1, g = {};
  for (const m of MUS) g[m] = { i: [GEO[m].i[0] * s, GEO[m].i[1], GEO[m].i[2]], o: [GEO[m].o[0] * s, GEO[m].o[1], GEO[m].o[2]] };
  return g;
}
const G = { R: geometry('R'), L: geometry('L') };
const axisOf = (eye, m, r) => unit(cross(rot(G[eye][m].i, r, FOLLOW[m]), G[eye][m].o));
const force = (d, b) => d + Math.sqrt(d * d + b * b);
const REST = {};
for (const e of ['R', 'L']) { const t = [0, 0, 0]; for (const m of MUS) { const u = axisOf(e, m, [0, 0, 0]); for (let k = 0; k < 3; k++) t[k] += TONE[m] * u[k]; } REST[e] = t; }
function solve3(A, b) {
  const [a, c, d] = A, det = dot(a, cross(c, d)); if (Math.abs(det) < 1e-9) return [0, 0, 0];
  const C = [cross(c, d), cross(d, a), cross(a, c)];
  return [0, 1, 2].map(k => (b[0] * C[0][k] + b[1] * C[1][k] + b[2] * C[2][k]) / det);
}
function newton(fn, x, n) {
  for (let it = 0; it < n; it++) {
    const f = fn(x); if (Math.hypot(...f) < .01) break;
    const J = [[], [], []], h = .05;
    for (let k = 0; k < 3; k++) { const y = x.slice(); y[k] += h; const g = fn(y); for (let i = 0; i < 3; i++) J[i][k] = (g[i] - f[i]) / h; }
    const s = solve3(J, f), l = Math.min(1, 14 / (Math.hypot(...s) || 1));
    x = x.map((v, k) => v - s[k] * l);
  }
  return x;
}
const torque = (eye, r, F) => { const t = [-REST[eye][0] - r[0], -REST[eye][1] - r[1], -REST[eye][2] - r[2]]; for (const m of MUS) { const u = axisOf(eye, m, r); for (let k = 0; k < 3; k++) t[k] += F[m] * u[k]; } return t; };
const forces = d => ({ LR: force(d[0], TONE.LR), MR: force(-d[0], TONE.MR), SR: force(d[1], TONE.SR), IR: force(-d[1], TONE.IR), SO: force(d[2], TONE.SO), IO: force(-d[2], TONE.IO) });
/* innervation a healthy eye would need to sit at r */
const innervate = (eye, r, d0) => newton(d => torque(eye, r, forces(d)), d0 || [0, 0, 0], 8);
/* where an eye with the given strengths settles for innervation d */
function settle(eye, d, W, r0) {
  const F = forces(d), out = {};
  for (const m of MUS) out[m] = F[m] * W.mus[m];
  if (W.duane) out.LR += W.duane * .6 * F.MR;
  const r = newton(r => {
    const t = torque(eye, r, out);
    for (const m in W.res) { const u = axisOf(eye, m, r), st = -dot(r, u) - W.res[m].slack; if (st > 0) for (let k = 0; k < 3; k++) t[k] += W.res[m].k * st * u[k]; }
    return t;
  }, r0 || [0, 0, 0], 8);
  return { r, F: out };
}
const toVec = (h, v, t) => [-v, -h, t];
/* gaze direction (h, v) and torsion (relative to Listing's plane) from a rotation vector */
function toAngles(r) { const z = rot([0, 0, 1], r); return { h: -Math.asin(z[0]) / D, v: Math.asin(z[1]) / D, t: r[2] }; }
/* rotation vector that points the eye at h, v with torsion t */
function pointing(h, v, t) {
  const x = -Math.sin(h * D), y = Math.sin(v * D), z = Math.sqrt(Math.max(.05, 1 - x * x - y * y));
  const ax = unit([-y, x, 0]), a = Math.acos(Math.min(1, z)) / D;
  return a < 1e-4 ? [0, 0, t] : [ax[0] * a, ax[1] * a, t];
}

/* ---------- healthy parameters and helpers ---------- */
const dirs = x => ({ R: x, L: x, U: x, D: x });
const eyeP = () => ({ mus: { LR: 1, MR: 1, SR: 1, IR: 1, SO: 1, IO: 1 }, res: {}, duane: 0 });
function healthy() {
  return {
    R: eyeP(), L: eyeP(), pto: { R: 0, L: 0 }, ret: { R: 0, L: 0 }, prop: { R: 0, L: 0 },
    pup: { R: { base: 4, light: 1, near: 1 }, L: { base: 4, light: 1, near: 1 } },
    sac: dirs(50), pur: dirs(50), vor: dirs(50), sg: dirs(1), sv: dirs(1), lat: dirs(0), pg: dirs(.96), vg: dirs(1),
    tau: { h: 60, v: 60 }, leak: 0, bias: { h: 0, v: 0, t: 0 }, alex: 0, pull: 0, periph: 0, pan: 0, dbn: 0,
    ino: { R: 0, L: 0 }, off: { R: { h: 0, v: 0, t: 0 }, L: { h: 0, v: 0, t: 0 } }, ver: 0, vergain: 1, roll: 0,
    osc: '', oscA: 0, swj: 0, crn: 0, seesaw: 0, veer: 0, fatigue: 0, fix: 'L', bob: 0, bobA: 0, still: 0, ear: null
  };
}
/* the same lesion on the other side */
function mirror(p) {
  const q = JSON.parse(JSON.stringify(p)), sw = o => { const a = o.R; o.R = o.L; o.L = a; };
  const a = q.R; q.R = q.L; q.L = a;
  for (const k of ['pto', 'ret', 'prop', 'pup', 'ino', 'off', 'sac', 'pur', 'vor', 'sg', 'sv', 'lat', 'pg', 'vg']) sw(q[k]);
  for (const e of ['R', 'L']) { q.off[e].h *= -1; q.off[e].t *= -1; }
  for (const k of ['h', 't']) q.bias[k] *= -1;
  q.leak *= -1; q.pull *= -1; q.seesaw *= -1; q.veer *= -1; q.roll *= -1; q.fix = q.fix === 'R' ? 'L' : 'R'; if (q.ear) q.ear.side = q.ear.side === 'R' ? 'L' : 'R';
  return q;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mj = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (10 - 15 * x + 6 * x * x);
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* the four bobbing types: 1 fast down, slow up; 2 slow down, fast up; 3 fast up, slow down; 4 slow up, fast down */
function bobbing(k, t) { const f = k % 2 ? (t < .4 ? 0 : t < .52 ? mj((t - .4) / .12) : t < 1.0 ? 1 : 1 - mj((t - 1.0) / 2.4)) : (t < .3 ? 0 : t < 2.3 ? mj((t - .3) / 2) : t < 3.3 ? 1 : 1 - mj((t - 3.3) / .12)); return k > 2 ? f : -f; }
class Sim {
  constructor(params, seed) { this.rand = rng(seed || 7); this.t = 0; this.set(params || healthy()); }
  set(p) {
    this.p = p; this.c = { h: 0, v: 0, t: 0 }; this.ver = 0; this.sac = null; this.wait = 0; this.tries = 0; this.lastErr = 99;
    this.target = { h: 0, v: 0, near: 0, vh: 0, vv: 0 }; this.head = { yaw: 0, pitch: 0, roll: 0 }; this.vel = { yaw: 0, pitch: 0 };
    this.cover = ''; this.light = 0; this.dark = false; this.fixing = p.fix; this.fat = 0; this.tq = null;
    this.cmd = { R: { h: 0, v: 0, t: 0 }, L: { h: 0, v: 0, t: 0 } };
    this.eye = {}; this.d = { R: [0, 0, 0], L: [0, 0, 0] }; this.sw = { o: 0, next: 1, until: 0 }; this.cr = 0; this.crNext = 0; this.crn = 0;
    this.pupil = { R: p.pup.R.base, L: p.pup.L.base }; this.ab = { R: 0, L: 0 }; this.roll = 0;
    for (const e of ['R', 'L']) this.eye[e] = { r: [0, 0, 0], h: 0, v: 0, t: 0, F: forces([0, 0, 0]), back: 0 };
    this.c.h = clamp(0, -p.sac.L, 50); this.c.h = clamp(this.c.h, -50, p.sac.R); this.c.v = clamp(0, -50, p.sac.U); this.body = null; this.ear = p.ear && EAR ? new EAR.Ear(p.ear) : null; this.ev = null; this.plant();
  }
  covers(e) { return this.cover === e; }
  /* one integration step; dt in seconds */
  step(dt) {
    const p = this.p, c = this.c, T = this.target, H = this.head; this.t += dt;
    const fix = this.cover === 'R' ? 'L' : this.cover === 'L' ? 'R' : p.fix; if (fix !== this.fixing) { this.fixing = fix; this.wait = .18; this.tries = 0; }
    /* vergence */
    const vt = T.near * 9 * p.vergain; this.ver += (vt - this.ver) * Math.min(1, dt / .16);
    /* 1. vestibulo-ocular reflex */
    const vy = this.vel.yaw, vp = this.vel.pitch;
    if (vy) c.h = this.lim(c.h - vy * dt * (vy > 0 ? p.vg.R : p.vg.L), c.h, 'vor', 'h');
    if (vp) c.v = this.lim(c.v - vp * dt * (vp > 0 ? p.vg.U : p.vg.D), c.v, 'vor', 'v');
    /* 2. pursuit */
    if (T.vh && !this.dark) c.h = this.lim(c.h + T.vh * dt * (T.vh > 0 ? p.pg.R : p.pg.L), c.h, 'pur', 'h');
    if (T.vv && !this.dark) c.v = this.lim(c.v + T.vv * dt * (T.vv > 0 ? p.pg.U : p.pg.D), c.v, 'pur', 'v');
    /* 3. gaze holding (leak) and spontaneous slow phases */
    if (this.ear) this.ev = this.ear.step(dt, this.body);
    const B = this.slow(), th = p.leak && c.h * p.leak < 0 ? 60 : p.tau.h; /* leak: gaze holding fails on one side only */ c.h += (B.h - c.h / th) * dt; c.v += (B.v - c.v / p.tau.v) * dt; c.t += B.t * dt;
    /* a one-sided loss of gaze drive lets the eyes sink back toward the stronger side */
    if (!vy && !vp) { const l = p.sac; if (l.L < 0 && c.h < -l.L) c.h += 14 * dt; if (l.R < 0 && c.h > l.R) c.h -= 14 * dt; if (l.U < 0 && c.v > l.U) c.v -= 14 * dt; }
    /* 4. saccades and quick phases */
    if (!p.still) this.saccade(dt, T, H, fix); /* no voluntary saccades in coma */
    if (this.tq) { this.tq.x += dt / .05; c.t = this.tq.a * (1 - mj(this.tq.x)); if (this.tq.x >= 1) this.tq = null; }
    else if (Math.abs(c.t) > 3) this.tq = { a: c.t, x: 0 };
    c.h = clamp(c.h, -51, 51); c.v = clamp(c.v, -44, 42);
    /* 5. head tilt and counter-roll */
    this.roll += (-(H.roll) * .16 - this.roll) * Math.min(1, dt / .25);
    this.extras(dt, T);
    /* fatigue with sustained upgaze or effort */
    if (p.fatigue) { const load = c.v > 8 ? 1 : (Math.hypot(c.h, c.v) > 15 ? .35 : 0); this.fat = clamp(this.fat + dt * (load ? load / 9 : -1 / 7), 0, 1); }
    this.plant(dt); this.pupils(dt, T);
  }
  /* keep a slow movement inside the range left to that system, without snapping an eye already outside it back in */
  lim(x, prev, sys, ax) { const l = this.p[sys], hi = ax === 'h' ? l.R : l.U, lo = -(ax === 'h' ? l.L : l.D); return x > prev ? Math.min(x, Math.max(prev, hi)) : Math.max(x, Math.min(prev, lo)); }
  slow() {
    const p = this.p, c = this.c, b = { h: p.bias.h, v: p.bias.v, t: p.bias.t };
    if (p.pan) b.h = p.pan * Math.sin(2 * Math.PI * this.t / 40);
    if (p.alex) for (const k of ['h', 'v']) if (b[k]) b[k] *= clamp(1 - Math.sign(b[k]) * c[k] * p.alex, .1, 3); /* stronger when looking toward the quick phase */
    if (p.pull && b.h) b.h *= clamp(1 - c.h / p.pull, -1.2, 2.6) * (this.dark ? 1.9 : 1); /* a pull toward one eye position: drift stops there, reverses beyond it, and is faster without fixation */
    if (this.ev) { const k = this.dark ? 1.15 : 1; b.h += this.ev.h * k; b.v += this.ev.v * k; b.t += this.ev.t * k; }
    if (p.dbn) b.v = p.dbn * (1 + Math.abs(c.h) / 14) * (c.v < -5 ? 1.5 : c.v > 12 ? .5 : 1);
    if (p.periph) { const k = this.dark ? 1.7 : .75; b.h *= k; b.v *= k; b.t *= k; }
    return b;
  }
  saccade(dt, T, H, fix) {
    const p = this.p, c = this.c, s = this.sac;
    if (s) {
      s.t += dt; const a = mj(s.t / s.dh), b = mj(s.t / s.dv);
      c.h += s.h * (a - s.ph); c.v += s.v * (b - s.pv); s.ph = a; s.pv = b;
      if (s.t >= s.dh && s.t >= s.dv) { this.sac = null; this.wait = this.p.osc ? .12 : .13 + this.rand() * .06; }
      return;
    }
    /* what the fixing eye still has to cover to be on target */
    const tv = T.near * 9 * (fix === 'R' ? -1 : 1), E = this.pos ? this.pos[fix] : { h: 0, v: 0 };
    let gh = c.h + (T.h + tv - H.yaw - E.h), gv = c.v + (T.v - H.pitch - E.v);
    if (this.dark) { gh = p.pull ? c.h : clamp(c.h, -4, 4) * .2; gv = clamp(c.v, -4, 4) * .2; }
    const l = p.sac;
    gh = clamp(gh, Math.min(-l.L, gh < c.h ? c.h : 99), Math.max(l.R, gh > c.h ? c.h : -99)); gv = clamp(gv, Math.min(-l.D, gv < c.v ? c.v : 99), Math.max(l.U, gv > c.v ? c.v : -99));
    if (-l.L > l.R) gh = (l.R - l.L) / 2;
    gh = clamp(gh, -50, 50); gv = clamp(gv, -40, 40);
    let eh = gh - c.h, ev = gv - c.v; const err = Math.hypot(eh, ev), moving = T.vh || T.vv || this.vel.yaw || this.vel.pitch;
    const drift = p.bias.h || p.bias.v || p.pan || p.dbn || p.tau.h < 20 || (this.ev && Math.hypot(this.ev.h, this.ev.v, this.ev.t) > 1), thr = moving ? 2.2 : this.dark ? 3.5 : this.ev && drift && !p.bias.h ? 3.6 : drift ? 1.7 : .8;
    if (err < thr) { this.wait = Math.max(this.wait, .1); if (err < .8) this.tries = 0; this.pend = 0; return; }
    if (this.tries > 4 && err > this.lastErr * .85 && !drift) { return; }
    if (!this.pend) { this.pend = 1; const big = err > 5 && !moving; this.wait = (big ? .19 : .11) + (Math.abs(eh) > Math.abs(ev) ? (eh > 0 ? p.lat.R : p.lat.L) : (ev > 0 ? p.lat.U : p.lat.D)) * (big ? 1 : .4); }
    this.wait -= dt; if (this.wait > 0) return;
    this.pend = 0; this.tries++; this.lastErr = err;
    const kh = eh > 0 ? 'R' : 'L', kv = ev > 0 ? 'U' : 'D', small = err < 3, j = 1 + (p.jit || 0) * (this.rand() - .5);
    let ah = eh * (small ? 1 : p.sg[kh]) * j, av = ev * (small ? 1 : p.sg[kv]) * j;
    if (p.veer && Math.abs(ev) > 6) ah += p.veer * Math.abs(av);
    this.sac = { h: ah, v: av, t: 0, ph: 0, pv: 0, dh: Math.max(.02, (.021 + .0022 * Math.abs(ah)) / p.sv[kh]), dv: Math.max(.02, (.021 + .0022 * Math.abs(av)) / p.sv[kv]) };
  }
  extras(dt, T) {
    const p = this.p, t = this.t, o = this.o = { h: 0, v: 0, t: 0 };
    const w = f => 2 * Math.PI * f * t;
    if (p.osc === 'flutter') { const on = (t % 1.5) < .55 ? 1 : 0; o.h = on * p.oscA * Math.sin(w(11)); }
    if (p.osc === 'opso') { const e = .55 + .45 * Math.sin(w(.7)); o.h = p.oscA * e * Math.sin(w(9.3)); o.v = p.oscA * .9 * (.6 + .4 * Math.sin(w(.43) + 1)) * Math.sin(w(8.1) + 1.2); o.t = p.oscA * .5 * Math.sin(w(7.2)); }
    if (p.osc === 'pend') { const a = p.oscA * (.8 + .3 * Math.sin(w(.31)) + .2 * Math.sin(w(.77))); o.v = a * Math.sin(w(2) + .8 * Math.sin(w(.4))); o.t = .8 * a * Math.sin(w(2.1) + 1); o.h = .25 * a * Math.sin(w(1.7)); }
    if (p.swj) { const s = this.sw; if (t > s.next) { s.dir = this.rand() < .5 ? -1 : 1; s.until = t + .22; s.next = t + .5 + this.rand() * 1.1; } const goal = t < s.until ? s.dir * p.swj : 0; s.o += clamp(goal - s.o, -90 * dt, 90 * dt); o.h += s.o; }
    if (p.bob) o.v = p.bobA * bobbing(p.bob, t % 4.2);
    /* convergence-retraction bursts when upgaze is attempted */
    if (p.crn) { const up = T.v - this.head.pitch > 6; if (up && t > this.crNext) { this.cr = 1; this.crNext = t + .55 + this.rand() * .2; } if (this.cr > 0) { this.crn += dt / .045 * 7 * p.crn; if (this.crn >= 7 * p.crn) this.cr = 0; } else this.crn *= Math.exp(-dt / .13); }
    this.saw = p.seesaw ? ((t % .62) < .54 ? (t % .62) / .54 : 1 - ((t % .62) - .54) / .08) - .5 : 0;
  }
  plant(dt) {
    const p = this.p, c = this.c, o = this.o || { h: 0, v: 0, t: 0 }; this.pos = {};
    for (const e of ['R', 'L']) {
      const s = e === 'R' ? 1 : -1; /* s*h > 0 means abduction */
      let h = c.h + o.h, v = c.v + o.v + p.off[e].v, t = c.t + o.t + this.roll + p.off[e].t;
      const other = e === 'R' ? 'L' : 'R';
      if (p.ino[e] && s * h < 0) { /* adduction command carried by the MLF: limited and slowed */
        const want = Math.max(s * h, -(50 + (3 - 50) * p.ino[e])) * s, k = this.cmd[e].ino === undefined ? h : this.cmd[e].ino, toward = s * (want - k) < 0;
        h = dt ? k + (want - k) * Math.min(1, dt / (toward ? .02 + .16 * p.ino[e] : .012)) : want;
      }
      this.cmd[e].ino = h;
      if (p.ino[other] && s * c.h > 9) { this.ab[e] = this.ab[e] + (dt || 0) * 7; if (this.ab[e] > 2.8) this.ab[e] = -.2; h -= s * Math.max(0, this.ab[e]) * p.ino[other]; } else this.ab[e] = 0;
      h += p.off[e].h - s * (this.ver + p.ver + this.crn);
      if (p.seesaw) { v += (e === 'R' ? 1 : -1) * p.seesaw * this.saw; t -= p.seesaw * this.saw * 1.2; }
      const W = { mus: Object.assign({}, p[e].mus), res: p[e].res, duane: p[e].duane };
      if (p.fatigue) for (const m of MUS) W.mus[m] = clamp(W.mus[m] * (1 - .75 * p.fatigue * this.fat), .05, 1);
      const want = pointing(h, v, t); this.d[e] = innervate(e, want, this.d[e]);
      const S = settle(e, this.d[e], W, this.eye[e].r); let r = S.r;
      const a = Math.hypot(...r); if (!(a < 60)) r = r.map(x => (x || 0) * 60 / (a || 1));
      if (dt) { const k = Math.min(1, dt / .008); r = r.map((x, i) => this.eye[e].r[i] + (x - this.eye[e].r[i]) * k); }
      const g = toAngles(r); this.eye[e] = { r, h: g.h, v: g.v, t: g.t, F: S.F, back: (p[e].duane ? clamp((Math.min(S.F.LR, S.F.MR) - 8) / 14, 0, 1) * 2.4 : 0) + this.crn * .28 };
      this.pos[e] = g;
    }
    if (dt === undefined) this.seen = true;
  }
  pupils(dt, T) {
    for (const e of ['R', 'L']) { const q = this.p.pup[e]; let g = q.base; g -= (this.light ? 1.9 * q.light : 0) + (T.near ? 1.3 * q.near : 0); if (this.dark) g += .8 * q.light; this.pupil[e] += (clamp(g, 1.4, 8) - this.pupil[e]) * Math.min(1, dt / .3); }
  }
  lid(e) { const p = this.p; return { pto: clamp(p.pto[e] + (p.fatigue ? .42 * p.fatigue * this.fat : 0), 0, 1), ret: p.ret[e] }; }
}
/* static alignment: both eyes for a gaze command, no dynamics. Used for the nine-position chart and the tests. */
function chart(p, h, v, opt) {
  const s = new Sim(p, 3); s.cover = (opt && opt.cover) || ''; s.head.roll = (opt && opt.roll) || 0; s.target.h = h; s.target.v = v; s.target.near = (opt && opt.near) || 0;
  const q = Object.assign({}, p); s.p = q; q.osc = ''; q.bob = 0; q.swj = 0; q.crn = 0; q.seesaw = 0; q.bias = { h: 0, v: 0, t: 0 }; q.pan = 0; q.dbn = 0; q.tau = { h: 60, v: 60 };
  for (let i = 0; i < 260; i++) s.step(.008);
  return { R: s.eye.R, L: s.eye.L, s };
}
const API = { MUS, GEO, G, Sim, healthy, mirror, chart, mul: EAR && EAR.mul, rot, toVec, pointing, clamp, axisOf, D };
if (typeof module !== 'undefined') module.exports = API; else root.EyeSim = API;
})(this);

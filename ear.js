/* Semicircular canals, loose crystals and head positions.
   Crystals slide along each canal under gravity; the fluid they push bends the cupula and drives the eyes around that canal's axis.
   Nothing here is scripted per test: the nystagmus, its reversal and the effect of a maneuver follow from canal direction and head position.
   Axes as in sim.js: X patient's left, Y up, Z forward. */
(function (root) {
'use strict';
const D = Math.PI / 180;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(x => x / n); }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mul = (M, p) => [dot(M[0], p), dot(M[1], p), dot(M[2], p)], mm = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const Rx = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [[1, 0, 0], [0, c, -s], [0, s, c]]; }, Ry = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; }, Rz = a => { const c = Math.cos(a * D), s = Math.sin(a * D); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };

/* Plane of each right canal: mean normals from CT of 44 labyrinths (Della Santina 2005), signed so that the angle grows from the cupula to the exit.
   from: cupula, to: opening into the utricle (degrees around the canal). excite: which flow excites the nerve (+1 away from the cupula). */
const CANAL = {
  posterior: { n: [.663, -.269, -.690], ref: [0, -1, 0], at: 0, from: -32, to: 206, rest: 2, excite: 1 },
  horizontal: { n: [-.038, -.940, .321], ref: [0, 0, 1], at: 0, from: -20, to: 214, rest: 165, excite: -1 },
  anterior: { n: [-.784, -.175, -.586], ref: [0, 1, 0], at: 90, from: -26, to: 206, rest: -18, excite: 1 }
};
const G = { R: {}, L: {} };
for (const c in CANAL) {
  const q = CANAL[c], n = unit(q.n), k = dot(q.ref, n), a = unit(q.ref.map((x, i) => x - k * n[i])), b = cross(n, a); /* a sits at angle q.at, b 90 degrees further */
  const c0 = Math.cos(q.at * D), s0 = Math.sin(q.at * D), e0 = a.map((x, i) => x * c0 - b[i] * s0), e1 = a.map((x, i) => x * s0 + b[i] * c0);
  G.R[c] = { n, e0, e1 }; const f = v => [-v[0], v[1], v[2]]; G.L[c] = { n: [n[0], -n[1], -n[2]], e0: f(e0), e1: f(e1) };
}
const point = (side, c, phi) => { const g = G[side][c], a = Math.cos(phi * D), b = Math.sin(phi * D); return g.e0.map((x, i) => x * a + g.e1[i] * b); };
const tangent = (side, c, phi) => { const g = G[side][c], a = -Math.sin(phi * D), b = Math.cos(phi * D); return g.e0.map((x, i) => x * a + g.e1[i] * b); };
const DOWN = [0, -1, 0], down = body => body ? [0, 1, 2].map(j => -body.head[1][j]) : DOWN; /* gravity seen from inside the head */

class Ear {
  /* spec: {side, canal, stuck}: stuck = crystals attached to the cupula */
  constructor(spec) { this.spec = spec; this.reset(); }
  reset() { const s = this.spec; this.q = 0; this.v = 0; this.hold = 0; this.held = 0; this.dir = 0; this.stuck = !!s.stuck; this.gone = false; this.phi = s.stuck ? CANAL[s.canal].from : CANAL[s.canal].rest; }
  step(dt, body) {
    const s = this.spec, C = CANAL[s.canal], g = down(body); let drive = 0;
    if (this.gone) this.v = 0;
    else if (this.stuck) { const f = dot(g, tangent(s.side, s.canal, C.from)), dir = Math.abs(f) < .16 ? 0 : Math.sign(f); this.v = 0;
      /* builds, then fades slowly while the position is held; run about six times faster than in patients */
      if (dir !== this.dir) { this.dir = dir; this.held = 0; } this.held += dt; drive = dir ? 17 * f * (1 - Math.exp(-this.held / 2)) * (.4 + .6 * Math.exp(-this.held / 14)) : 0; }
    else {
      const f = dot(g, tangent(s.side, s.canal, this.phi)); let go = 0;
      if (Math.abs(f) > .09) { this.hold += dt; if (this.hold > .9 || Math.abs(this.v) > 1) go = 24 * f; } else this.hold = 0;
      this.v += (go - this.v) * Math.min(1, dt / .7); this.phi += this.v * dt;
      if (this.phi < C.from + 6) { this.phi = C.from + 6; this.v = Math.max(0, this.v); }
      if (this.phi >= C.to) { if (this.treating) this.gone = true; else this.phi = C.to - 1; this.v = 0; }
      drive = this.v;
    }
    this.q += (drive - this.q) * Math.min(1, dt / .55);
    const w = this.q * (this.q * C.excite > 0 ? 1.05 : .55) * (s.amp === undefined ? 1 : s.amp), n = G[s.side][s.canal].n;
    /* the eyes are carried around the canal axis in the direction of the fluid */
    return { h: -n[1] * w, v: -n[0] * w, t: n[2] * w };
  }
  /* before a new test the crystals have settled back; those already cleared or freed stay so */
  settle() { if (this.gone || this.stuck) return; this.phi = CANAL[this.spec.canal].rest; this.v = this.q = this.hold = 0; }
  loosen() { if (this.stuck) { this.stuck = false; this.hold = 0; this.phi = CANAL[this.spec.canal].from + 45; } }
}

/* ---------- positions ---------- rec: leaning back; side: lying sideways from sitting (right +); roll: turning the body when lying (right +);
   yaw: head turned on the trunk (right +); ext: head tipped back (+) or chin down (-); edge: sitting on the side of the couch */
const SIT = { rec: 0, side: 0, roll: 0, yaw: 0, ext: 0, edge: 0 };
function body(p) {
  const trunk = mm(mm(Rz(p.side), Rx(-p.rec)), Ry(-p.roll)), head = mm(trunk, mm(Rx(-p.ext), Ry(-p.yaw)));
  return { p, trunk, head, edge: p.edge, lie: clamp(Math.max(Math.abs(p.side), p.rec) / 90, 0, 1), lean: p.side };
}
/* Programs for the RIGHT ear; mir() makes the left version. Each step: seconds held here, seconds in the clinic, words, position */
const st = (hold, clinic, say, p, o) => Object.assign({ hold, clinic, say, p: Object.assign({}, SIT, p) }, o);
const PROG = {
  dh: { name: 'Dix-Hallpike', hang: 1, kind: 'test', steps: [
    st(1.6, '', 'Sitting, head turned 45° to the right', { yaw: 45 }),
    st(13, 'up to 60 s', 'Lying back, right ear down, neck extended 20°. Watch the eyes', { rec: 90, yaw: 45, ext: 20 }),
    st(9, '', 'Sitting up again. Look for reversal', { yaw: 45 })] },
  roll: { name: 'Supine roll test', kind: 'test', both: 1, steps: [
    st(4, '', 'Lying on the back, head raised 30°', { rec: 90, ext: -30 }),
    st(12, 'up to 60 s', 'Head turned to the right side', { rec: 90, ext: -20, yaw: 70, roll: 20 }),
    st(5, '', 'Back to the middle', { rec: 90, ext: -30 }),
    st(12, 'up to 60 s', 'Head turned to the left side', { rec: 90, ext: -20, yaw: -70, roll: -20 }),
    st(3, '', 'Back to the middle', { rec: 90, ext: -30 })] },
  hang: { name: 'Straight head hanging', hang: 1, kind: 'test', both: 1, steps: [
    st(1.6, '', 'Sitting, looking ahead', {}),
    st(13, 'up to 60 s', 'Lying back with the head hanging 35° below the couch', { rec: 90, ext: 35 }),
    st(8, '', 'Sitting up again', {})] },
  bow: { name: 'Bow and lean', kind: 'test', both: 1, steps: [
    st(1.6, '', 'Sitting, looking ahead', { edge: 1 }),
    st(11, 'up to 60 s', 'Bowing: head bent forward', { rec: -30, ext: -60, edge: 1 }),
    st(11, 'up to 60 s', 'Leaning: head tipped back', { rec: 5, ext: 45, edge: 1 }),
    st(3, '', 'Upright', { edge: 1 })] },
  epley: { name: 'Epley', hang: 1, kind: 'treat', canal: 'posterior', steps: [
    st(2, '', 'Sitting, head turned 45° to the right', { yaw: 45 }),
    st(10, '30 to 60 s', 'Lying back, right ear down, neck extended 20°', { rec: 90, yaw: 45, ext: 20 }),
    st(10, '30 to 60 s', 'Head turned 90° to the left, still extended', { rec: 90, yaw: -45, ext: 20 }),
    st(10, '30 to 60 s', 'Rolled onto the left side, nose pointing to the floor', { rec: 90, roll: -90, yaw: -45, ext: 5 }),
    st(7, '', 'Sitting up, chin tucked', { yaw: -45, ext: -25 }),
    st(3, '', 'Head straight', {})] },
  semont: { name: 'Semont', kind: 'treat', canal: 'posterior', steps: [
    st(2, '', 'Sitting on the edge, head turned 45° to the left', { edge: 1, yaw: -45 }),
    st(10, '1 to 2 min', 'Quickly onto the right side, nose up', { edge: 1, side: 100, yaw: -45 }, { fast: 1 }),
    st(12, '1 to 2 min', 'In one swing onto the left side, nose down', { edge: 1, side: -105, yaw: -45 }, { fast: 1 }),
    st(7, '', 'Slowly sitting up', { edge: 1, yaw: -20, ext: -15 }),
    st(3, '', 'Head straight', { edge: 1 })] },
  lempert: { name: 'Barbecue roll (Lempert)', kind: 'treat', canal: 'horizontal', steps: [
    st(3, '', 'Lying on the back, head raised a little', { rec: 90, ext: -25 }),
    st(8, '30 to 60 s', 'Onto the left side, the healthy ear down', { rec: 90, ext: -15, roll: -90 }),
    st(8, '30 to 60 s', 'On to face down', { rec: 90, ext: -15, roll: -180 }),
    st(8, '30 to 60 s', 'On to the right side again', { rec: 90, ext: -15, roll: -270 }),
    st(4, '', 'Sitting up', { roll: -360, ext: -10 })] },
  gufoni: { name: 'Gufoni, healthy side down', kind: 'treat', canal: 'horizontal', steps: [
    st(2, '', 'Sitting on the edge, looking ahead', { edge: 1 }),
    st(9, '1 to 2 min', 'Quickly onto the left side, the healthy ear', { edge: 1, side: -92 }, { fast: 1 }),
    st(10, '2 min', 'Head turned 45° so the nose points down', { edge: 1, side: -92, yaw: -50 }, { fast: 1 }),
    st(5, '', 'Sitting up', { edge: 1, yaw: -25, ext: -10 }),
    st(2, '', 'Head straight', { edge: 1 })] },
  gufonia: { name: 'Gufoni, affected side down', kind: 'treat', canal: 'horizontal', steps: [
    st(2, '', 'Sitting on the edge, looking ahead', { edge: 1 }),
    st(9, '1 to 2 min', 'Quickly onto the right side, the affected ear', { edge: 1, side: 92 }, { fast: 1, loosen: 1 }),
    st(10, '2 min', 'Head turned 45° so the nose points up', { edge: 1, side: 92, yaw: -50 }, { fast: 1 }),
    st(5, '', 'Sitting up', { edge: 1 }),
    st(2, '', 'Head straight', { edge: 1 })] },
  shake: { name: 'Head shaking', kind: 'treat', canal: 'horizontal', both: 1, steps: [
    st(2, '', 'Sitting, chin down 30°', { edge: 1, ext: -30 }),
    st(5, '15 s', 'Head shaken side to side', { edge: 1, ext: -30 }, { shake: 1, loosen: 1 }),
    st(5, '', 'Upright', { edge: 1 })] },
  yacovino: { name: 'Yacovino (deep head hanging)', hang: 1, kind: 'treat', canal: 'anterior', both: 1, steps: [
    st(2, '', 'Sitting, looking ahead', {}),
    st(12, '30 s', 'Lying back, head hanging 30° or more', { rec: 90, ext: 38 }),
    st(12, '30 s', 'Still lying, chin brought to the chest', { rec: 90, ext: -45 }),
    st(8, '', 'Sitting up, chin down', { ext: -30 }),
    st(3, '', 'Head straight', {})] }
};
const flipWords = s => { const m = { right: 'left', left: 'right' }; return s.replace(/\b(?:right|left)\b/g, w => m[w]); };
const mir = p => Object.assign({}, p, { side: -p.side, roll: -p.roll, yaw: -p.yaw });
const ease = x => x * x * (3 - 2 * x);
/* where a program is at time t */
function at(id, side, t) {
  const P = PROG[id], L = side === 'L' && !P.both; let a = 0, prev = P.steps[0].p;
  for (let i = 0; i < P.steps.length; i++) {
    const s = P.steps[i], mv = i ? (s.fast ? .8 : 1.7) : 0, end = a + mv + s.hold;
    if (t < end || i === P.steps.length - 1) {
      const x = mv ? clamp((t - a) / mv, 0, 1) : 1, e = ease(x), p = {}; for (const k in s.p) p[k] = k === 'edge' ? s.p[k] : prev[k] + (s.p[k] - prev[k]) * e;
      if (s.shake && x >= 1) p.yaw += 24 * Math.sin((t - a - mv) * 2 * Math.PI * 2.4);
      return { i, n: P.steps.length, say: L ? flipWords(s.say) : s.say, clinic: s.clinic, left: Math.max(0, end - t), body: body(L ? mir(p) : p), done: t >= end, loosen: !!s.loosen && x >= 1, moving: x < 1 };
    }
    a = end; prev = s.p;
  }
}
const length = id => PROG[id].steps.reduce((s, q, i) => s + q.hold + (i ? (q.fast ? .8 : 1.7) : 0), 0);
const stepsOf = (id, side) => PROG[id].steps.map(s => ({ say: side === 'L' && !PROG[id].both ? flipWords(s.say) : s.say, clinic: s.clinic }));
/* when the move into step i begins */
const startOf = (id, i) => { let a = 0; for (let k = 0; k < i; k++) { const s = PROG[id].steps[k]; a += s.hold + (k ? (s.fast ? .8 : 1.7) : 0); } return a; };
/* the eye movement each step should bring out, taken from the same crystals that the animation uses: peak eye velocity during the step, given as the direction of the quick phase */
function expected(spec, id, side, loose) {
  const e = new Ear(spec), out = PROG[id].steps.map(() => ({ m: 0, h: 0, v: 0, t: 0 })), T = length(id); e.treating = true; if (loose) { e.loosen(); e.settle(); }
  for (let t = 0; t < T; t += .01) { const a = at(id, side, t); if (a.loosen) e.loosen(); const w = e.step(.01, a.body), m = Math.hypot(w.h, w.v, w.t), o = out[a.i]; if (m > o.m) { o.m = m; o.h = -w.h; o.v = -w.v; o.t = -w.t; } }
  if (!PROG[id].steps[0].p.rec) out[0].m = 0; /* sitting at the start: only the crystals settling */
  return out;
}
/* in words, as named in the clinic: small components are left out */
function beatWords(o) {
  if (o.m < 2.5) return 'No nystagmus'; const big = x => Math.abs(x) > .36 * o.m, w = [];
  if (big(o.v)) w.push(o.v > 0 ? 'upbeat' : 'downbeat'); if (big(o.h)) w.push(o.h > 0 ? 'beats right' : 'beats left'); if (big(o.t)) w.push(`top of the eyes beats toward the ${o.t > 0 ? 'right' : 'left'} ear`);
  const s = w.join(', '); return (o.m < 6 ? 'Weak: ' + s : s[0].toUpperCase() + s.slice(1));
}
const API = { expected, beatWords, startOf, CANAL, G, Ear, PROG, at, length, stepsOf, body, SIT, point, tangent, down, mul, mm };
if (typeof module !== 'undefined') module.exports = API; else root.EyeEar = API;
})(this);

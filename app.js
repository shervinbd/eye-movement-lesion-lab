/* Page behaviour: lesion list, bedside tests, explanation, quiz. */
{
const S = EyeSim, Q = EyeLesions, F = EyeFace, B = EyeEar, $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const st = { id: 'cn6', side: 'R', k: 1, form: 0, exam: 'hsac', dark: false, marks: false, lift: false, slow: false, pause: false, cmp: false, quiz: null, view: 'nerves', tab: 'move', play: '', loc: '', hints: null };
const sim = new S.Sim(S.healthy(), 11), norm = new S.Sim(S.healthy(), 4), trace = new F.Trace($('trace'));
let scene = null, les = null, et = 0, face = null;

/* ---------- bedside tests: each sets target and head for time t and returns what the examiner is doing ---------- */
const still = s => { s.head.yaw = s.head.pitch = s.head.roll = 0; s.vel.yaw = s.vel.pitch = 0; s.target.near = 0; s.target.vh = s.target.vv = 0; s.cover = ''; s.light = 0; s.body = null; };
const seq = (t, list, d) => list[Math.floor(t / d) % list.length];
const NINE = [[0, 0, 'Straight ahead'], [45, 0, 'Full right'], [36, 22, 'Up and right'], [0, 25, 'Up'], [-36, 22, 'Up and left'], [-45, 0, 'Full left'], [-36, -26, 'Down and left'], [0, -29, 'Down'], [36, -26, 'Down and right']];
const tri = (t, a, v) => { const p = 4 * a / v, u = (t + p / 4) % p; return u < p / 2 ? [-a + v * u, v] : [3 * a - v * u, -v]; };
const EX = {
  fix: ['Look straight ahead', (s) => { s.target.h = s.target.v = 0; return 'Look straight ahead'; }],
  hsac: ['Saccades, side to side', (s, t) => { const h = seq(t, [45, 0, -45, 0], 1.9); s.target.h = h; s.target.v = 0; return h > 0 ? "Look all the way to the patient's right" : h < 0 ? "Look all the way to the patient's left" : 'Back to the middle'; }],
  vsac: ['Saccades, up and down', (s, t) => { const v = seq(t, [24, -28], 2.4); s.target.v = v; s.target.h = 0; return v > 0 ? 'Look up' : 'Look down'; }],
  hpur: ['Pursuit, side to side', (s, t) => { const [x, v] = tri(t, 44, 22); s.target.h = x; s.target.vh = v; s.target.v = 0; return v > 0 ? "Following to the patient's right" : "Following to the patient's left"; }],
  vpur: ['Pursuit, up and down', (s, t) => { const [x, v] = tri(t, 23, 14); s.target.v = x; s.target.vv = v; s.target.h = 0; return v > 0 ? 'Following up' : 'Following down'; }],
  gaze: ['Nine positions', (s, t) => { const q = seq(t, NINE, 1.9); s.target.h = q[0]; s.target.v = q[1]; return q[2]; }],
  near: ['Near target', (s, t) => { const n = (t % 5) > 2; s.target.h = 0; s.target.v = 0; s.target.near = n ? 1 : 0; return n ? 'Target close to the nose' : 'Target far away'; }],
  hit: ['Head impulse', (s, t) => { const c = t % 6.4, d = c < 3.2 ? 1 : -1, u = c % 3.2; s.target.h = s.target.v = 0; let y = 0, v = 0; if (u > .7 && u < .82) { v = 14 / .12; y = v * (u - .7); } else if (u >= .82 && u < 2) y = 14; else if (u >= 2 && u < 2.6) { v = -14 / .6; y = 14 + v * (u - 2); } s.head.yaw = d * y; s.vel.yaw = d * v; return u < .7 ? 'Keep looking at the target' : u < 2 ? (d > 0 ? "Quick turn to the patient's right" : "Quick turn to the patient's left") : 'Slowly back to center'; }],
  doll: ['Turn head slowly', (s, t) => { const w = 2 * Math.PI / 7; s.target.h = s.target.v = 0; s.head.yaw = 36 * Math.sin(w * t); s.vel.yaw = 36 * w * Math.cos(w * t); return s.head.yaw > 0 ? "Head turned to the patient's right: eyes should go left" : "Head turned to the patient's left: eyes should go right"; }],
  dollv: ['Nod head slowly', (s, t) => { const w = 2 * Math.PI / 7; s.target.h = s.target.v = 0; s.head.pitch = -19 * Math.sin(w * t); s.vel.pitch = -19 * w * Math.cos(w * t); return s.head.pitch < 0 ? 'Chin down: eyes should go up' : 'Chin up: eyes should go down'; }],
  tilt: ['Tilt head', (s, t) => { const c = t % 9, r = c < 1 ? 0 : c < 4.5 ? 1 : c < 5.5 ? 0 : -1; s.target.h = s.target.v = 0; s.head.roll = st.roll = (st.roll || 0) + (r * 30 - (st.roll || 0)) * .08; return r > 0 ? "Head tilted to the patient's right" : r < 0 ? "Head tilted to the patient's left" : 'Head upright'; }],
  cover: ['Cover test', (s, t) => { const c = seq(t, ['R', 'R', 'L', 'L'], .9); s.target.h = s.target.v = 0; s.cover = c; return c === 'R' ? 'Right eye covered: watch the left eye' : 'Left eye covered: watch the right eye'; }],
  light: ['Light in both eyes', (s, t) => { const on = (t % 3.4) > 1.5; s.target.h = s.target.v = 0; s.light = on ? 1 : 0; return on ? 'Light on' : 'Light off'; }],
  fatigue: ['Sustained upgaze', (s, t) => { const up = (t % 20) < 12; s.target.h = 0; s.target.v = up ? 20 : 0; return up ? 'Keep looking up' : 'Rest'; }],
  hny: ['Nystagmus in side gaze', (s, t) => { const h = seq(t, [0, 28, 0, -28], 3.2); s.target.h = h; s.target.v = 0; return h > 0 ? "Hold gaze to the patient's right: which way does it beat?" : h < 0 ? "Hold gaze to the patient's left: which way does it beat?" : 'Hold gaze straight ahead: which way does it beat?'; }],
  free: ['Follow the pointer', (s) => { s.target.h = st.fx || 0; s.target.v = st.fy || 0; return 'Following your pointer'; }]
};
/* positional tests and maneuvers come from ear.js; a test repeats, a maneuver runs once and holds at the end */
const posTest = (id, side) => (s, t) => { const L = B.length(id) + 1.2, n = Math.floor(t / L); if (n !== st.lap) { st.lap = n; if (s.ear) s.ear.settle(); } const a = B.at(id, side, t % L); s.target.h = s.target.v = 0; s.body = a.body; return a.say + (a.clinic ? ` (${a.clinic} in the clinic)` : ''); };
EX.dhR = ['Dix-Hallpike, right', posTest('dh', 'R')]; EX.dhL = ['Dix-Hallpike, left', posTest('dh', 'L')]; EX.roll = ['Supine roll test', posTest('roll', 'R')]; EX.hang = ['Straight head hanging', posTest('hang', 'R')]; EX.bow = ['Bow and lean', posTest('bow', 'R')];
const TREAT = Object.keys(B.PROG).filter(k => B.PROG[k].kind === 'treat');
for (const id of TREAT) EX['t_' + id] = [B.PROG[id].name, (s, t) => {
  const a = B.at(id, st.side, t); s.target.h = s.target.v = 0; s.body = a.body; if (a.loosen && s.ear) s.ear.loosen(); return a.done ? 'Maneuver finished' : a.say; }];
const TABS = { move: ['Eye movements', ['hsac', 'vsac', 'hpur', 'vpur', 'gaze', 'near', 'fatigue', 'fix']], reflex: ['Head, cover, light', ['hit', 'doll', 'dollv', 'tilt', 'cover', 'light']], pos: ['Positional tests', ['dhR', 'dhL', 'roll', 'hang', 'bow']] };
const tabOf = k => Object.keys(TABS).find(t => TABS[t][1].includes(k));
/* tests written for the affected or the other ear */
/* whole body on the couch: above the inner ear on wide screens, right under the face on narrow ones */
let bodyView = null; const narrow = matchMedia('(max-width:1080px)'), dock = () => { const b = $('bodybox'); if (narrow.matches) $('exam').insertBefore(b, $('tw')); else $('stage').prepend(b); }; narrow.addEventListener('change', () => { dock(); place(); }); dock();
const progOf = k => ({ dhR: ['dh', 'R'], dhL: ['dh', 'L'], roll: ['roll', 'R'], hang: ['hang', 'R'], bow: ['bow', 'R'] })[k] || (k.startsWith('t_') ? [k.slice(2), st.side] : null);
/* ---------- maneuver player ----------
   It sits at the bottom of a lesion that has maneuvers and borrows the patient, body, inner ear and trace from the lab above, so that everything runs from one simulation.
   While they are away, spacers of the same height keep the page from jumping. */
const SLOTS = [['patient', 'peyes'], ['bodybox', 'pbody'], ['stage', 'pear'], ['tw', 'ptrace'], ['steps', 'psteps']].map(q => [q[0] === 'patient' ? $('patient').parentNode : $(q[0]), $(q[1])]); let held = null;
function lend(on) {
  if (on === !!held) return; $('player').classList.toggle('on', on); $('pop').hidden = seen3d = true;
  if (on) held = SLOTS.map(([n, to], i) => { const h = document.createElement('div'), c = getComputedStyle(n); h.className = 'held'; h.style.flex = c.flex; h.style.height = n.offsetHeight + 'px'; if (!i) h.innerHTML = '<p>The patient is in the maneuver section below.</p><button type="button">Bring back here</button>'; n.before(h); to.append(n); return h; });
  else { SLOTS.forEach(([n], i) => held[i].replaceWith(n)); held = null; dock(); }
  const touch = on && matchMedia('(pointer:coarse)').matches; for (const v of [scene, bodyView]) if (v) { v.ctl.enabled = !touch; v.ctl.enableZoom = !on; } if (scene) { scene.near = on ? .56 : 0; scene.brief = on && innerWidth <= 860; } if (bodyView) { bodyView.near = on ? .84 : 0; bodyView.key = ''; } place();
}
/* barbecue roll in the apogeotropic form comes second, after the crystals have been freed */
const second = id => les.id === 'bppva' && id === 'lempert', manName = id => B.PROG[id].name + (second(id) ? ', after freeing the crystals' : '');
function play(id) {
  if (!les.treat || hidden()) return; if (!st.play) st.back = st.exam; st.play = st.pick = id; st.cmp = st.pause = st.dark = sim.dark = false; lend(true);
  if (sim.ear) { sim.ear.reset(); if (second(id)) sim.ear.loosen(); } setExam('t_' + id);
}
/* give the lab its parts back, crystals in place, and return to the test that was running */
function stop(quiet) { if (!st.play) return; st.play = ''; st.pause = false; lend(false); if (sim.ear) sim.ear.reset(); if (!quiet) setExam(st.back); }
/* start when the player is scrolled into view with the lab above mostly gone; stop when it has left the screen */
function follow() {
  follow.q = 0; const r = $('player').getBoundingClientRect(), H = innerHeight; if (st.play) { if (r.bottom < -40 || r.top > H + 40) stop(); return; }
  if (r.height && !hidden() && face && scene && r.top < H * .6 && r.bottom > H * .4 && $('two').getBoundingClientRect().bottom < H * .4) play(st.pick);
}
addEventListener('scroll', () => { follow.q = follow.q || requestAnimationFrame(follow); }, { passive: true }); narrow.addEventListener('change', () => stop());
function crystals(e) {
  const w = `the ${wd(e.spec.side)} ${e.spec.canal} canal`; return e.gone ? 'The crystals are back in the utricle. Repeat the positional test to confirm.' : e.stuck ? `Crystals: stuck to the cupula of ${w}.` : e.spec.stuck && !second(st.pick) ? `The crystals are free but still in ${w}. Repeat the roll test, then finish with the barbecue roll.` : `Crystals: loose in ${w}.`;
}
function manPage() {
  $('fix').hidden = !les.treat; if (!les.treat) return; if (!les.treat.includes(st.pick)) st.pick = les.treat[0]; const id = st.pick, x = B.expected(params().ear, id, st.side, second(id)); st.eyes = x.map(B.beatWords);
  $('fixnote').textContent = lat(les.note); $('mpick').innerHTML = les.treat.map(k => `<button type="button" data-man="${k}" aria-pressed="${k === id}">${esc(manName(k))}</button>`).join(''); for (const b of $('mbar').querySelectorAll('[data-ear]')) b.setAttribute('aria-pressed', b.dataset.ear === st.side);
  const S1 = B.stepsOf(id, st.side); $('msteps').innerHTML = S1.map((q, i) => `<li><button type="button" data-seek="${i}"><b>${esc(q.say)}</b>${q.clinic ? `<span>Hold ${esc(q.clinic)}</span>` : '<span></span>'}<em>${esc(st.eyes[i])}</em></button></li>`).join('');
  if (!st.play) { $('msay').textContent = S1[0].say; $('meye').textContent = st.eyes[0]; $('mcrys').textContent = ''; } manPage.i = -1;
}
/* text beside the running maneuver */
function manNow(a) {
  const say = a.done ? 'Maneuver finished' : a.say + (a.clinic ? ` (hold ${a.clinic})` : ''), c = sim.ear ? crystals(sim.ear) : ''; if ($('msay').textContent !== say) $('msay').textContent = say; if ($('mcrys').textContent !== c) $('mcrys').textContent = c;
  if (manPage.i !== a.i) { manPage.i = a.i; $('meye').textContent = st.eyes[a.i]; [...$('msteps').children].forEach((x, i) => x.firstChild.setAttribute('aria-current', i === a.i ? 'step' : 'false')); }
}
$('fix').addEventListener('click', e => {
  const m = e.target.closest('[data-man]'), q = e.target.closest('[data-ear]'), k = e.target.closest('[data-seek]'), see = () => { const r = $('player').getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) $('player').scrollIntoView({ block: r.height > innerHeight ? 'start' : 'center', behavior: 'smooth' }); };
  if (m) { play(m.dataset.man); see(); } else if (q) { $('side' + q.dataset.ear).click(); if (!st.play) play(st.pick); } else if (k) { if (!st.play) play(st.pick); seek(+k.dataset.seek); see(); } else if (e.target.closest('#mplay')) play(st.pick);
});
document.addEventListener('click', e => { if (e.target.closest('.held button')) stop(); });
/* jump to a step: replay the crystals and eyes from the start so that they are where they should be */
function seek(i) {
  const g = progOf(st.exam); if (!g) return; if (sim.ear && st.ear0) Object.assign(sim.ear, st.ear0); st.lap = 0; et = 0; const slow = st.slow; st.slow = false; trace.clear(); advance(B.startOf(g[0], i) + .02); st.slow = slow;
}
const place = () => { $('labels').style.top = $('wait').style.marginTop = $('model').offsetTop + 'px'; }; addEventListener('resize', place);
function steps(s) {
  const g = progOf(st.exam), on = !!s.body && !!g; if (on === $('bodybox').hidden) { $('bodybox').hidden = !on; $('lab').classList.toggle('posing', on); place(); } if (!on) { steps.k = ''; return; }
  const L = B.length(g[0]), t = isTreat(st.exam) ? et : et % (L + 1.2), a = B.at(g[0], g[1], t), key = g.join() + st.pause;
  if (st.play) manNow(a); if (steps.k !== key) { steps.k = key; steps.i = -1; $('steps').innerHTML = `<button type="button" class="txt" data-go="p">${st.pause ? 'Play' : 'Pause'}</button>` + B.stepsOf(g[0], g[1]).map((q, i) => `<button type="button" data-go="${i}" aria-label="Step ${i + 1}: ${esc(q.say)}" title="${esc(q.say)}">${i + 1}<i></i></button>`).join('') + '<button type="button" class="txt" data-go="0">Restart</button>'; }
  const b = [...$('steps').children].slice(1, -1), p = B.PROG[g[0]].steps[a.i]; if (steps.i !== a.i) { steps.i = a.i; b.forEach((x, i) => { x.setAttribute('aria-pressed', i === a.i); x.lastChild.style.transform = `scaleX(${i < a.i ? 1 : 0})`; }); } b[a.i].lastChild.style.transform = `scaleX(${S.clamp(1 - a.left / p.hold, 0, 1)})`;
}
$('steps').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go === 'p') { $('tpause').click(); return; } seek(+b.dataset.go); });
const real = k => k === 'dhA' ? 'dh' + st.side : k === 'dhO' ? 'dh' + (st.side === 'R' ? 'L' : 'R') : k, isTreat = k => k.startsWith('t_');
const testName = k => k === 'hints' ? 'HINTS exam' : EX[real(k)][0];
const SYNC = ['body', 'head', 'vel', 'target', 'cover', 'light', 'dark'];

/* ---------- list ---------- */
const sideWord = (l, s) => l.sided ? (s === 'R' ? 'right' : 'left') : 'both sides';
const LOC = { P: 'Peripheral', C: 'Central' };
const words = l => { const p = Q.build(l, 'R', 1); return [l.full, LOC[l.loc], l.bppv ? 'nystagmus vertigo positional' : '', l.tag, l.causes, l.see, l.tell, l.why.map(w => Q.NAMES[w[0]] + ' ' + w[1]).join(' '), p.pto.R > .1 || p.pto.L > .1 ? 'ptosis drooping lid' : '', /infarct|occlusion/i.test(l.causes) ? 'stroke' : '', p.bias.h || p.bias.v || p.dbn || p.pan || p.seesaw || p.tau.h < 20 || p.osc === 'pend' ? 'nystagmus' : ''].join(' '); };
function list(q) {
  q = (q || '').trim().toLowerCase(); let n = 0;
  $('list').innerHTML = Q.groups.map(g => { const it = Q.L.filter(l => l.group === g && (!st.loc || l.loc === st.loc) && (!q || words(l).toLowerCase().includes(q))); n += it.length; return it.length ? `<h3>${esc(g)}</h3>` + it.map(l => `<button type="button" data-id="${l.id}" aria-pressed="${l.id === st.id}" class="${l.loc}"><b>${esc(l.name)}</b><span>${esc(l.tag)}</span><em class="vh">${LOC[l.loc]}</em></button>`).join('') : ''; }).join('') || '<p>No lesion matches. Try a sign, nerve or cause.</p>';
  return n;
}
/* text written for a right-sided lesion, reworded for the left; {R} and {L} mark facts that never swap, such as language dominance */
function lat(t) { const fixed = x => x.replace(/\{R\}/g, 'right').replace(/\{L\}/g, 'left'); if (!les || !les.sided || st.side === 'R') return fixed(t); const m = { right: 'left', left: 'right', Right: 'Left', Left: 'Right' }; return fixed(t.replace(/\b(?:[Rr]ight|[Ll]eft)\b/g, w => m[w])); }

function params() { const p = Q.build(les, st.side, st.k, st.form); if (st.hints && st.hints.c.vary) st.hints.c.vary(p); return p; }
const shown = () => les.forms && les.forms[st.form][3] ? Object.assign({}, les, les.forms[st.form][3]) : les; /* the damage that goes with the form on screen */
const hidden = () => !!((st.quiz && !st.quiz.done) || (st.hints && !st.hints.done));
function apply(keep) { sim.set(params()); norm.set(S.healthy()); st.lap = -1; if (sim.ear) sim.ear.treating = isTreat(st.exam); for (let i = 0; i < 160; i++) sim.step(.008); sim.dark = st.dark; trace.clear(); if (!keep) et = 0; if (scene) scene.setLesion((st.quiz && !st.quiz.done) || (st.hints && !st.hints.done) ? null : shown(), st.side, st.k); clearTimeout(apply.t); apply.t = setTimeout(nine, 60); }
function select(id, o) {
  stop(true); o = o || {}; les = Q.byId(id) || Q.L[0]; if (!les.sided) o.side = o.side || st.side; st.id = les.id; st.form = 0; if (o.side) st.side = o.side; st.lift = false; st.marks = !!les.torsion; st.dark = false; st.cmp = false; st.exam = real((o.exam || les.demo).replace('hints', 'hny')); st.tab = tabOf(st.exam) || 'reflex'; st.lap = -1; if (o.k !== undefined) st.k = o.k;
  $('sev').value = Math.round(st.k * 100); apply(); page(); if (scene) scene.earFrom = hidden() ? null : earCam(st.exam); if (scene && !st.quiz && !st.hints) scene.go(les.view); if (!st.quiz && !st.hints && !o.boot) history.replaceState(null, '', '#' + les.id);
}
/* ---------- text ---------- */
function page() {
  const z = st.quiz, hx = st.hints, hide = hidden(); document.body.classList.toggle('quiz', !!hide);
  $('name').textContent = hide ? hx ? 'Sudden constant vertigo' : 'Mystery patient' : les.full; $('where').innerHTML = hide ? hx ? 'Do the three HINTS steps below, then judge: ear or brain?' : 'Examine the patient, then choose the lesion below' : `<b class="loc ${les.loc}">${LOC[les.loc]}</b> ` + esc(les.tag + (les.sided ? ', ' + sideWord(les, st.side) + ' side' : ''));
  $('sideR').setAttribute('aria-pressed', st.side === 'R'); $('sideL').setAttribute('aria-pressed', st.side === 'L'); $('sides').hidden = hide || !les.sided; $('sevbox').hidden = hide; $('sevt').textContent = st.k > .95 ? les.group === Q.groups[0] ? 'Complete' : 'Severe' : st.k > .6 ? 'Severe' : st.k > .3 ? 'Moderate' : 'Mild';
  for (const b of $('list').querySelectorAll('button')) b.setAttribute('aria-pressed', !hide && b.dataset.id === st.id);
  $('tabs').innerHTML = Object.keys(TABS).map(k => `<button type="button" data-tab="${k}" aria-pressed="${k === st.tab}">${TABS[k][0]}</button>`).join('');
  const key = hide ? [] : shown().tests.map(t => real(t[0]));
  const tbtn = k => `<button type="button" data-ex="${k}" aria-pressed="${k === st.exam}"${key.includes(k) ? ' class="key"' : ''}>${esc(EX[k][0])}</button>`; $('tests').innerHTML = TABS[st.tab][1].map(tbtn).join('');
  for (const [i, k] of [['tdark', 'dark'], ['tmarks', 'marks'], ['tlift', 'lift'], ['tslow', 'slow'], ['tpause', 'pause'], ['tcmp', 'cmp']]) $(i).setAttribute('aria-pressed', st[k]);
  $('zoom').setAttribute('aria-pressed', !!face && face.zoom === 'eyes'); $('more').hidden = hide; $('quizbox').hidden = !z; $('hintbox').hidden = !hx; quiz(); hints(); if (hide) return;
  forms();
  $('try').innerHTML = shown().tests.map(t => `<li><button type="button" ${t[0] === 'hints' ? 'data-hints="' + les.id : 'data-ex="' + real(t[0])}">${esc(testName(t[0]))}</button><span>${esc(lat(t[1]))}</span></li>`).join('');
  $('why').innerHTML = les.why.map((w, i) => `<li><button type="button" data-step="${w[0]}"><b>${esc(stepName(w[0]))}</b><span>${esc(lat(w[1]))}</span></button></li>`).join('');
  manPage();
  $('tracts').hidden = !les.tracts; $('trl').innerHTML = (les.tracts || []).map(q => `<div><dt>${esc(lat(q[0]))}</dt><dd>${esc(lat(q[1]))}</dd></div>`).join('');
  $('tell').textContent = lat(les.tell); $('causes').textContent = les.causes;
  $('refs').innerHTML = les.refs.map(r => { const q = Q.REFS[r], u = q[4].startsWith('PMID') ? 'https://pubmed.ncbi.nlm.nih.gov/' + q[4].slice(5) + '/' : 'https://doi.org/' + q[4].replace(/\(/g, '%28').replace(/\)/g, '%29'); return `<li><a href="${u}">${esc(q[2])}</a><span>${esc(q[0])}. ${esc(q[3])}, ${q[1]}.${q[5] === 'c' ? ' Citation confirmed; abstract not read.' : q[5] === 'f' ? ' Read in full.' : ''}</span></li>`; }).join('');
}
/* which form of the lesion the animation shows; a HINTS case has its own */
function forms() {
  const f = st.hints ? null : les.forms, alt = !!f && st.form > 0; $('see').textContent = lat(alt ? f[st.form][1] : les.see); $('whyform').textContent = alt ? ` These steps explain the first form, "${lat(f[0][0])}".` : '';
  $('forms').hidden = !f; if (!f) return;
  $('fopts').hidden = f.length < 2; $('fopts').innerHTML = f.length < 2 ? '' : f.map((q, i) => `<button type="button" data-form="${i}" aria-pressed="${i === st.form}">${esc(lat(q[0]))}</button>`).join('');
  $('fsay').innerHTML = `<b>On screen:</b> ${esc(lat(alt ? f[st.form][0] + ', as described above.' : f[st.form][1]))}`;
}
$('fopts').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.form; st.form = i; apply(true); page(); $('fopts').children[i].focus({ preventScroll: true }); $('patient').scrollIntoView({ block: 'center', behavior: 'smooth' }); });
const stepName = k => { let n = Q.NAMES[k]; if (!les.sided || !Q.A[k] || Q.A[k][0] === 0) return n.replace('Opposite s', 'S').replace('Opposite e', 'E').replace('Opposite P', 'P'); let r = Q.A[k][0] < 0; if (k === 'IV') r = false; const s = (r === (st.side === 'R')) ? 'right' : 'left'; return n.replace(/^Opposite (.)/, (m, c) => c.toUpperCase()) + ', ' + s; };

/* nine positions of gaze, as the examiner sees them */
function nine() {
  if ((st.quiz && !st.quiz.done) || (st.hints && !st.hints.done)) return; const p = params(), rows = [[42, 20], [0, 24], [-42, 20], [45, 0], [0, 0], [-45, 0], [42, -24], [0, -28], [-42, -24]], nm = ['Up right', 'Up', 'Up left', 'Right', 'Ahead', 'Left', 'Down right', 'Down', 'Down left'];
  const eye = (e, q) => { const x = -Math.sin(q.h * S.D) * 19.5, y = -Math.sin(q.v * S.D) * 13, l = sim.lid(e), a = 11 * (1 - (st.lift ? 0 : Math.max(0, p.pto[e]))) + 3 * p.ret[e] - q.v * -.1; const id = 'c' + e + nine.n++; return `<g transform="translate(${e === 'R' ? 27 : 77},21)"><clipPath id="${id}"><path d="M-22 0Q0 ${-2 * Math.max(-4, a - 1)} 22 0Q0 19 -22 0Z"/></clipPath><path d="M-22 0Q0 ${-2 * Math.max(-4, a - 1)} 22 0Q0 19 -22 0Z" class="scl"/><g clip-path="url(#${id})"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8.4" class="iri"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(p.pup[e].base * .85).toFixed(1)}" class="pup"/></g></g>`; }; nine.n = 0;
  $('nine').innerHTML = rows.map((g, i) => { const c = S.chart(p, g[0], g[1]), dh = c.R.h - c.L.h, dv = c.R.v - c.L.v, t = []; if (Math.abs(dh) > 2) t.push(Math.abs(dh).toFixed(0) + '° ' + (dh > 0 ? 'apart' : 'crossed')); if (Math.abs(dv) > 2) t.push(Math.abs(dv).toFixed(0) + '° ' + (dv > 0 ? 'right higher' : 'left higher')); return `<figure><svg viewBox="0 0 104 42" role="img" aria-label="${nm[i]}">${eye('R', c.R)}${eye('L', c.L)}</svg><figcaption><b>${nm[i]}</b>${t.length ? t.join(', ') : 'Aligned'}</figcaption></figure>`; }).join('');
}

/* ---------- quiz ---------- */
let score = [0, 0];
function newQuiz() {
  const pool = Q.L.filter(x => x.id !== 'thalad'), l = pool[Math.floor(Math.random() * pool.length)], side = Math.random() < .5 ? 'R' : 'L', opt = [[l.id, side]]; const near = Q.L.filter(x => x !== l && x.group === l.group), far = Q.L.filter(x => x.group !== l.group), take = a => a.splice(Math.floor(Math.random() * a.length), 1)[0];
  if (l.sided) opt.push([l.id, side === 'R' ? 'L' : 'R']); while (opt.length < 5) { const x = take(near.length && opt.length < 4 ? near : far); opt.push([x.id, side]); } opt.sort(() => Math.random() - .5);
  st.hints = null; st.quiz = { ans: l.id, side, opt, done: false, pick: -1 }; select(l.id, { side, k: 1, exam: 'fix' }); st.marks = false; page(); if (scene) scene.go('orbit');
}
function quiz() {
  const z = st.quiz; $('mlearn').setAttribute('aria-pressed', !z && !st.hints); $('mhints').setAttribute('aria-pressed', !!st.hints); $('mquiz').setAttribute('aria-pressed', !!z); if (!z) return;
  $('qopts').innerHTML = z.opt.map((o, i) => { const l = Q.byId(o[0]), good = o[0] === z.ans && (!l.sided || o[1] === z.side); return `<button type="button" data-q="${i}" ${z.done ? 'disabled' : ''} class="${z.done ? good ? 'good' : i === z.pick ? 'bad' : '' : ''}">${esc(l.full)}${l.sided ? ', ' + (o[1] === 'R' ? 'right' : 'left') : ''}${z.done && good ? ' (correct)' : z.done && i === z.pick ? ' (your answer)' : ''}</button>`; }).join('');
  $('qmsg').textContent = z.done ? (z.ok ? 'Correct. ' : 'Not this one. ') + 'The lesion is now shown on the model and explained below.' : 'Run any test you like. If nothing shows at rest, try the positional tests. When you are ready, choose:'; $('qscore').textContent = score[1] ? `${score[0]} of ${score[1]} correct` : ''; $('qnext').hidden = !z.done;
}

/* ---------- events ---------- */
/* look at the affected canal as face-on as possible through the whole test */
function earCam(k) {
  if (hidden()) return null; const id = { dhR: 'dh', dhL: 'dh', roll: 'roll', hang: 'hang', bow: 'bow' }[k] || (isTreat(k) ? k.slice(2) : ''), e = sim.ear; if (!id || !e) return null; const n = B.G[e.spec.side][e.spec.canal].n, sd = id === 'dh' ? k.slice(2) : isTreat(k) ? st.side : 'R', N = [], T = B.length(id); for (let t = 0; t < T; t += 1) N.push(B.mul(B.at(id, sd, t).body.head, n));
  let best = -9, out = null; for (let a = -180; a < 180; a += 15) for (const el of [8, 25, 42]) { const c = Math.cos(el * S.D), d = [Math.sin(a * S.D) * c, Math.sin(el * S.D), Math.cos(a * S.D) * c], near = Math.cos((a - (e.spec.side === 'R' ? -46 : 46)) * S.D), sc = N.reduce((x, m) => x + Math.min(.8, Math.abs(m[0] * d[0] + m[1] * d[1] + m[2] * d[2])), 0) / N.length + .16 * near; if (sc > best) { best = sc; out = d.map(x => x * 94); } } return out;
}
const setExam = k => {
  k = real(k); if (st.play && !isTreat(k)) stop(true); st.exam = k; st.tab = tabOf(k) || (k === 'hny' ? 'move' : st.tab); et = 0; st.roll = 0; st.lap = -1; trace.clear();
  if (sim.ear) { sim.ear.treating = isTreat(k); sim.ear.settle(); st.ear0 = Object.assign({}, sim.ear); } if (scene && (tabOf(k) === 'pos' || isTreat(k)) && !(st.quiz && !st.quiz.done)) { scene.earFrom = earCam(k); scene.go('ear'); } page();
};

/* ---------- HINTS ---------- */
/* cases vary so that no single sign gives the answer; each entry: lesion, change to the model, note shown afterwards */
const bare = p => { p.off.R.v = p.off.L.v = 0; }, oneWay = p => { bare(p); p.tau.h = 60; };
const HP = [
  { id: 'vn', note: '' },
  { id: 'vn', vary: p => { p.hear = 1; }, note: 'Hearing is lost as well, as in labyrinthitis. New hearing loss makes HINTS plus positive, but it does not prove a stroke: imaging has to settle it.', dx: 'Labyrinthitis' },
  { id: 'wall', note: '' },
  { id: 'pica', note: 'There is no skew. Skew is absent in most central cases.' },
  { id: 'pica', vary: oneWay, note: 'The normal head impulse is the only central sign: the nystagmus keeps one direction and there is no skew.' },
  { id: 'aica', note: '' },
  { id: 'aica', vary: p => { oneWay(p); }, note: 'The eye signs alone look peripheral. Only the hearing loss points to the AICA.' },
  { id: 'aica', vary: p => { bare(p); p.hear = 0; }, note: 'Hearing is normal. AICA strokes do not always affect it.' }
];
/* examine the simulated patient and measure the three signs */
function measure(id, side, vary) {
  const p = Q.build(Q.byId(id), side, 1); if (vary) vary(p); const out = { hit: {}, beat: {} }, run = (s, k, a, b, f) => { for (let t = a; t < b; t += .004) { still(s); EX[k][1](s, t); s.step(.004); if (f) f(t); } };
  for (const [d, a] of [['R', 0], ['L', 3.2]]) { const s = new S.Sim(p, 5); let e = 0; for (let i = 0; i < 300; i++) s.step(.004); run(s, 'hit', a, a + .84); e = (s.eye.R.h + s.eye.L.h) / 2 + s.head.yaw; out.hit[d] = Math.abs(e); }
  for (const g of [28, 0, -28]) { const s = new S.Sim(p, 5); let o = null, sum = 0, n = 0; for (let t = 0; t < 4; t += .004) { still(s); s.target.h = g; s.target.v = 0; s.step(.004); const h = s.eye.L.h; if (o !== null && t > 1) { const v = (h - o) / .004; if (Math.abs(v) < 22) { sum += v; n++; } } o = h; } out.beat[g] = -sum / n; }
  const c = S.chart(p, 0, 0); out.skew = Math.abs(c.R.v - c.L.v); out.hear = !!p.hear;
  const dir = x => Math.abs(x) < .7 ? 0 : Math.sign(x), q = [28, 0, -28].map(g => dir(out.beat[g])); out.dirs = q; out.hitBad = out.hit.R > 4 ? 'R' : out.hit.L > 4 ? 'L' : ''; out.change = q.includes(1) && q.includes(-1); out.sk = out.skew > 1.2;
  out.central = !out.hitBad || out.change || out.sk; out.plus = out.central || out.hear; return out;
}
function startHints(id, side) {
  let c = HP.find(x => x.id === id); if (!c) { const per = Math.random() < .4, pool = HP.filter(x => (x.id === 'vn') === per && (!st.hints || x !== st.hints.c)); c = pool[Math.floor(Math.random() * pool.length)]; side = Math.random() < .5 ? 'R' : 'L'; }
  st.quiz = null; st.hints = { c, side, m: measure(c.id, side, c.vary), a: {}, v: '', w: '', done: false, hear: false }; select(c.id, { side, k: 1, exam: 'hit' }); st.marks = false; page(); if (scene) scene.go('orbit');
}
const wd = x => x === 'R' ? 'right' : 'left';
const HS = {
  hi: ['1. Head impulse', 'hit', 'Turn the head quickly while the patient looks ahead. Do the eyes stay on target, or do they need a catch-up jump?', [['Catch-up jump on one side', 0], ['Normal on both sides', 1], ['Not sure', 2]], m => m.hitBad ? 0 : 1, m => m.hitBad ? `Abnormal: after a turn to the ${wd(m.hitBad)} the eyes are ${m.hit[m.hitBad].toFixed(0)}° off target and jump back to the ${m.hitBad === 'R' ? 'left' : 'right'}. That fits a peripheral lesion.` : `Normal: the eyes stay within ${Math.max(m.hit.R, m.hit.L).toFixed(0)}° of the target both ways. In constant vertigo this is the worrying result.`],
  ny: ['2. Nystagmus', 'hny', 'Watch the quick phase looking ahead, right and left. Does it always beat the same way?', [['Always the same way', 0], ['Changes direction', 1], ['Not sure', 2]], m => m.change ? 1 : 0, m => m.change ? 'It beats right on right gaze and left on left gaze. Direction-changing nystagmus is central.' : `It beats ${m.beat[0] > 0 ? 'right' : 'left'} in every gaze position. That fits a peripheral lesion but does not prove one.`],
  sk: ['3. Test of skew', 'cover', 'Cover one eye, then the other. Does the uncovered eye move up or down?', [['No vertical movement', 0], ['Vertical correction', 1], ['Not sure', 2]], m => m.sk ? 1 : 0, m => m.sk ? `Skew present: the eyes are ${m.skew.toFixed(0)}° apart vertically. That is central.` : 'No skew. That does not exclude a stroke: across 15 studies skew was found in only about 24% of central cases.']
};
function hints() {
  const x = st.hints; if (!x) return; const all = Object.keys(HS).every(k => x.a[k] !== undefined);
  $('hsteps').innerHTML = Object.keys(HS).map(k => { const q = HS[k], got = x.a[k], good = q[4](x.m); return `<div><h3>${q[0]}</h3><p>${q[2]}</p><button type="button" class="go" data-ex="${q[1]}" aria-pressed="${st.exam === q[1]}">Run this test</button><div class="ch">${q[3].map(c => `<button type="button" data-h="${k}" data-c="${c[1]}" ${got !== undefined ? 'disabled' : ''} class="${got === undefined ? '' : c[1] === good ? 'good' : c[1] === got ? 'bad' : ''}">${c[0]}</button>`).join('')}</div>${got === undefined ? '' : `<p class="fb"><b>${got === good ? 'Yes.' : got === 2 ? 'Here is what to look for.' : 'Look again.'}</b> ${q[5](x.m)}</p>`}</div>`; }).join('');
  const m = x.m, mark = (got, central) => got === 'E' ? 'You called it equivocal, a fair answer when a sign is unclear.' : (got === 'C') === central ? 'Correct.' : got === 'P' ? 'Missed a central sign.' : 'No central sign was present.';
  $('verdict').hidden = !all; for (const b of $('verdict').querySelectorAll('[data-v2]')) { b.disabled = !!x.v; b.setAttribute('aria-pressed', x.v === b.dataset.v2); }
  const why = []; if (!m.hitBad) why.push('normal head impulse'); if (m.change) why.push('direction-changing nystagmus'); if (m.sk) why.push('skew');
  $('vfb').textContent = x.v ? `${mark(x.v, m.central)} HINTS is ${m.central ? 'central: ' + why.join(', ') + '. One central sign is enough.' : 'peripheral: abnormal impulse on one side, nystagmus in one direction, no skew. All three must agree.'}` : '';
  $('hplus').hidden = !x.v; $('hask').hidden = x.hear; $('hear').textContent = x.hear ? m.hear ? `Finger rub: new hearing loss in the ${wd(x.side)} ear.` : 'Finger rub: equal on both sides.' : '';
  $('verdict2').hidden = !x.hear; for (const b of $('verdict2').querySelectorAll('[data-v3]')) { b.disabled = !!x.w; b.setAttribute('aria-pressed', x.w === b.dataset.v3); }
  $('hres').hidden = !x.done; if (x.done) $('hres').innerHTML = `<p class="big"><b>${mark(x.w, m.plus)}</b> HINTS plus is ${m.plus ? 'central' : 'peripheral'}${m.hear ? m.central ? ': the eye signs and the hearing loss both count.' : ': the hearing loss changes the result.' : '; hearing adds nothing here.'}</p><p>The lesion is ${esc(x.c.dx || les.full)}, ${wd(st.side)} side. ${esc(x.c.note)} The card below describes the typical picture.</p>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; page(); return; }
  const x = st.hints, h = e.target.closest('[data-h]'), g = e.target.closest('[data-hints]'); if (g) { startHints(g.dataset.hints, st.side); $('hintbox').scrollIntoView({ block: 'end', behavior: 'smooth' }); return; } if (!x) return;
  if (h) { x.a[h.dataset.h] = +h.dataset.c; hints(); } const v = e.target.closest('[data-v2]'), w = e.target.closest('[data-v3]'); if (v) { x.v = v.dataset.v2; hints(); } if (w) { x.w = w.dataset.v3; x.done = true; page(); nine(); if (scene) { scene.setLesion(les, st.side, st.k); scene.go(les.view); } }
});
$('hask').addEventListener('click', () => { st.hints.hear = true; hints(); }); $('mhints').addEventListener('click', () => startHints()); $('hnext').addEventListener('click', () => startHints());
$('zoom').addEventListener('click', () => { if (!face) return; face.zoom = face.zoom === 'eyes' ? 'face' : 'eyes'; $('zoom').setAttribute('aria-pressed', face.zoom === 'eyes'); });
for (const b of document.querySelectorAll('[data-loc]')) b.addEventListener('click', () => { st.loc = b.dataset.loc; for (const c of document.querySelectorAll('[data-loc]')) c.setAttribute('aria-pressed', c === b); list($('find').value); });
$('list').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.quiz = st.hints = null; select(b.dataset.id); $('picker').classList.remove('open'); $('openlist').setAttribute('aria-expanded', false); });
$('find').addEventListener('input', e => list(e.target.value));
$('openlist').addEventListener('click', () => { const o = $('picker').classList.toggle('open'); $('openlist').setAttribute('aria-expanded', o); });
document.addEventListener('click', e => { const x = e.target.closest('[data-ex]'); if (x) { setExam(x.dataset.ex); if (x.closest('#try, #hintbox')) $('patient').scrollIntoView({ block: 'center', behavior: 'smooth' }); } const s = e.target.closest('[data-step]'); if (s) { stop(); for (const b of $('why').querySelectorAll('button')) b.setAttribute('aria-pressed', b === s); if (scene) scene.look(s.dataset.step); views(); if (innerWidth < 1000 || $('model').getBoundingClientRect().bottom < 200) $('model').scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
for (const s of ['R', 'L']) $('side' + s).addEventListener('click', () => { st.side = s; for (const q of ['exam', 'back']) if (st[q] === 'dhR' || st[q] === 'dhL') st[q] = real(les.demo === 'dhA' ? 'dhA' : st[q]); et = 0; apply(true); page(); if (st.play) play(st.play); else if (scene) scene.go(scene.view); });
$('sev').addEventListener('input', e => { st.k = e.target.value / 100; apply(true); $('sevt').textContent = st.k > .95 ? les.group === Q.groups[0] ? 'Complete' : 'Severe' : st.k > .6 ? 'Severe' : st.k > .3 ? 'Moderate' : 'Mild'; });
for (const [i, k] of [['tdark', 'dark'], ['tmarks', 'marks'], ['tlift', 'lift'], ['tslow', 'slow'], ['tpause', 'pause'], ['tcmp', 'cmp']]) $(i).addEventListener('click', () => { st[k] = !st[k]; sim.dark = norm.dark = st.dark; $(i).setAttribute('aria-pressed', st[k]); if (k === 'cmp' || k === 'dark') trace.clear(); if (k === 'lift') nine(); });
$('mlearn').addEventListener('click', () => { st.quiz = st.hints = null; select(st.id); }); $('mquiz').addEventListener('click', newQuiz); $('qnext').addEventListener('click', newQuiz);
$('qopts').addEventListener('click', e => { const b = e.target.closest('[data-q]'), z = st.quiz; if (!b || z.done) return; z.pick = +b.dataset.q; const o = z.opt[z.pick]; z.ok = o[0] === z.ans && (!Q.byId(o[0]).sided || o[1] === z.side); z.done = true; score[1]++; if (z.ok) score[0]++; apply(true); page(); if (scene) scene.go(les.view); nine(); });
let drag = false; const pv = $('patient'), mv = e => { if (st.play) return; const b = pv.getBoundingClientRect(), q = F.toTarget(pv, e.clientX - b.left, e.clientY - b.top); st.fx = q.h; st.fy = q.v; if (st.exam !== 'free') setExam('free'); };
pv.addEventListener('pointerdown', e => { drag = true; pv.setPointerCapture(e.pointerId); mv(e); }); pv.addEventListener('pointermove', e => { if (drag) mv(e); }); for (const n of ['pointerup', 'pointercancel']) pv.addEventListener(n, () => { drag = false; });
pv.addEventListener('keydown', e => { const d = { ArrowLeft: [4, 0], ArrowRight: [-4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key]; if (!d || st.play) return; e.preventDefault(); if (st.exam !== 'free') { st.fx = st.fy = 0; setExam('free'); } st.fx = S.clamp(st.fx + d[0], -48, 48); st.fy = S.clamp(st.fy + d[1], -34, 28); });
const views = () => { for (const b of $('views').querySelectorAll('button')) b.setAttribute('aria-pressed', !!scene && (scene.view === 'back' ? 'cortex' : scene.view === 'olive' ? 'stem' : scene.view) === b.dataset.v); };
$('views').addEventListener('click', e => { const b = e.target.closest('button'); if (b && scene) { scene.step = null; scene.go(b.dataset.v); views(); } });
$('tall').addEventListener('click', () => { if (!scene) return; scene.extra = !scene.extra; scene.wire(); $('tall').setAttribute('aria-pressed', scene.extra); });
$('brain').addEventListener('input', e => { if (scene) { scene.brain = e.target.value / 100; scene.fade(); } });
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (Q.byId(id) && id !== st.id) { st.quiz = st.hints = null; select(id); } });

function pick(o, x, y) {
  const p = $('pop'); if (!o) { p.hidden = true; return; } const key = o.key; let L = []; if (key) { const at = Q.A[key]; L = Q.L.filter(l => l.focus === key || l.sites.some(s => { const q = typeof s.p === 'string' ? Q.A[s.p] : s.p; return Math.hypot(Math.abs(q[0]) - Math.abs(at[0]), q[1] - at[1], q[2] - at[2]) < 2.5; })); }
  if ((st.quiz && !st.quiz.done) || (st.hints && !st.hints.done)) L = []; p.innerHTML = `<b>${esc(o.name)}</b>` + (L.length ? '<span>Lesion here:</span>' + L.map(l => `<button type="button" data-id="${l.id}" data-side="${o.side || ''}">${esc(l.full)}</button>`).join('') : ''); p.hidden = false; const w = $('stage').clientWidth; p.style.left = Math.max(8, Math.min(x + 8, w - 250)) + 'px'; p.style.top = Math.max(8, Math.min(y + 8, $('stage').clientHeight - 60 - 46 * L.length)) + 'px';
}
$('pop').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('pop').hidden = true; st.quiz = st.hints = null; select(b.dataset.id, { side: b.dataset.side || st.side }); });

/* ---------- loop ---------- */
let last = 0, seen3d = true; const io = new IntersectionObserver(e => { seen3d = e[0].isIntersecting; }); io.observe($('model'));
function advance(dt) {
  const sp = st.slow ? .25 : 1; let left = dt * sp; while (left > 1e-6) { const h = Math.min(.004, left); left -= h; et += h; still(sim); st.say = EX[st.exam][1](sim, et); if (st.cmp) { for (const k of SYNC) norm[k] = sim[k] && k !== 'body' && typeof sim[k] === 'object' ? Object.assign({}, sim[k]) : sim[k]; norm.step(h); } sim.step(h); trace.push(h, st.cmp ? norm : sim); }
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!st.pause) advance(dt); show(dt); requestAnimationFrame(frame);
}
/* the target the patient looks at */
function dot(s) { const d = $('dot'), on = !s.body && !s.dark; d.hidden = !on; if (!on) return; const [x, y] = F.dotAt($('patient'), s.target.h, s.target.v), n = s.target.near > .5; d.style.transform = `translate(${x.toFixed(1)}px,${(n ? y + $('patient').clientHeight * .22 : y).toFixed(1)}px) scale(${n ? 2.1 : 1})`; }
function show(dt) {
  const s = st.cmp ? norm : sim, ph = (st.quiz && !st.quiz.done) || (st.hints && !st.hints.done); steps(s); if (bodyView && s.body) { const g = progOf(st.exam), e = ph || !sim.ear ? '' : sim.ear.spec.side; $('bkey').hidden = !e; bodyView.draw(s, { id: g[0], side: g[1], hang: B.PROG[g[0]].hang, ear: e, dt }); } if (face) { face.draw(s, st, dt); dot(s); } trace.draw(st.marks); const say = (st.cmp ? 'Healthy eyes. ' : '') + (st.say || ''); if ($('say').textContent !== say) $('say').textContent = $('bsay').textContent = say;
  if (scene && seen3d) { if (ph && scene.s) { const q = Object.create(s); q.p = Object.assign({}, s.p, { R: S.healthy().R, L: S.healthy().L, prop: s.p.prop, fatigue: 0 }); const f = {}; for (const m of S.MUS) f[m] = 12; q.eye = { R: Object.assign({}, s.eye.R, { F: f }), L: Object.assign({}, s.eye.L, { F: f }) }; q.pupil = s.pupil; q.ear = null; scene.draw(q, dt, st.marks); } else scene.draw(s, dt, st.marks); if (views.v !== scene.view) { views.v = scene.view; views(); } }
}
window.eyeTool = { st, sim, measure, startHints, HP, lat, get face() { return face; }, advance, show, select, play, stop, seek, get body() { return bodyView; }, get scene() { return scene; }, setExam };

function start(d) {
  list(); if (d && Q.byId(d.id)) { st.side = d.side; st.k = d.k; } const h = location.hash.slice(1); select(d && Q.byId(d.id) ? d.id : Q.byId(h) ? h : 'cn6', { boot: 1 });
  loadFace(); if (!window.eyeStill) requestAnimationFrame(frame);
  try { if (!window.THREE || !THREE.OrbitControls) throw 0; scene = new EyeScene.Scene($('model'), $('labels'), pick); scene.setLesion(shown(), st.side, st.k); scene.earFrom = earCam(st.exam); scene.go(les.view, true); views(); if (face) scene.lab.setHead(face); load(); } catch (e) { $('wait').textContent = 'The 3D model needs WebGL and could not start in this browser. The patient view still works.'; }
}
async function loadFace() {
  try { const r = await fetch('face.json'); if (!r.ok) throw 0; const d = await r.json(); face = new F.Face($('patient'), d, 'skin.jpg', 'relief.jpg'); $('fwait').hidden = true; if (scene) scene.lab.setHead(face); loadBody(d => { bodyView = new EyeBody.Body($('body'), face, d); }); }
  catch (e) { $('fwait').textContent = 'The patient needs WebGL and could not be drawn here. The trace below and the nine positions still show the eye movements.'; }
}
async function loadBody(make) {
  try { const r = await fetch('body.json'); if (!r.ok) throw 0; make(await r.json()); $('bwait').hidden = true; } catch (e) { $('bwait').textContent = 'The body could not be drawn here. The step text and the inner ear still show each position.'; }
}
async function load() {
  try {
    const r = await fetch('anatomy.json'); if (!r.ok) throw 0; const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; $('wait').textContent = `Loading brain anatomy, ${(n / 1048576).toFixed(1)} of about 1.9 MB`; }
    scene.anatomy(JSON.parse(await new Blob(parts).text())); $('wait').hidden = true;
  } catch (e) { $('wait').textContent = 'The brain surface did not load. Reload the page to try again. Nerves and muscles are still shown.'; }
}
window.claude?.hot?.snapshot?.(() => ({ id: st.id, side: st.side, k: st.k }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}

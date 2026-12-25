/* Lesion library. Every lesion is written for the RIGHT side (or midline); the other side is mirrored in code.
   make(k): changes to a healthy model, k = severity 0..1.
   sites: where the damage sits (mm, scene axes: X patient's left, Y up, Z forward). cut: pathways that stop working. */
(function (root) {
'use strict';
const S = typeof module !== 'undefined' ? require('./sim.js') : root.EyeSim;

/* anatomical anchor points for the right side; X is negated for the left */
const A = {
  eye: [-28, -17.7, 64], III: [-1.6, 1.5, -7], IV: [1.8, -5, -8], VI: [-3, -24, -9.5], PPRF: [-3.2, -21, -4], MLF: [-1.2, -12, -9],
  riMLF: [-3, 9, -3.5], INC: [-2.6, 5.5, -5.5], PC: [0, 8.5, -10], NPH: [-3, -31, -12], VN: [-7.5, -31, -12.5], lab: [-38, -27, -6],
  floc: [-19, -32, -21], nod: [0, -27, -26], verm: [0, -14, -50], fast: [-4, -20, -32], SC: [-4.2, 3, -13], SNr: [-9, -3, 1],
  caud: [-13, 22, 22], FEF: [-35, 60, 2], PEF: [-31, 46, -48], MT: [-49, 8, -56], V1: [-7, 8, -85], thal: [-11, 15, 4], IO: [-5, -41, -4],
  cav: [-10, -7, 19], sof: [-11, -11, 27], pcom: [-6.5, -5, 11], VIex: [-5, -32, 2], PN: [-7, -20, 5], IVx: [-4, -9.5, -15.5], VIx: [3, -24, -9.5], PPRFx: [3.2, -21, -4], eyeL: [28, -17.7, 64], sup: [-14, -8, 34], inf: [-14.5, -19, 36], thalM: [-5, 10.5, -7], thalL: [-16, 15, -11], thalA: [-9, 20, 8], thalD: [-12, 25, -8], cap: [-20, 16, 0], verg: [-1.5, 4, -4.5], ped: [3, -3, 1], canP: [-38, -27, -6], canH: [-38, -27, -6], canA: [-38, -27, -6], cup: [-38, -27, -6], utr: [-38, -27, -6], nerves: [-7.5, -12, 13], pons: [-3, -16, -9]
};

const NAMES = {
  eye: 'Eye and orbit', eyeL: 'Opposite eye', III: 'Third nerve nucleus', IV: 'Fourth nerve nucleus', IVx: 'Fourth nerve exit', VI: 'Sixth nerve nucleus', VIx: 'Opposite sixth nerve nucleus', VIex: 'Sixth nerve exit',
  PPRF: 'PPRF', PPRFx: 'Opposite PPRF', MLF: 'Medial longitudinal fasciculus', riMLF: 'riMLF', INC: 'Interstitial nucleus of Cajal', PC: 'Posterior commissure', NPH: 'Nucleus prepositus', VN: 'Vestibular nuclei', lab: 'Inner ear',
  floc: 'Flocculus', nod: 'Nodulus', verm: 'Dorsal vermis', fast: 'Fastigial nucleus', SC: 'Superior colliculus', SNr: 'Substantia nigra', caud: 'Caudate nucleus', FEF: 'Frontal eye field', PEF: 'Parietal eye field', MT: 'Areas MT and MST', V1: 'Primary visual cortex',
  thal: 'Thalamus', IO: 'Inferior olive', cav: 'Cavernous sinus', sof: 'Superior orbital fissure', pcom: 'Third nerve near the posterior communicating artery', pons: 'Pontine tegmentum', PN: 'Pontine nuclei', sup: 'Superior division of the third nerve', inf: 'Inferior division of the third nerve', thalM: 'Medial thalamus', thalL: 'Posterolateral thalamus', thalA: 'Anterior thalamus', thalD: 'Dorsal thalamus', cap: 'Internal capsule', verg: 'Fibers that inhibit convergence', ped: 'Gaze fibers of the other hemisphere, in the midbrain', canP: 'Posterior canal', canH: 'Horizontal canal', canA: 'Anterior canal', cup: 'Cupula', utr: 'Utricle', nerves: 'Eye movement nerves outside the brainstem'
};
/* pathways for the right side; the left copy is mirrored. kind n = nerve, p = brain pathway */
const PATHS = [
  ['n3', 'n', 'Third nerve', [[-1.6, 1.5, -7], [-2.6, -1, 0], [-4, -5, 6], [-6.5, -5, 11], [-10, -5.5, 19], [-10.7, -8, 25]]],
  ['n3s', 'n', 'Third nerve, superior division', [[-10.7, -8, 25], [-11.5, -8, 29], [-14, -8, 34], [-18, -7.5, 40], [-22, -8, 45]]],
  ['n3i', 'n', 'Third nerve, inferior division', [[-10.7, -8, 25], [-11.5, -13, 29], [-13, -16, 36], [-14.6, -17.5, 43]]],
  ['n3i', 'n', 'Third nerve, inferior division', [[-10.7, -8, 25], [-11.8, -15, 30], [-17, -24, 38], [-22, -28, 46], [-27, -32, 57]]],
  ['n3x', 'n', 'Crossing superior rectus fibers', [[-1.6, 2.6, -7], [0, 1.5, -6], [2.2, 0, -2], [4, -5, 6]]],
  ['n4', 'n', 'Fourth nerve', [[1.8, -5, -8], [2.2, -8, -12.5], [0, -9.5, -15.4], [-4, -9.5, -16], [-11.5, -9, -12.5], [-15.5, -8, -5], [-14.5, -7, 5], [-11.5, -4.5, 16], [-10.5, -7, 27], [-15, -5.5, 38], [-17.5, -6, 46]]],
  ['n6', 'n', 'Sixth nerve', [[-3, -24, -9.5], [-4, -28, -4], [-5, -32, 2], [-6.5, -27, 9], [-7.5, -20, 12.5], [-8, -12, 13.5], [-9, -8.5, 19], [-12, -13, 28], [-22, -16, 35], [-33, -17, 45]]],
  ['mlf', 'p', 'Medial longitudinal fasciculus', [[3, -24, -9.5], [1, -22.5, -9.9], [-1.2, -19, -9.9], [-1.2, -12, -9], [-1.3, -4, -8], [-1.6, 1.5, -7]]],
  ['pprf6', 'p', 'PPRF to sixth nerve nucleus', [[-3.2, -18, -3], [-3.6, -21, -5], [-3, -24, -9.5]]],
  ['fef', 'p', 'Frontal eye field to opposite PPRF', [[-35, 60, 2], [-26, 38, 0], [-18, 20, 0], [-11, 5, 2], [-5, -6, 1], [0, -13, -2], [3.2, -21, -4], [3, -24, -9.5]]],
  ['pef', 'p', 'Parietal eye field to superior colliculus', [[-7, 8, -85], [-20, 28, -70], [-31, 46, -48], [-24, 26, -30], [-13, 10, -18], [-4.2, 3, -13]]],
  ['mt', 'p', 'Pursuit pathway', [[-7, 8, -85], [-30, 6, -76], [-49, 8, -56], [-32, 10, -30], [-14, 0, -4], [-7, -20, 5], [4, -24, 4], [15, -27, -7], [19, -32, -21], [8, -31, -12.5], [0, -28, -10], [-3, -24, -9.5]]],
  ['bg', 'p', 'Caudate to nigra to colliculus', [[-13, 22, 22], [-15, 8, 9], [-9, -3, 1], [-7, 1, -7], [-4.2, 3, -13]]],
  ['vest', 'p', 'Vestibulo-ocular pathway', [[-38, -27, -6], [-25, -28.5, -7], [-14, -30, -8], [-7.5, -31, -12.5], [0, -27.5, -11], [3, -24, -9.5]]],
  ['grav', 'p', 'Otolith pathway', [[-38, -28, -5], [-25, -29.5, -7], [-14, -31, -9], [-7.5, -31, -12.5], [0, -26, -11], [1.9, -14, -9], [2.2, -2, -7.6], [2.6, 5.5, -5.5]]],
  ['vert', 'p', 'Vertical saccade pathway', [[-3, 9, -3.5], [-2.4, 5, -6], [-1.6, 1.5, -7], [-1.8, -5, -8]]],
  ['pc', 'p', 'Posterior commissure', [[-2.6, 5.5, -5.5], [-2.2, 7.8, -9], [0, 8.5, -10], [2.2, 7.5, -9], [1.6, 1.5, -7]]],
  ['vtt', 'p', 'Ventral tegmental tract', [[-7.5, -31, -12.5], [-5, -23, -5], [-3, -12, -3], [-1.6, 1.5, -7]]],
  ['flocp', 'p', 'Floccular inhibition', [[-19, -32, -21], [-13, -32.5, -17], [-7.5, -31, -12.5]]],
  ['verg', 'p', 'Vergence inhibition', [[-6, 13, -5], [-4.5, 8, -4.5], [-1.5, 4, -4.5], [1, 2.4, -6], [1.6, 1.5, -7]]],
  ['nodp', 'p', 'Nodular inhibition', [[0, -27, -26], [-3, -29, -18], [-7.5, -31, -12.5]]]
];

const L = [];
const add = (id, group, name, o) => { if (o.cut.includes('n3')) o.cut.push('n3s', 'n3i'); if (o.cut.includes('n3*')) o.cut.push('n3s*', 'n3i*'); L.push(Object.assign({ id, group, name, sided: true, fix: 'L' }, o)); };
const w = (k, x) => 1 + (x - 1) * k;            /* gain slides from normal to x */
const lim = (k, x) => 50 + (x - 50) * k;        /* range slides from full to x */
const weak = (e, k, list) => list.forEach(m => { e.mus[m] = Math.min(e.mus[m], 1 - k); });
const all = (o, v, keys) => (keys || 'RLUD').split('').forEach(d => { o[d] = v; });
const blown = (q, k) => { q.base = 4 + 3 * k; q.light = 1 - k; q.near = 1 - k; };

/* ---------------- nerves, junction and muscles ---------------- */
const g1 = 'Cranial nerves and muscles';
add('cn3', g1, 'Third nerve palsy, pupil involved', {
  tag: 'CN III', demo: 'gaze', view: 'nerves', focus: 'pcom', sites: [{ p: 'pcom', r: 3 }], cut: ['n3'],
  make: (p, k) => { weak(p.R, k, ['MR', 'SR', 'IR', 'IO']); p.pto.R = k; blown(p.pup.R, k); },
  see: 'The right eye rests down and out, the lid is closed, and the pupil is large and does not react. The eye cannot move in, up or down.',
  why: [['III', 'The third nerve nucleus drives four of the six eye muscles (medial, superior and inferior rectus, inferior oblique), the lid elevator and the pupil sphincter.'],
    ['pcom', 'The nerve leaves the midbrain and runs beside the posterior communicating artery. An aneurysm here presses on the outer fibers first, and those carry the pupil.'],
    ['eye', 'Only the lateral rectus (sixth nerve) and superior oblique (fourth nerve) still pull. Together they hold the eye out, slightly down, and rolled inward.']],
  tell: 'A large pupil points to compression, classically by a posterior communicating artery aneurysm. To check the fourth nerve, ask the patient to look down. If the eye rolls inward (intorts), the fourth nerve is still working. In the model this roll grows from about 6 to about 10 degrees on attempted downgaze.',
  causes: 'Posterior communicating artery aneurysm, uncal herniation, tumor, trauma, microvascular ischemia.', refs: ['patel3', 'richards', 'jacobson'],
  tests: [['gaze', 'Watch which directions are lost'], ['light', 'The right pupil does not constrict to light'], ['vsac', 'Look for intorsion on attempted downgaze']], lift: 1
});
add('cn3p', g1, 'Third nerve palsy, pupil spared', {
  tag: 'CN III', demo: 'gaze', view: 'nerves', focus: 'cav', sites: [{ p: [-8.5, -6, 14], r: 2.6 }], cut: ['n3'],
  make: (p, k) => { weak(p.R, k, ['MR', 'SR', 'IR', 'IO']); p.pto.R = k; },
  see: 'The same down-and-out eye and closed lid, but both pupils are equal and react to light. This does not rule out an aneurysm.',
  why: [['cav', 'Ischemia of the small vessels inside the nerve injures its core, where the fibers to the muscles run.'],
    ['pcom', 'The pupil fibers lie at the surface with a separate blood supply, so they often survive.'],
    ['eye', 'The muscles fail as in any third nerve palsy, while the iris sphincter keeps working.']],
  forms: [['Pupil normal', 'The palsy is complete and the pupils are equal.'],
    ['Pupil partly spared', 'The right pupil is about 1 mm larger but still reacts to light. This is the pattern in the series of 24 patients described below.', (p, k) => { p.pup.R = { base: 4 + k, light: 1 - .3 * k, near: 1 - .3 * k }; }]],
  tell: 'A normal pupil does not rule out an aneurysm. The risk of an aneurysm differs by pattern. It is lowest when every other third nerve function is lost and the pupil is truly normal, and higher when the palsy is partial or the pupil is only relatively spared. In 24 patients whose larger pupil still reacted and was less than 2 mm wider than the other, 10 had compression (8 tumors, 2 aneurysms in the cavernous sinus) and 10 had ischemia. Neither pain nor the severity of the palsy told the two apart. In a later series of 47 isolated palsies, 19 were caused by aneurysms.',
  causes: 'Diabetes, hypertension and other microvascular disease. Compression is still possible.', refs: ['patel3', 'jacobson', 'richards'],
  tests: [['light', 'Both pupils react'], ['gaze', 'Movements are lost as in a complete palsy']], lift: 1
});
add('cn3s', g1, 'Third nerve, superior division', {
  tag: 'CN III, orbit', demo: 'vsac', view: 'orbit', focus: 'sup', sites: [{ p: 'sup', r: 2.6 }], cut: ['n3s'],
  make: (p, k) => { weak(p.R, k, ['SR']); p.pto.R = .85 * k; },
  see: 'The right lid droops and the right eye does not rise, most clearly when it is turned out. Moving down and the pupil are normal, and moving in is close to normal.',
  why: [['cav', 'At the front of the cavernous sinus the third nerve splits in two. Both parts enter the orbit through the superior orbital fissure.'],
    ['sup', 'The superior division is small and supplies only two muscles: the superior rectus and the lid elevator.'],
    ['eye', 'The medial rectus, inferior rectus, inferior oblique and pupil hang on the other division, so they keep working.']],
  tell: 'Hold the lid up to see the eye. Test elevation with the eye turned out, where the superior rectus does most of the lifting; turned in, the inferior oblique can still raise it. A complete third nerve palsy also loses adduction and depression. Myasthenia can look the same, so test for fatigue. The split is a clue to the orbit or front of the cavernous sinus but not proof: midbrain lesions have caused superior and inferior divisional palsies, because the fibers are already sorted inside the brainstem.',
  causes: 'Diabetes, trauma, inflammation or tumor at the superior orbital fissure, and occasionally a midbrain lesion.', refs: ['ksiazek', 'bregman', 'chou'],
  tests: [['vsac', 'The right eye rises poorly'], ['gaze', 'Elevation is weakest when the right eye looks out and up'], ['hsac', 'Side gaze is full, both ways'], ['light', 'Pupils are equal and react']], lift: 1
});
add('cn3i', g1, 'Third nerve, inferior division', {
  tag: 'CN III, orbit', demo: 'hsac', view: 'orbit', focus: 'inf', sites: [{ p: 'inf', r: 2.8 }], cut: ['n3i'],
  make: (p, k) => { weak(p.R, k, ['MR', 'IR', 'IO']); blown(p.pup.R, k); },
  see: 'The right eye turns out and cannot move in or down. The pupil is large and does not react. The lid is up and the eye can still rise.',
  why: [['inf', 'The inferior division supplies the medial rectus, inferior rectus and inferior oblique.'],
    ['inf', 'The fibers for the pupil travel with the branch to the inferior oblique, so the pupil is lost as well.'],
    ['sup', 'The superior division is intact, so there is no ptosis.']],
  tell: 'A large pupil and an eye that turns out with a normal lid is the signature. A compressive third nerve palsy can begin this way, so the pattern alone does not prove a benign cause.',
  causes: 'Orbital apex tumor such as schwannoma, trauma, inflammation, and rarely an immune neuropathy or a midbrain lesion.', refs: ['ksiazek', 'tian', 'go'],
  tests: [['hsac', 'The right eye does not turn in on left gaze'], ['vsac', 'It rises but does not go down'], ['light', 'Right pupil stays large']]
});
add('cn4', g1, 'Fourth nerve palsy', {
  tag: 'CN IV', demo: 'tilt', view: 'nerves', focus: 'IVx', sites: [{ p: [-14.5, -8, -8], r: 2.6 }], cut: ['n4'], torsion: 1,
  make: (p, k) => { weak(p.R, k, ['SO']); },
  see: 'The right eye sits higher and is rolled outward. The gap grows when looking left and when the head tilts right. Patients often tilt the head left to avoid double vision.',
  why: [['IV', 'The fourth nerve nucleus lies in the lower midbrain. Its fibers cross before leaving the back of the brainstem, so the left nucleus supplies the right superior oblique.'],
    ['IVx', 'It is the only cranial nerve to exit dorsally, and its long thin course around the midbrain makes it easy to injure in head trauma.'],
    ['eye', 'The superior oblique lowers the eye most when the eye is turned in, and it rolls the eye inward. Without it the eye drifts up, most in left gaze, and rolls outward.'],
    ['eye', 'On right head tilt the right eye must roll inward. The superior rectus does that alone, and it also lifts the eye. This is the Bielschowsky head tilt sign.']],
  tell: 'Skew deviation can look alike, but there the higher eye is usually rolled inward, not outward. In recent superior oblique palsy, measured elevation on 45 degree tilt averaged 8.2 degrees.',
  causes: 'Head trauma, congenital weakness that decompensates, microvascular ischemia.', refs: ['robinson', 'miller', 'brodsky'],
  tests: [['tilt', 'The right eye rises more on right tilt than on left tilt'], ['hsac', 'The gap is larger in left gaze'], ['cover', 'Watch the vertical refixation as the cover moves']]
});
add('cn6', g1, 'Sixth nerve palsy', {
  tag: 'CN VI', demo: 'hsac', view: 'nerves', focus: 'VIex', sites: [{ p: [-7.5, -20, 12.5], r: 2.6 }], cut: ['n6'],
  make: (p, k) => { weak(p.R, k, ['LR']); },
  see: 'The right eye turns in and does not move outward. The gap is widest looking right and nearly closes looking left.',
  why: [['VI', 'The sixth nerve nucleus in the lower pons drives the lateral rectus on the same side.'],
    ['VIex', 'The nerve leaves at the junction of pons and medulla, climbs the clivus and bends over the petrous ridge. That tethered course makes it vulnerable to raised intracranial pressure.'],
    ['eye', 'With no lateral rectus, the medial rectus is unopposed. The eye turns in, and cannot be pulled past the midline.']],
  tell: 'The left eye adducts normally, so this is a nerve problem. If the left eye also failed to look right, the lesion would be in the nucleus. Use the cover test: when the weak eye fixates, the deviation gets larger.',
  causes: 'In a population-based study: undetermined 26%, hypertension alone 19%, hypertension with diabetes 12%, trauma 12%, multiple sclerosis 7%, neoplasm 5%.', refs: ['patel', 'richards'],
  tests: [['hsac', 'On right gaze the left eye buries its white in the corner; the right eye stops short'], ['cover', 'Deviation grows when the weak eye must fixate'], ['doll', 'Head turning does not bring the eye out either']]
});
add('cavs', g1, 'Cavernous sinus syndrome', {
  tag: 'CN III + IV + VI', demo: 'gaze', view: 'nerves', focus: 'cav', sites: [{ p: 'cav', r: 6 }], cut: ['n3', 'n4', 'n6'],
  make: (p, k) => { weak(p.R, k * .95, ['MR', 'SR', 'IR', 'IO', 'SO', 'LR']); p.pto.R = .9 * k; p.pup.R = { base: 4 + .6 * k, light: 1 - .9 * k, near: 1 - .9 * k }; },
  see: 'The right eye barely moves in any direction and rests near the middle. The lid droops and the pupil is mid-sized and sluggish.',
  why: [['cav', 'The third, fourth and sixth nerves run together through the cavernous sinus beside the carotid artery and pituitary, along with the first division of the fifth nerve and sympathetic fibers.'],
    ['sof', 'One lesion here can stop all six muscles. No muscle can win, so the eye stays near the center.'],
    ['eye', 'The pupil may be mid-sized because both its constrictor (third nerve) and its dilator (sympathetic) supplies can be affected.']],
  tell: 'Test forehead sensation. Numbness there supports the cavernous sinus or the superior orbital fissure. Loss of vision or a bulging eye points to the orbital apex.',
  causes: 'In a series of 151 patients: tumor 30%, trauma including surgery 24%, self-limited inflammation 23%, then aneurysm, fistula and infection.', refs: ['keanecs', 'keanemulti'],
  tests: [['gaze', 'All directions are lost in one eye'], ['light', 'Sluggish right pupil']], lift: 1
});
add('nuc3', g1, 'Third nerve nucleus lesion', {
  tag: 'Midbrain', demo: 'gaze', view: 'stem', focus: 'III', sites: [{ p: 'III', r: 3 }], cut: ['n3', 'n3x'],
  make: (p, k) => { weak(p.R, k, ['MR', 'IR', 'IO', 'SR']); weak(p.L, k * .9, ['SR']); p.pto.R = .8 * k; p.pto.L = .7 * k; blown(p.pup.R, k); },
  see: 'A right third nerve palsy, plus drooping of both lids and weak upgaze of the left eye.',
  why: [['III', 'Inside the nucleus, the cells for the superior rectus send their fibers across to the opposite eye. A right nuclear lesion therefore weakens the left superior rectus.'],
    ['III', 'Crossing fibers from the left side pass through the damaged area, so the right superior rectus fails as well.'],
    ['III', 'One midline cell group supplies both lids, so ptosis is on both sides.']],
  tell: 'A third nerve palsy with a normal opposite superior rectus is not nuclear. Ptosis on one side only also argues against the nucleus.',
  causes: 'Midbrain infarction in most published cases; hemorrhage or tumor less often.', refs: ['roig', 'bogous'],
  tests: [['vsac', 'The right eye barely rises; the left rises less than it should'], ['gaze', 'Left eye elevation is weakest when that eye looks out and up; the left inferior oblique still works']], lift: 1
});
add('mfs', g1, 'Miller Fisher syndrome', {
  tag: 'Immune neuropathy, both sides', demo: 'gaze', view: 'nerves', focus: 'nerves', sided: false, sites: [{ p: 'nerves', r: 3.4 }, { p: [7.5, -12, 13], r: 3.4 }], cut: ['n3', 'n4', 'n6', 'n3*', 'n4*', 'n6*'],
  make: (p, k) => { const m = { MR: .72, LR: .9, SR: .88, IR: .72, SO: .7, IO: .85 }, n = { MR: .66, LR: .86, SR: .9, IR: .66, SO: .7, IO: .85 }; for (const q in m) { p.R.mus[q] = 1 - m[q] * k; p.L.mus[q] = 1 - n[q] * k; } p.pto.R = .42 * k; p.pto.L = .34 * k; for (const e of ['R', 'L']) p.pup[e] = { base: 4 + 1.2 * k, light: 1 - .75 * k, near: 1 - .75 * k }; },
  see: 'Both eyes move poorly in every direction, over hours to days. The lids droop and the pupils may be large and slow. The patient also walks unsteadily and has no tendon reflexes.',
  why: [['nerves', 'After an infection, antibodies form against the ganglioside GQ1b.'],
    ['nerves', 'GQ1b is concentrated where the third, fourth and sixth nerves leave the brainstem and gather their myelin. Antibodies bind there and block conduction.'],
    ['eye', 'All six muscles weaken on both sides, so the range shrinks but the eyes stay roughly straight.']],
  tell: 'The triad is ophthalmoplegia, ataxia and areflexia. Clear consciousness is a separate, useful finding. In botulism the weakness descends and reflexes may be kept. In Wernicke encephalopathy there is confusion and nystagmus. If the patient is drowsy, think of Bickerstaff brainstem encephalitis, which overlaps with this syndrome.',
  causes: 'Post-infectious. In one study 18 of 19 patients with the typical syndrome had anti-GQ1b IgG. In 50 patients, pupil changes, ptosis and facial palsy were frequent and recovery was usually good.', refs: ['fishermf', 'chiba', 'mori', 'morik', 'ito'],
  tests: [['gaze', 'Every direction is limited in both eyes'], ['light', 'Sluggish pupils'], ['doll', 'Turning the head does not help, so the fault is in the nerves']], lift: 1
});
add('mg', g1, 'Ocular myasthenia gravis', {
  tag: 'Neuromuscular junction', demo: 'fatigue', view: 'orbit', focus: 'eye', sites: [{ p: [-28, -8, 54], r: 5 }, { p: [28, -8, 54], r: 5 }], cut: [],
  make: (p, k) => { p.R.mus.SR = 1 - .35 * k; p.R.mus.MR = 1 - .4 * k; p.R.mus.LR = 1 - .15 * k; p.L.mus.SR = 1 - .15 * k; p.L.mus.LR = 1 - .35 * k; p.pto.R = .32 * k; p.pto.L = .12 * k; p.fatigue = k; },
  see: 'Drooping lids and misaligned eyes that worsen while the patient keeps looking up, then recover with rest. The pattern need not fit any single nerve, and the pupils are normal.',
  why: [['eye', 'Antibodies reduce the acetylcholine receptors at the junction between nerve and muscle, so each impulse has less safety margin.'],
    ['eye', 'With sustained effort less transmitter is released per impulse, more fibers drop out, and the lid and eyes sink.'],
    ['eye', 'Rest lets the junction recover, so the signs change within minutes.']],
  tell: 'Fatigue and variability are the clue. Myasthenia never affects the pupil, and it can imitate almost any pattern in this list. The fatigue shown here is sped up.',
  causes: 'Autoimmune, most often against the acetylcholine receptor.', refs: ['kaminski'],
  tests: [['fatigue', 'Lids and eyes sink during sustained upgaze, then recover'], ['light', 'Pupils are normal'], ['gaze', 'The misalignment fits no single nerve']], sided: true
});
add('ted', g1, 'Thyroid eye disease', {
  tag: 'Muscle restriction', demo: 'vsac', view: 'orbit', focus: 'eye', sites: [{ p: [-31, -27, 52], r: 6 }, { p: [31, -27, 52], r: 5 }], cut: [],
  make: (p, k) => { p.R.res = { IR: { k: 9 * k, slack: 6 - 10 * k }, MR: { k: 1.4 * k, slack: 6 } }; p.L.res = { IR: { k: .2 * k, slack: 6 } }; p.ret.R = .85 * k; p.ret.L = .55 * k; p.prop.R = 5 * k; p.prop.L = 3 * k; },
  see: 'Staring, retracted lids and prominent eyes. The right eye sits low and will not go up, as if held on a leash.',
  why: [['eye', 'Inflammation swells and then scars the eye muscles, the inferior rectus and medial rectus most often.'],
    ['eye', 'The nerve and brain send a normal upward command, but the stiff inferior rectus cannot lengthen, so the eye stops.'],
    ['eye', 'It looks like a weak elevator, yet the fault is a tight depressor.']],
  tell: 'Restriction resists even when the eye is moved with forceps (forced duction test). A nerve palsy does not. Lid retraction rather than ptosis is the other giveaway.',
  causes: 'Graves disease; sometimes with normal or low thyroid function.', refs: ['bahn', 'demer'],
  tests: [['vsac', 'The right eye stops early in upgaze'], ['dollv', 'Head movement cannot bring it up'], ['gaze', 'Compare all directions']]
});
add('duane', g1, 'Duane syndrome, type 1', {
  tag: 'Congenital miswiring', demo: 'hsac', view: 'orbit', focus: 'eye', sites: [{ p: 'VI', r: 2.6 }], cut: ['n6'],
  make: (p, k) => { weak(p.R, k, ['LR']); p.R.duane = k; },
  see: 'The right eye does not move out. When it moves in, it pulls back into the orbit and the lid opening narrows. The eyes are nearly straight ahead.',
  why: [['VI', 'The sixth nerve does not form.'],
    ['eye', 'A branch of the third nerve grows into the lateral rectus instead.'],
    ['eye', 'So whenever the medial rectus contracts, the lateral rectus contracts too. The two pull against each other and drag the eye backward.']],
  tell: 'An acquired sixth nerve palsy has a clear inward turn and no retraction. Duane patients rarely complain of double vision.',
  causes: 'Congenital. An MRI study of type 1 cases found the sixth nerve absent and the lateral rectus supplied by the third nerve.', refs: ['xia', 'demerd'],
  tests: [['hsac', 'Watch the lid opening narrow as the right eye turns in']]
});

/* ---------------- pons ---------------- */
const g2 = 'Pons and horizontal gaze';
add('ino', g2, 'Internuclear ophthalmoplegia', {
  tag: 'MLF', demo: 'hsac', view: 'stem', focus: 'MLF', sites: [{ p: 'MLF', r: 2.2 }], cut: ['mlf'],
  make: (p, k) => { p.ino.R = k; },
  see: 'On looking left, the right eye is slow or fails to turn in, and the left eye beats outward (abducting nystagmus). Convergence still brings the right eye in.',
  why: [['VIx', 'To look left, the left sixth nerve nucleus sends two signals: one to the left lateral rectus, and one up to the right medial rectus.'],
    ['MLF', 'The second signal crosses at once and climbs in the right medial longitudinal fasciculus. A lesion here stops it.'],
    ['III', 'The right third nerve nucleus and medial rectus are healthy, and convergence reaches them by another route, so the eye can still turn in for near.'],
    ['eyeL', 'The brain pushes harder to move the slow eye. The left eye gets the same extra push, overshoots and drifts back, which looks like nystagmus.']],
  forms: [['Eyes level', 'The two eyes are level when looking ahead.'],
    ['With a skew', 'The right eye, on the side of the lesion, sits higher, and both eyes are rolled to the left.', (p, k) => { p.off.R.v = 2.5 * k; p.off.L.v = -2.5 * k; p.off.R.t = p.off.L.t = -4 * k; }]],
  tell: 'The side is named after the eye that fails to turn in. A skew can come with it, with the higher eye on the side of the lesion. Mild cases show only slow adduction on quick back-and-forth saccades: lower the severity and watch the trace.',
  causes: 'In 410 hospital inpatients: infarction 38%, multiple sclerosis 34%, other causes 28%. The infarcts were unilateral in 87%.', refs: ['keaneino', 'frohman', 'brandt'],
  tests: [['hsac', 'Slow, short adduction of the right eye on left gaze'], ['near', 'Convergence is preserved'], ['doll', 'Head turning does not help']]
});
add('webino', g2, 'Bilateral INO with exotropia (WEBINO)', {
  tag: 'Both MLFs', demo: 'hsac', view: 'stem', focus: 'MLF', sided: false, fix: 'R', sites: [{ p: [0, -8, -8.6], r: 3.2 }], cut: ['mlf', 'mlf*'],
  make: (p, k) => { p.ino.R = p.ino.L = k; p.off.R.h = 9 * k; p.off.L.h = -9 * k; p.vergain = 1 - .9 * k; },
  see: 'Both eyes rest outward. Neither turns in on side gaze, and the outward-moving eye beats.',
  why: [['MLF', 'The two medial longitudinal fasciculi run side by side near the midline, so one small lesion can take both.'],
    ['III', 'Neither medial rectus gets its signal for side gaze.'],
    ['eye', 'Loss of inward tone lets both eyes drift apart. Why some patients turn out and others stay straight is still debated.']],
  tell: 'Two separate third nerve palsies would also affect lids, pupils and vertical movement. Here those are normal.',
  causes: 'Multiple sclerosis and brainstem infarction.', refs: ['wu', 'johnston', 'keaneino'],
  tests: [['hsac', 'Adduction fails on both sides'], ['near', 'Convergence is lost in this example'], ['cover', 'Large outward deviation']]
});
add('nuc6', g2, 'Sixth nerve nucleus lesion', {
  tag: 'Abducens nucleus', demo: 'hsac', view: 'stem', focus: 'VI', sites: [{ p: 'VI', r: 2.8 }], cut: ['n6', 'mlf*', 'pprf6'],
  make: (p, k) => { p.sac.R = lim(k, 1); p.pur.R = lim(k, 1); p.vor.R = lim(k, 2); },
  see: 'Neither eye can look right. The eyes stay aligned, so there is no double vision. Turning the head does not help.',
  why: [['VI', 'The nucleus holds two sets of cells: motor neurons for the right lateral rectus, and internuclear neurons that tell the left medial rectus to follow.'],
    ['MLF', 'Losing both means both eyes stop together, which is a gaze palsy and not a sixth nerve palsy.'],
    ['VI', 'All commands for right gaze (saccade, pursuit and vestibular) converge here, so every kind of movement is lost.']],
  tell: 'Head turning fails here but works in a PPRF lesion. The facial nerve loops around this nucleus, so look for facial weakness on the same side.',
  causes: 'Pontine infarction, demyelination, tumor, Wernicke encephalopathy, Moebius syndrome.', refs: ['meienberg', 'wall'],
  tests: [['hsac', 'Both eyes stop at the midline'], ['doll', 'Head turning does not cross the midline either']]
});
add('pprf', g2, 'PPRF lesion', {
  tag: 'Pontine reticular formation', demo: 'doll', view: 'stem', focus: 'PPRF', sites: [{ p: 'PPRF', r: 3 }], cut: ['pprf6'],
  make: (p, k) => { p.sac.R = lim(k, 2); p.sv.R = w(k, .25); p.pur.R = lim(k, 25); },
  see: 'The patient cannot make a fast eye movement to the right. Slow head turning still drives both eyes fully to the right.',
  why: [['PPRF', 'The paramedian pontine reticular formation holds the burst neurons that fire the pulse for every horizontal saccade to the same side.'],
    ['VI', 'The sixth nerve nucleus below is intact, so it can still answer to other inputs.'],
    ['VN', 'The vestibular signal reaches that nucleus directly, bypassing the PPRF. That is why the head-turning maneuvre works.']],
  tell: 'A nuclear sixth lesion loses both. In two patients with pontine ischemic damage, saccades were slow while pursuit, vestibular movements, gaze holding and vergence were kept. Large acute lesions often take several systems at once.',
  causes: 'Pontine infarction or hemorrhage, demyelination, hypoxic injury after cardiac surgery.', refs: ['hanson', 'ramat'],
  tests: [['hsac', 'No saccade past the midline to the right'], ['doll', 'Head turning brings both eyes across']]
});
add('oneh', g2, 'One-and-a-half syndrome', {
  tag: 'VI nucleus or PPRF + MLF', demo: 'hsac', view: 'stem', focus: 'VI', sites: [{ p: [-2.2, -20.5, -9.3], r: 3.6 }], cut: ['n6', 'mlf', 'mlf*', 'pprf6'],
  make: (p, k) => { p.sac.R = lim(k, 1); p.pur.R = lim(k, 1); p.vor.R = lim(k, 2); p.ino.R = k; p.off.L.h = -6 * k; },
  see: 'The right eye does not move sideways at all. The left eye can only move outward, and it beats as it does so.',
  why: [['VI', 'The right gaze center is destroyed, so neither eye looks right. That is the "one".'],
    ['MLF', 'The right medial longitudinal fasciculus runs next to it. Losing it stops the right eye turning in on left gaze. That is the "half".'],
    ['eyeL', 'The only horizontal movement that remains is abduction of the left eye.']],
  tell: 'Vertical movement and convergence are usually kept. Add a facial palsy on the same side and it is called eight-and-a-half syndrome.',
  causes: 'In the original 20-case series 14 patients had multiple sclerosis; pontine stroke is the other common cause.', refs: ['wall'],
  tests: [['hsac', 'Count what remains: only left eye abduction'], ['near', 'Convergence is kept'], ['vsac', 'Vertical movement is normal']]
});
add('upbeat', g2, 'Upbeat nystagmus', {
  tag: 'Ventral tegmental tract', demo: 'fix', view: 'stem', focus: 'pons', sided: false, sites: [{ p: [0, -15, -3], r: 3.2 }], cut: ['vtt', 'vtt*'],
  make: (p, k) => { p.bias.v = -7 * k; p.alex = .02; },
  see: 'The eyes drift down and jump back up, over and over, even looking straight ahead.',
  why: [['VN', 'The upward pathway from the superior vestibular nucleus climbs through the ventral tegmental tract to the third nerve nucleus.'],
    ['pons', 'A lesion in the pons lowers the drive to the muscles that lift the eyes.'],
    ['III', 'The balance tips downward, so the eyes drift down. Each quick phase brings them back up, and nystagmus is named after the quick phase.']],
  tell: 'Upbeat usually grows in upgaze, downbeat in downgaze and to the sides. A lesion in the lower medulla can also give upbeat nystagmus.',
  causes: 'Pontine or medullary stroke, demyelination, Wernicke encephalopathy, tumor.', refs: ['pierrotv'],
  tests: [['fix', 'Slow drift down, quick beat up'], ['vsac', 'Compare upgaze and downgaze']]
});
add('bob', g2, 'Ocular bobbing', {
  tag: 'Central pons', demo: 'fix', view: 'stem', focus: 'pons', sided: false, sites: [{ p: [0, -20, -4], r: 7 }], cut: ['pprf6', 'pprf6*', 'mlf', 'mlf*', 'n6', 'n6*'],
  make: (p, k) => { for (const o of ['sac', 'pur', 'vor']) { p[o].R = lim(k, 1); p[o].L = lim(k, 1); } p.sac.U = p.sac.D = p.pur.U = p.pur.D = lim(k, 3); p.bob = 1; p.bobA = 16 * k; p.still = 1; for (const e of ['R', 'L']) { p.pup[e] = { base: 4 - 2.1 * k, light: .5, near: 0 }; p.pto[e] = .12; } },
  see: 'Both eyes drop quickly, pause, then drift slowly back to the middle, again and again. They do not move sideways, even when the head is turned. The patient is usually in coma, with tiny pupils.',
  why: [['pons', 'A large lesion in the middle of the pons destroys both horizontal gaze centers, so no sideways movement is left.'],
    ['riMLF', 'The midbrain centers for vertical movement sit above the damage and survive.'],
    ['eye', 'What remains is vertical. Why it takes the form of a quick drop with a slow return is not settled.']],
  tell: 'Fast down, slow up is bobbing. Slow down, fast up is dipping, shown as its own lesion. The other two forms are reverse bobbing (fast up, slow down) and reverse dipping (slow up, fast down). If sideways movement is preserved, it is atypical bobbing, which localizes less well. Downbeat nystagmus is the other way round: the slow phase goes up first.',
  causes: 'Pontine hemorrhage or infarction from basilar occlusion; also cerebellar hemorrhage pressing on the pons, encephalitis and metabolic coma.', refs: ['bobbing', 'susac', 'mehler'],
  tests: [['fix', 'Fast drop, slow return'], ['doll', 'No sideways movement with head turning'], ['light', 'Pinpoint pupils that still react a little']], lift: 1,
  tracts: [['Both PPRF and sixth nerve nuclei', 'No horizontal gaze, voluntary or reflex'], ['Both corticospinal tracts', 'Quadriplegia, extensor posturing'], ['Sympathetic fibers descending in the tegmentum', 'Pinpoint pupils'], ['Reticular activating system', 'Coma. If it is spared, think of locked-in syndrome: ask the patient to look up'], ['Midbrain vertical gaze centers (spared)', 'Vertical movements remain']]
});
add('dip', g2, 'Ocular dipping (inverse bobbing)', {
  tag: 'Diffuse, often anoxic', demo: 'fix', view: 'cortex', focus: 'caud', sided: false, sites: [{ p: [-35, 40, -20], r: 13 }, { p: [35, 40, -20], r: 13 }, { p: 'caud', r: 6 }, { p: [13, 22, 22], r: 6 }], cut: [],
  make: (p, k) => { p.sac.R = p.sac.L = lim(k, 4); p.pur.R = p.pur.L = lim(k, 4); p.sac.U = p.sac.D = p.pur.U = p.pur.D = lim(k, 3); p.bob = 2; p.bobA = 18 * k; p.still = 1; p.pto.R = p.pto.L = .12; },
  see: 'Both eyes sink slowly, stay down, then flick back up. Turning the head still moves the eyes fully sideways. The patient is in coma.',
  why: [['caud', 'The usual setting is loss of oxygen, which injures the cortex and basal ganglia widely.'],
    ['PPRF', 'The brainstem is largely intact, so head turning still drives the eyes.'],
    ['riMLF', 'Input from above to the vertical gaze centers is lost and the eyes sink. The exact mechanism is unknown.']],
  tell: 'Test head turning. Full horizontal movement argues against the pontine lesion that causes bobbing.',
  causes: 'Anoxic brain injury, prolonged status epilepticus, metabolic coma.', refs: ['mehler', 'susac'],
  tests: [['fix', 'Slow sink, fast return'], ['doll', 'Full horizontal movement with head turning']], lift: 1
});
const FL = { tag: 'Saccade generator', demo: 'fix', view: 'stem', focus: 'PPRF', sided: false, sites: [{ p: [0, -22, -5], r: 2.8 }, { p: 'fast', r: 2.6 }, { p: [4, -20, -32], r: 2.6 }], cut: [],
  why: [['PPRF', 'Burst neurons for opposite directions inhibit each other, which makes the circuit prone to oscillate.'],
    ['PPRF', 'Omnipause neurons and other inhibitory inputs normally hold it still between saccades.'],
    ['fast', 'If burst cells become too excitable, or inhibition drops, each saccade may trigger the next. Loss of cerebellar control has also been proposed.']],
  tell: 'Nystagmus has a slow drift; these oscillations are fast in both directions with no pause between saccades. Flutter stays horizontal; opsoclonus goes in every direction. The trace here is schematic: its speed profile has not been checked against recordings. The omnipause theory is not settled, because monkeys with omnipause lesions made slow saccades and did not oscillate.',
  causes: 'Most often parainfectious or paraneoplastic (neuroblastoma in children; small cell lung, breast or ovarian cancer in adults). Less often toxic, metabolic, traumatic or unexplained.', refs: ['grossman', 'shaikhm', 'kaneko', 'ramat'],
  tests: [['fix', 'Fixation is broken by oscillations'], ['hsac', 'Oscillations continue around each saccade']] };
add('flut', g2, 'Ocular flutter', Object.assign({}, FL, {
  make: (p, k) => { p.osc = 'flutter'; p.oscA = 1 + 4 * k; },
  see: 'Bursts of rapid back-to-back saccades, side to side only, with no pause between them.'
}));
add('opso', g2, 'Opsoclonus', Object.assign({}, FL, {
  make: (p, k) => { p.osc = 'opso'; p.oscA = 1.5 + 4.5 * k; },
  see: 'Rapid back-to-back saccades with no pause between them, in every direction: horizontal, vertical and torsional.'
}));

/* ---------------- midbrain ---------------- */
const g3 = 'Midbrain and vertical gaze';
add('rimlf', g3, 'Vertical saccade palsy (riMLF)', {
  tag: 'riMLF, both sides', demo: 'vsac', view: 'stem', focus: 'riMLF', sided: false, sites: [{ p: 'riMLF', r: 2.4 }, { p: [3, 9, -3.5], r: 2.4 }], cut: ['vert', 'vert*'],
  make: (p, k) => { p.sac.U = lim(k, 6); p.sac.D = lim(k, 2); p.sv.U = w(k, .25); p.sv.D = w(k, .15); },
  see: 'The eyes cannot jump up or down on command, but slow head nodding still moves them fully. Horizontal movement is normal.',
  why: [['riMLF', 'The rostral interstitial nucleus of the MLF holds the burst neurons for vertical and torsional saccades.'],
    ['riMLF', 'Each side drives the elevators of both eyes but the depressors on one side only, so partial damage tends to hit downward saccades hardest.'],
    ['VN', 'Vestibular signals reach the third and fourth nerve nuclei by another route, so head movement still works.']],
  tell: 'If head nodding works, the nerves and muscles are fine and the problem is above the nuclei.',
  causes: 'Infarction in the artery of Percheron territory (often with drowsiness), and degenerative disease.', refs: ['buttner', 'bhid', 'suzuki'],
  tests: [['vsac', 'Vertical saccades are slow and short'], ['dollv', 'Nodding the head gives a full range'], ['hsac', 'Horizontal saccades are normal']]
});
add('pari', g3, 'Dorsal midbrain (Parinaud) syndrome', {
  tag: 'Posterior commissure', demo: 'vsac', view: 'stem', focus: 'PC', sided: false, sites: [{ p: 'PC', r: 3.6 }], cut: ['pc'],
  make: (p, k) => { p.sac.U = lim(k, 4); p.pur.U = lim(k, 6); p.sv.U = w(k, .5); p.crn = k; p.ret.R = p.ret.L = .8 * k; for (const e of ['R', 'L']) p.pup[e] = { base: 4 + 1.8 * k, light: 1 - .9 * k, near: 1.5 }; },
  see: 'Upgaze is lost. Trying to look up makes the eyes jerk inward and back into the orbits. The lids are pulled up, and the pupils react to near but not to light.',
  why: [['PC', 'Fibers for upward gaze cross in the posterior commissure, just in front of the pineal gland. Pressure from behind stops upgaze first.'],
    ['III', 'The effort to look up spills into convergence bursts, giving convergence-retraction nystagmus. One recorded patient had movements that matched vergence, not opposing saccades.'],
    ['PC', 'Pupil fibers for light pass through the same dorsal area, while those for near run deeper, so the two reactions separate.'],
    ['PC', 'Loss of inhibition to the lid elevator raises the lids (Collier sign).']],
  tell: 'In 206 patients: abnormal pupils in 198, limited vertical gaze in 180, lid retraction in 83 and convergence-retraction in 71.',
  causes: 'In that series: hydrocephalus 80, stroke 53, tumor 45 (classically pineal).', refs: ['keanepre', 'rambold', 'bhid'],
  tests: [['vsac', 'Attempted upgaze triggers convergence and retraction'], ['light', 'Poor reaction to light'], ['near', 'Brisk reaction to near'], ['dollv', 'Head movement brings the eyes up']]
});
add('psp', g3, 'Progressive supranuclear palsy', {
  tag: 'Midbrain degeneration', demo: 'vsac', view: 'stem', focus: 'riMLF', sided: false, sites: [{ p: 'riMLF', r: 3.4 }, { p: [3, 9, -3.5], r: 3.4 }, { p: 'SC', r: 2.6 }, { p: [4.2, 3, -13], r: 2.6 }], cut: ['vert', 'vert*'],
  make: (p, k) => { p.sac.U = lim(k, 15); p.sac.D = lim(k, 14); p.pur.U = lim(k, 20); p.pur.D = lim(k, 20); p.sv.U = p.sv.D = w(k, .12); p.sg.U = p.sg.D = w(k, .5); p.sv.R = p.sv.L = w(k, .65); p.sg.R = p.sg.L = w(k, .75); p.swj = 1.6 * k; p.vergain = 1 - .75 * k; p.ret.R = p.ret.L = .4 * k; all(p.pg, w(k, .6)); },
  see: 'Vertical saccades are slow and small. Fixation is broken by small sideways square wave jerks, and convergence is poor.',
  why: [['riMLF', 'Tau disease in the upper midbrain damages the vertical burst neurons, so vertical saccades slow down before range is lost.'],
    ['SC', 'Loss of fixation control lets small intrusive saccades through. These are the square wave jerks.'],
    ['VN', 'The vestibular route is spared for a long time, so tilting the head still moves the eyes further than a command does.']],
  tell: 'In Parkinson disease saccades are small but not slow. Watch the slope of the vertical trace: slow vertical saccades favor PSP. In recordings, horizontal saccades were slower too, but much less so.',
  causes: 'Neurodegenerative tauopathy. Early falls are typical.', refs: ['chen', 'ramat'],
  tests: [['vsac', 'Slow, short vertical saccades'], ['fix', 'Square wave jerks'], ['dollv', 'A larger range with head movement'], ['near', 'Weak convergence']]
});
add('inc', g3, 'See-saw nystagmus (jerk)', {
  tag: 'Interstitial nucleus of Cajal', demo: 'fix', view: 'stem', focus: 'INC', torsion: 1, sites: [{ p: 'INC', r: 2.6 }], cut: ['grav*'],
  make: (p, k) => { p.seesaw = 6 * k; },
  see: 'One eye rises and rolls inward while the other falls and rolls outward, then both flick back.',
  why: [['INC', 'The interstitial nucleus of Cajal holds vertical and torsional eye position steady, like a memory for that direction.'],
    ['INC', 'When one side fails, the eyes drift in torsion, with one going up and the other down.'],
    ['riMLF', 'The neighbouring riMLF still makes quick phases, which reset the drift. The upper poles beat toward the side of the lesion.']],
  tell: 'A smooth see-saw without quick phases points to a large midline mass near the pituitary, often with bitemporal field loss. The jerk form shown here comes from a one-sided lesion.',
  causes: 'Meso-diencephalic infarct or hemorrhage.', refs: ['halmagyis', 'bhid'],
  tests: [['fix', 'Turn on torsion marks and compare the two eyes']]
});
add('opt', g3, 'Oculopalatal tremor', {
  tag: 'Brainstem injury, then the olives', demo: 'fix', view: 'olive', focus: 'IO', sided: false, sites: [{ p: [0, -21, -11], r: 3.6, t: 'First: the injury' }, { p: 'IO', r: 3, late: 1, t: 'Months later: olive' }, { p: [5, -41, -4], r: 3, late: 1 }], cut: [], torsion: 1,
  make: (p, k) => { p.osc = 'pend'; p.oscA = 5 * k; },
  see: 'Smooth, irregular to-and-fro movement at about 2 cycles per second. It is mostly vertical and torsional here, but it can go in any direction, differs between patients, and may not match in the two eyes. The palate moves in a similar rhythm.',
  why: [['fast', 'First, a lesion cuts the pathway from the deep cerebellar nuclei to the inferior olive, often in the central tegmental tract. The olive loses its inhibition.'],
    ['IO', 'Over the following months the olive swells. In the leading model its cells become electrically coupled and fire together at 1 to 3 cycles per second.'],
    ['floc', 'The same model proposes that the cerebellar cortex learns this rhythm and amplifies it, which makes the eyes swing.']],
  tell: 'Pendular nystagmus has no quick phase. The delay of weeks to months after a brainstem bleed is typical.',
  causes: 'Pontine or cerebellar hemorrhage or infarct, usually weeks to months earlier.', refs: ['shaikho'],
  tests: [['fix', 'Pendular movement at about 2 per second']]
});

/* ---------------- inner ear ---------------- */
const g0 = 'Inner ear and vestibular nerve', g4 = 'Medulla and otolith pathway';
const bppv = (id, name, canal, o) => add(id, g0, name, Object.assign({ tag: 'BPPV', view: 'ear', focus: 'lab', sites: [{ p: 'lab', r: 6 }], cut: [], torsion: 1, bppv: canal, loc: 'P',
  make: (p, k) => { p.ear = { side: 'R', canal, stuck: o.stuck ? 1 : 0, amp: .4 + 1.4 * k }; } }, o));
bppv('bppvp', 'BPPV, posterior canal', 'posterior', {
  demo: 'dhA', focus: 'canP',
  see: 'Nothing at rest. On Dix-Hallpike with the right ear down, after a short delay the eyes beat upward and roll toward the right ear. It builds, fades, and reverses on sitting up.',
  why: [['utr', 'Calcium carbonate crystals (otoconia) break off the utricle and fall into the posterior canal, the lowest point of the inner ear when upright.'],
    ['canP', 'Lying back with the right ear down turns the canal so that the crystals slide away from the cupula. One proposed reason for the delay is the time crystals need to settle through the wide ampulla before they reach the narrow duct, where their effect is larger.'],
    ['cup', 'The moving crystals drag fluid and bend the cupula. Flow away from the cupula excites this canal.'],
    ['eye', 'The posterior canal drives the superior oblique on its own side and the inferior rectus of the other eye. The eyes drift down and roll away from the right ear; the quick phases beat up and toward it.']],
  tell: 'Upbeat plus torsion toward the lower ear, delayed, under a minute, and in patients weaker with repetition (the tool resets the crystals each time, so it cannot show that). If it is purely vertical, has no delay, does not fade or persists after good maneuvers, look for a cerebellar or brainstem lesion.',
  causes: 'Mostly no cause is found. Head injury, vestibular neuritis, age and long bed rest are recognized triggers. The posterior canal is involved most often.',
  tests: [['dhA', 'Right ear down: this side should provoke it'], ['dhO', 'Left ear down: nothing'], ['roll', 'Little or nothing in the roll test']],
  treat: ['epley', 'semont'], note: 'Epley moves the crystals stepwise around the canal to the utricle. In the first report of 30 patients all cleared, and 30% later relapsed. The US guideline strongly recommends repositioning, and strongly recommends against restricting posture afterwards.', refs: ['barany', 'guide', 'epley', 'semont', 'squires']
});
bppv('bppvh', 'BPPV, horizontal canal (geotropic)', 'horizontal', {
  demo: 'roll', focus: 'canH',
  see: 'In the supine roll test the eyes beat toward the ground on both sides: right-beating with the right ear down, left-beating with the left ear down. It starts within a few seconds, lasts under a minute, and is stronger with the right ear down.',
  why: [['canH', 'Crystals lie free in the long back arm of the horizontal canal.'],
    ['cup', 'With the right ear down they slide toward the cupula. In this canal flow toward the cupula excites, so the eyes beat to the right.'],
    ['canH', 'With the left ear down they slide away from the cupula, which inhibits the canal, so the eyes beat to the left.'],
    ['VN', 'Excitation is a stronger signal than inhibition (Ewald second law). So the stronger side is the affected ear.']],
  forms: [['', 'A clear difference between the two sides. In the trial cited below, 17% of patients had equal nystagmus on both sides.']],
  tell: 'Geotropic means beating toward the ground. The stronger side is affected. If both sides look equal, use bow and lean: with free crystals the eyes beat toward the affected ear on bowing.',
  causes: 'As for the posterior canal. It can also appear just after an Epley maneuver when crystals fall into the wrong canal.',
  tests: [['roll', 'Beats toward the ground, stronger with the right ear down'], ['bow', 'Bowing: beats right. Leaning: beats left'], ['dhA', 'Dix-Hallpike gives mostly horizontal nystagmus, or none']],
  treat: ['lempert', 'gufoni'], note: 'In a randomized trial of 170 patients, barbecue rotation cleared 69% and Gufoni 61% after up to two attempts on the first day, against 35% with a sham.', refs: ['barany', 'kimgeo', 'lempert', 'choung', 'han']
});
bppv('bppva', 'BPPV, horizontal canal (apogeotropic)', 'horizontal', {
  demo: 'roll', focus: 'cup', stuck: 1,
  see: 'In the supine roll test the eyes beat away from the ground on both sides, and keep going while the position is held. It is weaker with the right ear down, which is the affected side.',
  why: [['cup', 'Crystals cling to the cupula and make it heavy (cupulolithiasis), or lie in the short front arm beside it.'],
    ['cup', 'With the right ear down the heavy cupula sags away from the utricle. That inhibits the canal, and the eyes beat to the left, away from the ground.'],
    ['cup', 'With the left ear down it sags toward the utricle and excites the canal, so the eyes beat right, more strongly.'],
    ['cup', 'The crystals are not travelling, so there is little or no delay. In patients the nystagmus lasts more than a minute: it often builds over about 30 seconds, then fades over several minutes.']],
  forms: [['', 'Crystals stuck to the cupula. The nystagmus builds and then fades while the position is held, about six times faster than in patients.']],
  tell: 'The affected ear is the one with the WEAKER nystagmus. Central lesions, mainly of the cerebellum, can also give apogeotropic nystagmus. Suspect one if there are other signs or if maneuvers fail.',
  causes: 'As for other canals.',
  tests: [['roll', 'Beats away from the ground, stronger with the left ear down'], ['bow', 'Bowing: beats left. Leaning: beats right']],
  treat: ['gufonia', 'shake', 'lempert'], note: 'First free the crystals, then clear them. In a randomized trial of 157 patients, Gufoni toward the affected side worked in 73% and head shaking in 62%, against 35% with a sham. In that trial about half of all patients passed through the geotropic form. In this model both steps always lead there; repeat the roll test, then finish with the barbecue roll.', refs: ['barany', 'kimapo', 'choung', 'han', 'joshi']
});
bppv('bppvs', 'BPPV, anterior canal', 'anterior', {
  demo: 'hang', focus: 'canA',
  see: 'With the head hanging straight back the eyes beat downward, with a small roll toward the right ear. Dix-Hallpike to either side may bring it out.',
  why: [['canA', 'The anterior canal is the highest part of the inner ear when upright, so crystals rarely stay in it. This form is uncommon.'],
    ['canA', 'With the head hanging the canal is upside down and the crystals slide away from the cupula, which excites it.'],
    ['eye', 'The anterior canal drives the superior rectus on its own side and the inferior oblique of the other eye. The eyes drift up and beat down.']],
  tell: 'This is a diagnosis of exclusion. Positional downbeat nystagmus is more worrying for a lesion of the cerebellum or craniocervical junction: look for other cerebellar or brainstem signs.',
  causes: 'As for other canals.',
  tests: [['hang', 'Downbeat with the head hanging'], ['dhA', 'May also provoke downbeat'], ['dhO', 'Compare the other side']],
  treat: ['yacovino'], note: 'The deep head hanging maneuver does not need the side to be known. The first report covered 13 patients, all of whom improved; there was no control group.', refs: ['barany', 'yacovino', 'joshi']
});
add('vn', g0, 'Vestibular neuritis', {
  tag: 'CN VIII', demo: 'hit', view: 'nerves', focus: 'lab', sites: [{ p: [-25, -28.5, -7], r: 4 }], cut: ['vest'], torsion: 1,
  make: (p, k) => { p.bias.h = 7 * k; p.bias.t = 4 * k; p.alex = .025; p.periph = 1; p.vert = 1; p.vg.R = w(k, .15); },
  see: 'The eyes drift right and beat left, with a rolling component. A quick head turn to the right drags the eyes off target, and a catch-up saccade follows.',
  why: [['lab', 'Each inner ear fires all the time. Equal firing on both sides means "head still".'],
    ['VN', 'When the right nerve goes silent, the imbalance reads as a head turn to the left. The reflex moves the eyes slowly right, and quick phases beat left.'],
    ['lab', 'A quick turn to the right needs the right ear. The reflex is too weak, the eyes travel with the head, and then jump back to the target. That is a positive head impulse test.']],
  tell: 'Peripheral pattern: abnormal head impulse, nystagmus that always beats the same way, and no skew. In 101 patients at risk of stroke, a normal head impulse, direction-changing nystagmus or skew was 100% sensitive and 96% specific for stroke. Removing fixation makes the nystagmus stronger.',
  causes: 'Presumed viral or post-viral inflammation of the vestibular nerve.', refs: ['halmagyih', 'kattah', 'baloh'],
  tests: [['hints', 'Peripheral pattern on HINTS'], ['hit', 'After a head turn to the right, the eyes jump back to the left; left turns are normal'], ['fix', 'Left-beating nystagmus; try removing fixation'], ['hsac', 'Stronger looking left, never reverses']]
});
add('bvp', g0, 'Bilateral vestibular loss', {
  tag: 'Both labyrinths', demo: 'hit', view: 'nerves', focus: 'lab', sided: false, sites: [{ p: 'lab', r: 6 }, { p: [38, -27, -6], r: 6 }], cut: ['vest', 'vest*'],
  make: (p, k) => { all(p.vg, w(k, .15)); },
  see: 'The eyes look normal at rest. Quick head turns to either side drag the eyes off target, and they jump back.',
  why: [['lab', 'Both ears fail about equally, so there is no imbalance and no nystagmus.'],
    ['VN', 'Without the reflex the eyes cannot counter fast head movement, so the world seems to bounce when walking (oscillopsia).']],
  tell: 'Do the head impulse test both ways. If both are abnormal and the chronic symptoms fit, bilateral vestibulopathy is probable. The symptoms are unsteadiness when standing or walking, plus oscillopsia or blur on movement, or worsening in the dark or on uneven ground, with none while sitting or lying still. Definite disease needs a laboratory measure on both sides: a horizontal reflex gain below 0.6 on video or coil testing is one route, caloric or rotary chair testing are others. You cannot read a gain from watching the eyes.',
  causes: 'Aminoglycoside toxicity, bilateral Meniere disease, meningitis, genetic and degenerative causes; often unknown.', refs: ['strupp', 'halmagyih'],
  tests: [['hit', 'Catch-up saccades in both directions'], ['fix', 'Steady at rest']]
});

/* ---------------- medulla ---------------- */
add('skew', g4, 'Skew deviation and ocular tilt reaction', {
  tag: 'Otolith pathway', demo: 'cover', view: 'stem', focus: 'VN', sites: [{ p: 'VN', r: 3.2 }], cut: ['grav'], torsion: 1,
  make: (p, k) => { p.off.R.v = -4 * k; p.off.L.v = 4 * k; p.off.R.t = 7 * k; p.off.L.t = 6 * k; p.roll = 12 * k; },
  see: 'The head tilts right, the right eye sits lower than the left, and both eyes roll toward the right.',
  why: [['lab', 'The otolith organs sense head tilt. Their signal enters the vestibular nuclei and crosses in the lower pons, then climbs to the interstitial nucleus of Cajal.'],
    ['VN', 'Cut on the right, below the crossing, the brain believes the head is tilted left. It tilts the head, lowers the right eye and rolls both eyes to the right to correct for it.'],
    ['INC', 'Above the crossing the pattern flips: a midbrain lesion lowers the eye on the opposite side.']],
  forms: [['Full tilt reaction', 'Head tilt, skew, and both eyes rolled to the right. About a fifth of patients with a brainstem infarct had this full triad.'],
    ['Skew, one eye rolled', 'The head is upright and only the right eye is rolled, as is common in medullary strokes.', p => { p.roll = 0; p.off.L.t = 0; }]],
  tell: 'The higher eye is rolled inward here, but outward in fourth nerve palsy. In 111 patients with a one-sided brainstem infarct, eye torsion was found in 83%, skew in about a third, and the full triad with head tilt in about a fifth. In medullary strokes the torsion is often only in the eye on the side of the lesion. With acute vertigo, skew points to the brainstem: it was present in 17% of patients, 30% of those with brainstem involvement and 4% with peripheral disease.',
  causes: 'Lateral medullary or low pontine stroke, demyelination, cerebellar lesions.', refs: ['brandt', 'brodsky', 'kattah'],
  tests: [['cover', 'Vertical refixation when the cover moves'], ['gaze', 'The gap stays similar in all directions'], ['fix', 'Turn on torsion marks']]
});
add('wall', g4, 'Lateral medullary (Wallenberg) syndrome', {
  tag: 'Dorsolateral medulla', demo: 'hsac', view: 'stem', focus: 'VN', sites: [{ p: [-8.5, -36, -13], r: 4.4 }], cut: ['grav', 'vest'], torsion: 1,
  make: (p, k) => { p.sg.L = w(k, .55); p.veer = .3 * k; p.bias.h = 5 * k; p.bias.t = 3 * k; p.pull = 19; p.vert = 1; p.off.R.v = -2 * k; p.off.L.v = 2 * k; p.off.R.t = 5 * k; p.pg.L = w(k, .6); p.pg.R = w(k, .85); p.pto.R = .3 * k; p.pup.R.base = 4 - 1.5 * k; p.roll = 5 * k; },
  see: 'The eyes are pulled toward the lesion. Saccades to the left fall short, those to the right are normal or overshoot, and vertical saccades curve to the right. The right lid droops slightly and the pupil is small.',
  why: [['VN', 'The infarct damages the vestibular nuclei, so the eyes drift toward the lesion and beat away from it.'],
    ['fast', 'It also cuts climbing fibers to the cerebellum in the inferior peduncle. The cerebellum then biases all saccades toward the lesion (saccadic lateropulsion).'],
    ['VN', 'Damage to the otolith pathway adds a small skew. Sympathetic fibers nearby give a Horner syndrome.']],
  forms: [['Right saccades normal', 'Saccades to the left fall short and those to the right land on target. The skew is mild and only the right eye is rolled.'],
    ['Right saccades overshoot', 'Saccades to the right also go too far and need a correction. This was seen in 4 of the 9 patients described below.', (p, k) => { p.sg.R = w(k, 1.35); }]],
  tell: 'Close the eyes, then open them: they are found deviated toward the lesion. Vertical saccades that veer sideways are a strong clue. In 9 patients studied in detail, 8 had saccades pulled toward the lesion, all 9 had nystagmus beating away from it early on, and 6 had a skew with the lower eye on the side of the lesion. The drift was faster without fixation and when looking away from the lesion. Some patients with a visible medullary infarct have normal eye movements.',
  causes: 'Vertebral or posterior inferior cerebellar artery occlusion.', refs: ['waespew', 'brandt'],
  tests: [['hints', 'Central pattern: normal impulse and a skew'], ['hsac', 'Left saccades fall short; right ones land or overshoot'], ['vsac', 'Vertical saccades curve toward the lesion'], ['hpur', 'Pursuit to the left is weaker'], ['fix', 'Slow drift right, beats left. Remove fixation: the eyes slide to the right']]
});
add('nph', g4, 'Gaze-holding failure', {
  tag: 'Nucleus prepositus', demo: 'hsac', view: 'stem', focus: 'NPH', sided: false, sites: [{ p: 'NPH', r: 2.8 }, { p: [3, -31, -12], r: 2.8 }], cut: [],
  make: (p, k) => { p.tau.h = 1 / (1 / 60 + k * 2.2); p.tau.v = 1 / (1 / 60 + k * .35); },
  see: 'The eyes reach a side target but slide back to the middle at once, and jump out again. The nystagmus always beats toward where the patient is looking.',
  why: [['PPRF', 'A saccade needs a pulse to move the eye and a step to hold it there.'],
    ['NPH', 'The nucleus prepositus and medial vestibular nucleus turn the pulse into the step. They are the neural integrator for horizontal gaze.'],
    ['eye', 'With no step, the elastic tissue of the orbit pulls the eye back to center. The slide is fast at first and then slows.']],
  tell: 'Direction-changing, gaze-evoked nystagmus is a central sign. In monkeys the horizontal holding time fell from over 20 seconds to 0.2 seconds, but only to about 2.5 seconds vertically.',
  causes: 'Sedative and anticonvulsant drugs, alcohol, cerebellar and medullary disease, Wernicke encephalopathy.', refs: ['cannon', 'zee'],
  tests: [['hsac', 'Beats right on right gaze and left on left gaze'], ['fix', 'Steady in the middle']]
});

/* ---------------- cerebellum ---------------- */
const g5 = 'Cerebellum';
add('floc', g5, 'Flocculus lesion (downbeat nystagmus)', {
  tag: 'Flocculus', demo: 'fix', view: 'cereb', focus: 'floc', sided: false, sites: [{ p: 'floc', r: 5 }, { p: [19, -32, -21], r: 5 }], cut: ['flocp', 'flocp*'],
  make: (p, k) => { p.dbn = 4 * k; p.tau.h = 1 / (1 / 60 + k * .3); all(p.pg, w(k, .5)); p.pg.D = w(k, .3); },
  see: 'The eyes drift up and beat down, more when looking down and to the side. Pursuit is jerky, and side gaze is not held.',
  why: [['floc', 'The flocculus tonically inhibits the pathway that lifts the eyes. Most of its vertical cells prefer downward movement.'],
    ['VN', 'Without that brake, the upward pathway is overactive and the eyes drift up. The quick phases beat down.'],
    ['NPH', 'The flocculus also supports the gaze integrator and pursuit, so both weaken as well.']],
  tell: 'Always check side gaze and downgaze: downbeat can be missed looking straight ahead.',
  causes: 'Cerebellar degeneration, Chiari malformation, lithium and other drugs, paraneoplastic disease; often no cause is found.', refs: ['zee', 'marti', 'pierrotv'],
  tests: [['fix', 'Slow drift up, quick beat down'], ['hsac', 'Stronger to the side, with gaze-evoked beats'], ['hpur', 'Jerky pursuit with catch-up saccades']]
});
add('nod', g5, 'Nodulus lesion (periodic alternating nystagmus)', {
  tag: 'Nodulus and uvula', demo: 'fix', view: 'cereb', focus: 'nod', sided: false, sites: [{ p: 'nod', r: 4.5 }], cut: ['nodp', 'nodp*'],
  make: (p, k) => { p.pan = 9 * k; },
  see: 'Horizontal nystagmus that beats one way, fades, then beats the other way, in a regular cycle.',
  why: [['VN', 'The vestibular nuclei store and prolong rotation signals (velocity storage).'],
    ['nod', 'The nodulus and uvula damp this store. Without them it becomes unstable.'],
    ['VN', 'A separate adaptation process keeps correcting the drift, overshoots, and reverses it again and again.']],
  tell: 'Watch for at least two minutes or it will be missed. The real cycle lasts about 3 to 4 minutes; here it takes 40 seconds.',
  causes: 'Cerebellar degeneration, Chiari malformation, demyelination, drugs. Two of three monkeys developed it after nodulus and uvula lesions.', refs: ['waespen', 'leighpan'],
  tests: [['fix', 'Wait for the beat direction to reverse']]
});
add('pica', g5, 'Cerebellar stroke mimicking neuritis (PICA)', {
  tag: 'Nodulus, uvula and tonsil', demo: 'hints', view: 'cereb', focus: 'nod', sites: [{ p: [-3, -29, -28], r: 6 }, { p: [-9, -36, -34], r: 7 }], cut: ['nodp'],
  make: (p, k) => { p.bias.h = -4.5 * k; p.tau.h = 1 / (1 / 60 + k * .3); p.pg.R = w(k, .75); p.pg.L = w(k, .8); p.alex = .005; p.vert = 1; },
  see: 'Acute vertigo with nystagmus that beats right when looking ahead and often changes direction when looking left. Head impulses are normal on both sides.',
  why: [['nod', 'The nodulus and uvula normally hold back the vestibular nuclei on their own side.'],
    ['VN', 'When the infarct removes that brake, the right vestibular nucleus is overactive and the eyes beat toward the lesion.'],
    ['NPH', 'The cerebellum also supports gaze holding. When it fails, the eyes slide back from either side and beat toward wherever the patient looks.'],
    ['lab', 'The inner ear, its nerve and the reflex arc are intact, so the head impulse test is normal. In acute continuous vertigo that is the worrying result.']],
  forms: [['Changes direction', 'Beats right ahead and on right gaze, left on left gaze. This was the most common pattern, in just over half of the 24 patients.'],
    ['Beats one way', 'Beats right in every gaze position, as neuritis on the left would. The normal head impulse is the clue. Seen in 4 of 24.', p => { p.tau.h = 60; p.alex = .01; }, { tests: [['hit', 'Normal both ways: this is the central sign'], ['hsac', 'Beats right in every position'], ['cover', 'No skew']] }],
    ['Only on right gaze', 'Steady when looking ahead or left, and beats right on right gaze. Seen in 7 of 24.', p => { p.bias.h = 0; p.leak = 1; }, { tests: [['hit', 'Normal both ways'], ['hsac', 'Beats right on right gaze only'], ['fix', 'Steady']] }]],
  tell: 'It looks like neuritis until you do HINTS. Among 240 patients with isolated cerebellar infarcts, 25 (10%) looked like vestibular neuritis, and 24 of those were in the medial PICA territory. That is a share of infarcts, not of all dizzy patients. All 24 had a normal head impulse, but only a little over half had direction-changing nystagmus, so nystagmus that beats one way does not exclude a stroke. Swelling can block the fourth ventricle within days.',
  causes: 'Embolism from the heart or vertebral artery, vertebral dissection.', refs: ['leen', 'leeno', 'newman', 'nt13'],
  tests: [['hints', 'Central pattern on HINTS'], ['hit', 'Normal both ways'], ['hsac', 'Beats right on right gaze; often left on left gaze']],
  tracts: [['Nodulus and uvula to the vestibular nucleus', 'Spontaneous nystagmus toward the lesion'], ['Tonsil and flocculus to the gaze integrator', 'Gaze-evoked, often direction-changing nystagmus; mildly jerky pursuit'], ['Vermis and spinocerebellar input', 'Severe imbalance: 16 of 24 patients fell when upright, and the lean or fall was more often toward the lesion (17) than away from it (7)'], ['Vestibular nerve and nuclei (spared)', 'Normal head impulse']]
});
add('aica', g5, 'AICA stroke', {
  tag: 'Inner ear, lateral pons, flocculus', demo: 'hints', view: 'cereb', focus: 'floc', loc: 'C', sites: [{ p: 'floc', r: 5 }, { p: [-12, -26, -8], r: 4.5 }, { p: 'lab', r: 5 }], cut: ['vest', 'flocp'], torsion: 1,
  make: (p, k) => { p.bias.h = 5 * k; p.bias.t = 2.5 * k; p.alex = .005; p.vg.R = w(k, .25); p.tau.h = 1 / (1 / 60 + k * .3); p.pg.R = w(k, .5); p.off.R.v = -2 * k; p.off.L.v = 2 * k; p.hear = 1; p.vert = 1; },
  see: 'Acute vertigo with new deafness in the right ear. The head impulse to the right is abnormal, as in neuritis, but nystagmus changes direction with gaze and there is a small skew.',
  why: [['lab', 'The artery to the inner ear usually comes from the AICA. Its loss takes both hearing and balance on the right, so the head impulse is abnormal.'],
    ['floc', 'The flocculus and lateral pons are in the same territory. Losing them breaks gaze holding and pursuit.'],
    ['VN', 'Damage near the vestibular nuclei adds a skew.']],
  forms: [['Hearing and balance lost', 'The inner ear is involved: right hearing loss and an abnormal head impulse to the right, plus central eye signs. This was the pattern in 60% of 82 patients.'],
    ['Inner ear spared', 'Hearing and head impulses are normal and only the central eye signs remain. About a third of patients had neither hearing loss nor vestibular loss on testing.', p => { p.vg.R = 1; p.hear = 0; }, { sites: [{ p: 'floc', r: 5 }, { p: [-12, -26, -8], r: 4.5 }], cut: ['flocp'], tests: [['hit', 'Normal both ways'], ['hsac', 'Direction-changing nystagmus'], ['cover', 'Small vertical refixation'], ['hpur', 'Pursuit to the right is jerky']] }]],
  tell: 'The trap in HINTS: an abnormal head impulse does not prove a peripheral cause. Check hearing at the bedside (HINTS plus). In 82 AICA infarcts, 96% had central eye signs such as poor pursuit or gaze-evoked nystagmus. 60% had combined loss of hearing and vestibular function, but about a third had neither, so hearing and vestibular tests can also be normal. Facial weakness or sensory loss was present in under a third. A 2026 review found that adding hearing raised sensitivity for AICA stroke from 73% to 91%. New hearing loss is a warning, not proof: inner ear disease causes it too.',
  causes: 'Basilar atherosclerosis or occlusion of the AICA. Episodes of vertigo or hearing loss came first in 13 of 82 patients, often with a narrowed basilar artery.', refs: ['leeaica', 'anbu', 'nt13', 'newman'],
  tests: [['hints', 'Abnormal impulse, but the other two signs are central'], ['hit', 'After a head turn to the right, the eyes jump back to the left, onto the target'], ['hsac', 'Direction-changing nystagmus'], ['cover', 'Small vertical refixation']],
  tracts: [['Labyrinth and eighth nerve', 'Deafness, tinnitus, abnormal head impulse, right'], ['Facial nerve fascicle', 'Right facial weakness, lower motor neuron type'], ['Middle cerebellar peduncle', 'Right limb ataxia'], ['Spinal trigeminal tract', 'Right facial numbness'], ['Spinothalamic tract', 'Loss of pain and temperature in the left body'], ['Sympathetic fibers', 'Right Horner syndrome (3 of 82 patients)']]
});
add('verm', g5, 'Dorsal vermis lesion', {
  tag: 'Lobules VI and VII', demo: 'hsac', view: 'cereb', focus: 'verm', sites: [{ p: [-3.5, -14, -52], r: 6 }], cut: [],
  make: (p, k) => { p.sg.R = w(k, .55); p.lat.R = .22 * k; p.sg.L = w(k, .95); p.jit = .3 * k; p.pg.R = w(k, .6); },
  see: 'Saccades to the right start late and fall short, so the eyes take several steps to reach the target.',
  why: [['verm', 'The dorsal vermis sets how large each saccade should be, using past errors.'],
    ['fast', 'It works by inhibiting the fastigial nucleus below it. Without the vermis that nucleus is overactive.'],
    ['PPRF', 'Saccades toward the side of the lesion are then stopped too early.']],
  tell: 'Speed is normal and only the size is wrong. This separates it from PPRF disease, where saccades are slow.',
  causes: 'Cerebellar stroke, tumor, degeneration, surgery.', refs: ['takagi', 'selhorst'],
  tests: [['hsac', 'Several small steps to the right, one step to the left'], ['hpur', 'Weaker pursuit to the right']]
});
add('fast', g5, 'Fastigial nucleus lesion', {
  tag: 'Deep cerebellar nucleus', demo: 'hsac', view: 'cereb', focus: 'fast', sites: [{ p: 'fast', r: 3.4 }], cut: [],
  make: (p, k) => { p.sg.R = w(k, 1.37); p.sg.L = w(k, .65); p.jit = .3 * k; p.veer = .18 * k; },
  see: 'Saccades to the right overshoot and have to come back. Saccades to the left fall short.',
  why: [['fast', 'The fastigial nucleus helps brake saccades to its own side and helps launch those to the other side.'],
    ['PPRF', 'Without the brake, right saccades run too far. Without the launch, left saccades stop short.']],
  tell: 'The opposite of a vermis lesion. After temporary inactivation in monkeys, 10 degree saccades had a gain of 1.37 toward the injected side and 0.61 away from it. When both sides fail, as in midline tumors, saccades overshoot in all directions.',
  causes: 'Midline cerebellar tumor, hemorrhage, surgery.', refs: ['robinsonf', 'selhorst'],
  tests: [['hsac', 'Overshoot right, undershoot left'], ['vsac', 'Vertical saccades bend toward the lesion']]
});

/* ---------------- cerebrum ---------------- */
const g6 = 'Cerebrum and basal ganglia';
add('fef', g6, 'Frontal eye field lesion', {
  tag: 'Frontal lobe', demo: 'hsac', view: 'cortex', focus: 'FEF', sites: [{ p: 'FEF', r: 15 }], cut: ['fef'],
  make: (p, k) => { p.sac.L = lim(k, -9); p.pur.L = lim(k, 3); p.sg.L = w(k, .7); p.lat.L = .15 * k; p.pg.R = w(k, .6); },
  see: 'Both eyes rest toward the right, the side of the lesion. The patient cannot look left on command, but turning the head still moves the eyes left.',
  why: [['FEF', 'Each frontal eye field pushes gaze to the opposite side.'],
    ['PPRFx', 'Its signal crosses in the brainstem to the opposite PPRF.'],
    ['FEF', 'After an acute right-sided stroke only the left field is active, so it pushes the eyes right: "the patient looks at the lesion".'],
    ['VI', 'The pons is intact, so the vestibular reflex still moves the eyes both ways.']],
  tell: 'A seizure focus does the reverse and pushes the eyes away. A pontine lesion also makes the eyes look away from the lesion. The deviation usually fades in days; small lesions leave only short, late saccades to the opposite side.',
  causes: 'Middle cerebral artery stroke, hemorrhage, tumor.', refs: ['rivaud', 'pierrotc'],
  tests: [['hsac', 'No saccades to the left'], ['doll', 'Head turning brings the eyes left'], ['hpur', 'Pursuit is uneven']]
});
add('ppc', g6, 'Bilateral parietal lesion (ocular motor apraxia)', {
  tag: 'Balint syndrome', demo: 'hsac', view: 'back', focus: 'PEF', sided: false, sites: [{ p: 'PEF', r: 15 }, { p: [31, 46, -48], r: 15 }], cut: ['pef', 'pef*'],
  make: (p, k) => { all(p.lat, .55 * k); all(p.sg, w(k, .5)); p.jit = .8 * k; all(p.pg, w(k, .4)); },
  see: 'The patient takes a long time to look at a new target and gets there in several inaccurate steps. Reflex movements are normal.',
  why: [['V1', 'Visual information about where things are travels from the occipital lobe to the parietal lobes.'],
    ['PEF', 'The parietal eye fields turn that location into a saccade toward it and release attention from the current target.'],
    ['SC', 'With both sides damaged, the superior colliculus and frontal eye fields get a poor goal signal, so saccades are late and off target.']],
  tell: 'Head turning gives full, smooth movement, so the brainstem is intact. Look for misreaching and seeing only one object at a time.',
  causes: 'Watershed infarcts, posterior cortical atrophy, posterior reversible encephalopathy.', refs: ['pierrota', 'pierrotc'],
  tests: [['hsac', 'Long delay, then several short steps'], ['doll', 'Normal with head turning'], ['hpur', 'Poor pursuit']]
});
add('mt', g6, 'Temporo-parietal pursuit lesion', {
  tag: 'Areas MT and MST', demo: 'hpur', view: 'back', focus: 'MT', sites: [{ p: 'MT', r: 14 }], cut: ['mt'],
  make: (p, k) => { p.pg.R = w(k, .35); },
  see: 'Following a target to the right is jerky, with catch-up saccades. Following it to the left is smooth.',
  why: [['V1', 'Motion signals pass from the visual cortex to areas MT and MST at the junction of the occipital and temporal lobes.'],
    ['MT', 'Each side controls smooth pursuit toward its own side.'],
    ['floc', 'The signal goes to the pons, then to the cerebellum and vestibular nuclei. It crosses twice, so it ends on the side where it began.']],
  tell: 'Pursuit fails toward the lesion, while frontal saccades fail away from it. Symmetrically poor pursuit is common with age and drugs and does not localize.',
  causes: 'Posterior middle cerebral artery stroke, tumor, hemorrhage.', refs: ['thurston', 'pierrotc'],
  tests: [['hpur', 'Compare the two directions on the trace'], ['hsac', 'Saccades are normal']]
});
add('pd', g6, 'Parkinson disease', {
  tag: 'Basal ganglia', demo: 'hsac', view: 'cortex', focus: 'SNr', sided: false, sites: [{ p: 'SNr', r: 4 }, { p: [9, -3, 1], r: 4 }], cut: ['bg', 'bg*'],
  make: (p, k) => { all(p.sg, w(k, .62)); all(p.lat, .06 * k); p.swj = .9 * k; all(p.pg, w(k, .7)); p.vergain = 1 - .4 * k; p.sac.U = lim(k, 30); },
  see: 'Saccades are too small, so the eyes reach the target in a staircase of steps. Each step has normal speed.',
  why: [['caud', 'The caudate normally silences the substantia nigra pars reticulata for a moment to release a saccade.'],
    ['SNr', 'In Parkinson disease the output of the basal ganglia is too high.'],
    ['SC', 'It over-inhibits the superior colliculus, so saccades are small. Self-initiated ones suffer more than those to a visible target.']],
  tell: 'Small but not slow. If vertical saccades are slow, think of progressive supranuclear palsy.',
  causes: 'Loss of dopamine cells in the substantia nigra.', refs: ['terao', 'chen'],
  tests: [['hsac', 'A staircase of small steps'], ['hpur', 'Mildly reduced pursuit']]
});

/* ---------------- thalamus ---------------- */
const g7 = 'Thalamic hemorrhage by site';
const small = (p, k, e, b, l) => { p.pup[e] = { base: 4 - b * k, light: 1 - l * k, near: 1 - .7 * k }; };
add('thal', g7, 'Posteromedial, into the midbrain', {
  tag: 'Paramedian artery territory', demo: 'gaze', view: 'thal', focus: 'thalM', sites: [{ p: [-5, 10, -6], r: 7 }, { p: [-3, 6, -6], r: 4 }], cut: ['vert', 'pc', 'verg'],
  make: (p, k) => { p.ver = 9 * k; p.sac.U = lim(k, -14); p.pur.U = lim(k, -10); small(p, k, 'R', 1.8, .85); small(p, k, 'L', 1.7, .85); p.pto.R = .15 * k; p.pto.L = .12 * k; p.off.R.v = -1.5 * k; p.off.L.v = 1.5 * k; },
  see: 'Both eyes point down and in, as if looking at the tip of the nose. Upgaze is lost. The pupils are small and barely react. The patient is drowsy.',
  why: [['thalM', 'The bleed starts in the dorsomedial and intralaminar nuclei and tracks down and inward into the upper midbrain.'],
    ['riMLF', 'It reaches the riMLF and the interstitial nucleus of Cajal, which generate and hold vertical gaze.'],
    ['PC', 'It also presses on the posterior commissure, where fibers for upgaze cross. With no upward drive the eyes settle down.'],
    ['verg', 'Inhibition of convergence is thought to descend through the medial thalamus and cross below it. When it fails, both medial recti pull in.']],
  forms: [['Eyes down and in', 'A bleed that reaches the midbrain, with the classic posture. It is well known but uncommon.'],
    ['Upgaze loss only', 'A bleed that reaches the midbrain. The eyes are straight but do not go up, and the pupils are small.', (p, k) => { p.ver = 0; p.sac.U = lim(k, 4); p.pur.U = lim(k, 6); p.off.R.v = p.off.L.v = 0; }, { tests: [['vsac', 'Upgaze stops just above the middle'], ['dollv', 'Head movement can still raise the eyes'], ['light', 'Small, poorly reactive pupils']] }],
    ['Small and medial', 'The bleed stays inside the medial thalamus. Eye movements and pupils are normal.', p => { Object.assign(p, S.healthy()); }, { sites: [{ p: [-6, 12, -5], r: 4 }], cut: [], tests: [['gaze', 'Full range'], ['light', 'Both pupils react normally']] }]],
  tell: 'The down-and-in posture is typical but not unique: it has been described with brainstem infarcts and pontine hemorrhage. In 175 thalamic hemorrhages, 24 (14%) were posteromedial. Five of these stayed small and medial, with normal eyes and pupils. The other 19 reached the midbrain, and 13 of those patients died. The same series described the down-and-in posture mainly with bleeds that filled the whole thalamus, and it was rare in another (1 of 100). Hydrocephalus alone can cause the upgaze loss: in one report, draining it cleared upgaze in 3 of 4 patients.',
  causes: 'Hypertension. Consider a vascular malformation, tumor or deep vein thrombosis if atypical.', refs: ['chung', 'kumral', 'choi', 'walshe', 'reynolds', 'fisher'],
  tests: [['gaze', 'The eyes stay down and in'], ['light', 'Small, poorly reactive pupils'], ['dollv', 'Head movement can still raise the eyes']], lift: 1,
  tracts: [['riMLF and interstitial nucleus of Cajal', 'Vertical gaze palsy, up more than down; skew'], ['Posterior commissure', 'Upgaze palsy, light-near dissociation'], ['Descending inhibition of convergence', 'Both eyes turn in'], ['Sympathetic path from the hypothalamus, and pretectal fibers', 'Small pupils that react poorly'], ['Intralaminar nuclei and upper reticular formation', 'Drowsiness to coma'], ['Third ventricle and aqueduct', 'Blood or swelling causes hydrocephalus']]
});
add('thales', g7, 'Small paramedian (thalamic esotropia)', {
  tag: 'Medial thalamus, near midline', demo: 'hsac', view: 'thal', focus: 'verg', fix: 'R', sites: [{ p: [-4.5, 9.5, -7], r: 4 }], cut: ['verg'],
  make: (p, k) => { p.off.L.h = 15 * k; p.sac.U = lim(k, 14); p.pur.U = lim(k, 16); p.sg.L = w(k, .75); },
  see: 'The left eye, opposite the bleed, is turned in and seems unable to move out. Upgaze is reduced. It looks like a left sixth nerve palsy, but the nerve is healthy.',
  why: [['thalM', 'Fibers that hold back convergence pass down through the medial thalamus.'],
    ['verg', 'They cross in the region below the thalamus to reach the opposite third nerve nucleus.'],
    ['eyeL', 'A right lesion therefore releases the left medial rectus. Its constant pull keeps the left eye in and imitates a weak lateral rectus (pseudo-abducens palsy).']],
  tell: 'Clues that it is not the sixth nerve: upgaze is limited too, there may be convergence-retraction on trying to look up, and the esotropia usually clears in days. The proposed crossing pathway rests on a few case reports.',
  causes: 'Small hypertensive hemorrhage or infarction at the thalamus and midbrain junction.', refs: ['gomez', 'scoditti', 'hertle', 'ghasemi'],
  tests: [['hsac', 'The left eye stops short on left gaze'], ['vsac', 'Upgaze is reduced in both eyes'], ['cover', 'Inward deviation of the left eye']],
  tracts: [['Descending inhibition of convergence, before it crosses', 'Left esotropia, pseudo-sixth palsy'], ['Fibers to the riMLF and posterior commissure', 'Reduced upgaze'], ['Frontal fibers to the brainstem', 'Short saccades to the left'], ['Intralaminar nuclei', 'Brief drowsiness, inattention']]
});
add('thalpl', g7, 'Posterolateral, into the capsule', {
  tag: 'Thalamogeniculate artery territory', demo: 'hsac', view: 'thal', focus: 'thalL', sites: [{ p: [-16, 15, -10], r: 8.5 }, { p: [-20.5, 16, 0], r: 4.5 }], cut: ['fef'],
  make: (p, k) => { p.sac.L = lim(k, -7); p.pur.L = lim(k, 4); p.sg.L = w(k, .65); p.lat.L = .14 * k; p.pg.R = w(k, .55); small(p, k, 'R', 1.5, .5); p.sac.U = lim(k, 26); p.pto.R = .12 * k; },
  see: 'Both eyes rest toward the right, the side of the bleed. The patient cannot look left on command, but turning the head brings the eyes left. The right pupil is small.',
  why: [['thalL', 'The bleed starts in the ventral posterolateral and posteromedial nuclei, which relay sensation, and is often large.'],
    ['cap', 'It spreads sideways into the posterior limb of the internal capsule. Fibers from the right frontal eye field descend beside it.'],
    ['PPRFx', 'Those fibers would cross to the left gaze center in the pons. Without them the opposite hemisphere pushes both eyes to the right.'],
    ['VI', 'The pons is untouched, so the vestibular reflex still moves the eyes both ways.']],
  forms: [['Gaze to the right', 'A large bleed, with both eyes held toward it.'],
    ['Upgaze loss and skew', 'A large bleed that extends into or presses on the upper midbrain on the same side: little upgaze, small pupils and a skew with the left eye, opposite the bleed, lower. The tilt pathway has already crossed in the lower pons, so damage above the crossing lowers the opposite eye. A lesion confined to the thalamus does not usually cause a skew.', (p, k) => { const h = S.healthy(); for (const q of ['sac', 'pur', 'sg', 'lat', 'pg']) p[q] = h[q]; p.sac.U = lim(k, 5); p.pur.U = lim(k, 7); small(p, k, 'R', 1.8, .85); small(p, k, 'L', 1.7, .85); p.off.R.v = 2 * k; p.off.L.v = -2 * k; }, { sites: [{ p: [-16, 15, -10], r: 8.5 }, { p: [-4, 7, -6], r: 3.6 }], cut: ['vert', 'pc'], tests: [['vsac', 'Upgaze stops just above the middle'], ['cover', 'Vertical refixation when the cover moves'], ['light', 'Small, poorly reactive pupils'], ['hsac', 'Side gaze is full']] }],
    ['Small bleed', 'Eye movements are full. Only a mild right Horner syndrome shows: a smaller pupil and a slight droop of the lid.', (p, k) => { const h = S.healthy(); for (const q of ['sac', 'pur', 'sg', 'lat', 'pg']) p[q] = h[q]; small(p, k, 'R', 1.2, 0); p.pup.R.near = 1; }, { sites: [{ p: [-16, 15, -10], r: 5 }], cut: [], tests: [['light', 'The right pupil is smaller; both react'], ['gaze', 'Full range']] }]],
  tell: 'Eyes toward the lesion, weakness on the other side: the same rule as for a frontal stroke. Severe numbness of the left body points to the thalamus. This is the commonest site: 44% of 175 cases in one series. How often the eyes are affected depends on size. In a prospective study, 55 patients had a bleed here: 23 had an upgaze palsy, 21 small fixed pupils, 17 a skew and 12 gaze preference toward the lesion, mostly with large bleeds. The larger series found eye movement problems infrequent here, with a Horner syndrome in 13%.',
  causes: 'Hypertension.', refs: ['chung', 'kumral', 'weisberg', 'brandt', 'brodsky'],
  tests: [['hsac', 'No saccades past the middle to the left'], ['doll', 'Head turning brings the eyes left'], ['hpur', 'Pursuit is poor']],
  tracts: [['Frontal eye field fibers near the genu and posterior limb', 'Gaze preference to the right'], ['Corticospinal tract, posterior limb', 'Left hemiparesis'], ['VPL and VPM: medial lemniscus, spinothalamic and trigeminal input', 'Loss of all sensation in the left face and body; later thalamic pain'], ['Parietal projections', 'In one series, {R}-sided bleeds went with neglect and unawareness of the deficit, and {L}-sided bleeds with transcortical aphasia'], ['Sympathetic fibers', 'Small right pupil'], ['Optic radiation or lateral geniculate body', 'Left visual field loss']]
});
add('thalww', g7, 'Large, with midline shift (wrong-way eyes)', {
  tag: 'Whole thalamus', demo: 'hsac', view: 'thal', focus: 'thal', sites: [{ p: [-12, 15, -5], r: 13 }, { p: 'ped', r: 3.4 }], cut: ['fef*', 'vert', 'pc'],
  make: (p, k) => { p.sac.R = lim(k, -9); p.pur.R = lim(k, 2); p.sac.U = lim(k, 5); p.pur.U = lim(k, 6); small(p, k, 'R', 1.9, .85); small(p, k, 'L', 1.6, .8); p.pto.R = p.pto.L = .2 * k; },
  see: 'Both eyes rest toward the left, AWAY from the bleed and toward the weak side. That is the reverse of the usual rule. Upgaze is lost and the pupils are small.',
  why: [['thal', 'A bleed that fills the thalamus pushes the midline across and distorts the upper midbrain.'],
    ['ped', 'Proposed explanation: gaze fibers from the left hemisphere, which have not yet crossed at this level, are damaged there.'],
    ['PPRF', 'Those fibers would have driven the right gaze center. If they fail, neither eye is pushed right.'],
    ['eye', 'The eyes therefore turn left, away from the lesion. An irritative effect of the bleed has also been proposed.']],
  forms: [['', 'A large bleed with midline shift, the setting in which this sign is seen. It is uncommon even then.']],
  tell: 'Eyes toward the weak side has three main explanations: a pontine lesion, a seizure, or a thalamic hemorrhage. In a study of 133 patients with gaze deviation from an acute lesion above the tentorium, 5 looked the wrong way. All 5 had bleeding with midline shift, but only 2 bleeds were in the thalamus. In a study of 100 thalamic bleeds, 5 patients had it, all with large bleeds. A posteromedial bleed that reaches the midbrain can do the same (6 of 19).',
  causes: 'Large hypertensive hemorrhage. The outlook is often poor: 17 of 19 patients in an early review died. Some do survive, so do not judge prognosis from this sign or from size alone.', refs: ['tijssen', 'kumral', 'keaneww', 'messe', 'hwang', 'chung'],
  tests: [['hsac', 'The eyes do not reach the right'], ['doll', 'Head turning can bring them across if the pons is intact'], ['vsac', 'Upgaze is lost']], lift: 1,
  tracts: [['Left frontal fibers in the midbrain, before they cross', 'Gaze deviation to the left'], ['riMLF, posterior commissure', 'Upgaze palsy'], ['Corticospinal tract', 'Left hemiplegia'], ['All sensory relay nuclei', 'Left hemianesthesia'], ['Upper reticular formation', 'Coma'], ['Ventricles', 'Intraventricular blood, hydrocephalus']]
});
add('thalad', g7, 'Anterior or dorsal (eyes usually spared)', {
  tag: 'Tuberothalamic and posterior choroidal', demo: 'gaze', view: 'thal', focus: 'thalA', sites: [{ p: 'thalA', r: 4.6 }, { p: 'thalD', r: 5 }], cut: [],
  make: (p, k) => { p.lat.L = .05 * k; p.sg.L = w(k, .93); },
  see: 'Eye movements are usually normal or nearly so. The clue is elsewhere: sudden apathy, confusion and poor memory with an anterior bleed, or mild sensory and motor signs with a dorsal one.',
  why: [['thalA', 'The anterior nuclei belong to memory and frontal circuits. They have no direct part in moving the eyes.'],
    ['thalD', 'Dorsal bleeds tend to extend up and out into white matter, away from the midbrain.'],
    ['riMLF', 'The vertical gaze centers lie below and medial, so they escape.']],
  forms: [['Eyes normal', 'Eye movements are normal, as in almost all patients in one series.'],
    ['Upgaze loss', 'A larger bleed with loss of upgaze, as in 10 of 30 patients in the other series.', (p, k) => { p.sac.U = lim(k, 5); p.pur.U = lim(k, 7); }, { sites: [{ p: 'thalA', r: 6.5 }, { p: 'thalD', r: 7 }], cut: ['vert'], tests: [['vsac', 'Upgaze stops just above the middle'], ['dollv', 'Head movement can still raise the eyes'], ['hsac', 'Side gaze is full']] }]],
  tell: 'Included so you can compare. If a patient with an anterior or dorsal bleed develops an upgaze palsy, suspect growth of the bleed or hydrocephalus. The two main series disagree. In one, neither site gave eye signs, apart from brief double vision in 3 patients with far posterior bleeds. In the other, upgaze palsy was found in 7 of 21 anterolateral and 3 of 9 dorsal bleeds, mostly large ones.',
  causes: 'Hypertension. In 175 cases, 6% were anterior and 18% dorsal. Both usually did well.', refs: ['chung', 'kumral'],
  tests: [['gaze', 'Usually full range'], ['vsac', 'Vertical gaze is usually normal: recheck it if the patient worsens']],
  tracts: [['Anterior nuclei and mammillothalamic tract', 'Memory loss, apathy'], ['Dorsal nuclei and nearby white matter', 'Mild, passing sensory and motor signs'], ['Vertical gaze centers and capsule (spared)', 'Normal eye movements']]
});

/* level: a = abstract read while building this tool, c = citation confirmed, no abstract available there */
const REFS = {
  patel3: ['Patel RD, Burdon MA', 2020, 'Isolated third cranial nerve palsies and modern management principles', 'Eye (Lond)', '10.1038/s41433-020-01349-1', 'a'],
  morik: ['Mori M, Kuwabara S', 2011, 'Fisher syndrome', 'Curr Treat Options Neurol', '10.1007/s11940-010-0103-8', 'a'],
  ito: ['Ito M and others', 2008, "Bickerstaff's brainstem encephalitis and Fisher syndrome form a continuous spectrum: clinical analysis of 581 cases", 'J Neurol', '10.1007/s00415-008-0775-0', 'a'],
  anbu: ['Anburajan G and others', 2026, 'HINTS+ to diagnose AICA stroke: systematic review of the diagnostic impact of acute unilateral hearing loss in the acute vestibular syndrome', 'J Neurol', '10.1007/s00415-026-13641-3', 'a'],
  hwang: ['Hwang DY and others', 2024, 'Guidelines for neuroprognostication in critically ill adults with intracerebral hemorrhage', 'Neurocrit Care', '10.1007/s12028-023-01854-7', 'a'],
  grossman: ['Grossman SN, Rucker JC', 2023, 'Opsoclonus and ocular flutter: evaluation and management', 'Curr Opin Ophthalmol', '10.1097/ICU.0000000000000998', 'a'],
  ksiazek: ['Ksiazek SM and others', 1989, 'Divisional oculomotor nerve paresis caused by intrinsic brainstem disease', 'Ann Neurol', '10.1002/ana.410260605', 'a'],
  bregman: ['Bregman DK, Harbour R', 1988, 'Diabetic superior division oculomotor nerve palsy', 'Arch Ophthalmol', '10.1001/archopht.1988.01060140329017', 'c'],
  chou: ['Chou PY, Wu KH, Huang P', 2017, 'Ptosis as the only manifestation of diabetic superior division oculomotor nerve palsy', 'Medicine (Baltimore)', '10.1097/MD.0000000000008739', 'a'],
  tian: ['Tian G and others', 2021, 'Oculomotor nerve palsy due to unusual causes', 'J Neuroophthalmol', '10.1097/WNO.0000000000001032', 'a'],
  go: ['Go T', 2000, 'Partial oculomotor nerve palsy associated with elevated anti-galactocerebroside and anti-GM1 antibodies', 'J Pediatr', '10.1067/mpd.2000.107797', 'a'],
  fishermf: ['Fisher M', 1956, 'An unusual variant of acute idiopathic polyneuritis (syndrome of ophthalmoplegia, ataxia and areflexia)', 'N Engl J Med', '10.1056/NEJM195607122550201', 'c'],
  chiba: ['Chiba A and others', 1993, 'Serum anti-GQ1b IgG antibody is associated with ophthalmoplegia in Miller Fisher syndrome and Guillain-Barré syndrome', 'Neurology', '10.1212/wnl.43.10.1911', 'a'],
  mori: ['Mori M and others', 2001, 'Clinical features and prognosis of Miller Fisher syndrome', 'Neurology', '10.1212/wnl.56.8.1104', 'a'],
  bobbing: ['Fisher CM', 1964, 'Ocular bobbing', 'Arch Neurol', '10.1001/archneur.1964.00460230093008', 'c'],
  susac: ['Susac JO and others', 1970, 'Clinical spectrum of ocular bobbing', 'J Neurol Neurosurg Psychiatry', '10.1136/jnnp.33.6.771', 'a'],
  mehler: ['Mehler MF', 1988, 'The clinical spectrum of ocular bobbing and ocular dipping', 'J Neurol Neurosurg Psychiatry', '10.1136/jnnp.51.5.725', 'a'],
  barany: ['von Brevern M and others', 2015, 'Benign paroxysmal positional vertigo: diagnostic criteria (Bárány Society)', 'J Vestib Res', '10.3233/VES-150553', 'f'],
  guide: ['Bhattacharyya N and others', 2017, 'Clinical practice guideline: benign paroxysmal positional vertigo (update)', 'Otolaryngol Head Neck Surg', '10.1177/0194599816689667', 'a'],
  epley: ['Epley JM', 1992, 'The canalith repositioning procedure', 'Otolaryngol Head Neck Surg', '10.1177/019459989210700310', 'a'],
  semont: ['Semont A, Freyss G, Vitte E', 1988, 'Curing the BPPV with a liberatory maneuver', 'Adv Otorhinolaryngol', '10.1159/000416126', 'c'],
  squires: ['Squires TM and others', 2004, 'A mathematical model for top-shelf vertigo: the role of sedimenting otoconia in BPPV', 'J Biomech', '10.1016/j.jbiomech.2003.12.014', 'a'],
  della: ['Della Santina CC and others', 2005, 'Orientation of human semicircular canals measured by three-dimensional multiplanar CT reconstruction', 'J Assoc Res Otolaryngol', '10.1007/s10162-005-0003-x', 'a'],
  kimgeo: ['Kim JS and others', 2012, 'Randomized clinical trial for geotropic horizontal canal BPPV', 'Neurology', '10.1212/WNL.0b013e3182648b8b', 'f'],
  kimapo: ['Kim JS and others', 2012, 'Randomized clinical trial for apogeotropic horizontal canal BPPV', 'Neurology', '10.1212/WNL.0b013e31823fcd26', 'f'],
  lempert: ['Lempert T, Tiel-Wilck K', 1996, 'A positional maneuver for treatment of horizontal-canal benign positional vertigo', 'Laryngoscope', '10.1097/00005537-199604000-00015', 'a'],
  choung: ['Choung YH and others', 2006, 'Bow and lean test to determine the affected ear of horizontal canal BPPV', 'Laryngoscope', '10.1097/01.mlg.0000231291.44818.be', 'a'],
  han: ['Han BI, Oh HJ, Kim JS', 2006, 'Nystagmus while recumbent in horizontal canal BPPV', 'Neurology', '10.1212/01.wnl.0000201184.69134.23', 'a'],
  yacovino: ['Yacovino DA, Hain TC, Gualtieri F', 2009, 'New therapeutic maneuver for anterior canal BPPV', 'J Neurol', '10.1007/s00415-009-5208-1', 'a'],
  joshi: ['Joshi P and others', 2020, 'Central mimics of benign paroxysmal positional vertigo: an illustrative case series', 'Neurol Sci', '10.1007/s10072-019-04101-0', 'a'],
  nt13: ['Newman-Toker DE and others', 2013, 'HINTS outperforms ABCD2 to screen for stroke in acute continuous vertigo and dizziness', 'Acad Emerg Med', '10.1111/acem.12223', 'f'],
  newman: ['Newman-Toker DE and others', 2008, 'Normal head impulse test differentiates acute cerebellar strokes from vestibular neuritis', 'Neurology', '10.1212/01.wnl.0000314685.01433.0d', 'a'],
  leen: ['Lee H and others', 2006, 'Cerebellar infarction presenting isolated vertigo', 'Neurology', '10.1212/01.wnl.0000238500.02302.b4', 'f'],
  leeno: ['Lee H and others', 2003, 'Nodulus infarction mimicking acute peripheral vestibulopathy', 'Neurology', '10.1212/01.wnl.0000063325.77498.20', 'a'],
  leeaica: ['Lee H and others', 2009, 'Infarction in the territory of anterior inferior cerebellar artery: spectrum of audiovestibular loss', 'Stroke', '10.1161/STROKEAHA.109.564682', 'f'],
  chung: ['Chung CS and others', 1996, 'Thalamic haemorrhage', 'Brain', '10.1093/brain/119.6.1873', 'f'],
  kumral: ['Kumral E and others', 1995, 'Thalamic hemorrhage. A prospective study of 100 patients', 'Stroke', '10.1161/01.str.26.6.964', 'f'],
  weisberg: ['Weisberg LA', 1986, 'Thalamic hemorrhage: clinical-CT correlations', 'Neurology', '10.1212/wnl.36.10.1382', 'a'],
  walshe: ['Walshe TM, Davis KR, Fisher CM', 1977, 'Thalamic hemorrhage: a computed tomographic-clinical correlation', 'Neurology', '10.1212/wnl.27.3.217', 'a'],
  reynolds: ['Reynolds AF and others', 1978, 'Aphasia and left thalamic hemorrhage', 'J Neurosurg', '10.3171/jns.1978.48.4.0570', 'a'],
  tijssen: ['Tijssen CC', 1994, 'Contralateral conjugate eye deviation in acute supratentorial lesions', 'Stroke', '10.1161/01.str.25.7.1516', 'f'],
  keaneww: ['Keane JR', 1975, 'Contralateral gaze deviation with supratentorial hemorrhage', 'Arch Neurol', '10.1001/archneur.1975.00490440069011', 'a'],
  messe: ['Messe SR, Cucchiara BL', 2003, 'Wrong-way eyes with thalamic hemorrhage', 'Neurology', '10.1212/01.wnl.0000065900.62880.4f', 'c'],
  gomez: ['Gomez CR, Gomez SM, Selhorst JB', 1988, 'Acute thalamic esotropia', 'Neurology', '10.1212/wnl.38.11.1759', 'a'],
  scoditti: ['Scoditti U and others', 1993, 'Acute esotropia from small thalamic hemorrhage', 'Acta Neurol Belg', 'PMID:8296525', 'a'],
  hertle: ['Hertle RW, Bienfang DC', 1990, 'Oculographic analysis of acute esotropia secondary to a thalamic hemorrhage', 'J Clin Neuroophthalmol', 'PMID:2139044', 'a'],
  ghasemi: ['Ghasemi M and others', 2017, 'Isolated pseudoabducens palsy in acute thalamic stroke', 'Clin Imaging', '10.1016/j.clinimag.2017.01.013', 'a'],
  robinson: ['Robinson DA', 1985, 'Bielschowsky head-tilt test II. Quantitative mechanics', 'Vision Res', '10.1016/0042-6989(85)90023-9', 'a'],
  miller: ['Miller JM, Robinson DA', 1984, 'A model of the mechanics of binocular alignment', 'Comput Biomed Res', '10.1016/0010-4809(84)90012-0', 'a'],
  demer: ['Demer JL', 2004, 'Pivotal role of orbital connective tissues in binocular alignment and strabismus', 'Invest Ophthalmol Vis Sci', '10.1167/iovs.03-0464', 'c'],
  keanemulti: ['Keane JR', 2005, 'Multiple cranial nerve palsies: analysis of 979 cases', 'Arch Neurol', '10.1001/archneur.62.11.1714', 'a'],
  keaneino: ['Keane JR', 2005, 'Internuclear ophthalmoplegia: unusual causes in 114 of 410 patients', 'Arch Neurol', '10.1001/archneur.62.5.714', 'a'],
  wall: ['Wall M, Wray SH', 1983, 'The one-and-a-half syndrome: a study of 20 cases and review of the literature', 'Neurology', '10.1212/wnl.33.8.971', 'a'],
  brandt: ['Brandt T, Dieterich M', 1994, 'Vestibular syndromes in the roll plane: topographic diagnosis from brainstem to cortex', 'Ann Neurol', '10.1002/ana.410360304', 'f'],
  brodsky: ['Brodsky MC and others', 2006, 'Skew deviation revisited', 'Surv Ophthalmol', '10.1016/j.survophthal.2005.12.008', 'a'],
  zee: ['Zee DS and others', 1981, 'Effects of ablation of flocculus and paraflocculus on eye movements in primate', 'J Neurophysiol', '10.1152/jn.1981.46.4.878', 'c'],
  cannon: ['Cannon SC, Robinson DA', 1987, 'Loss of the neural integrator of the oculomotor system from brain stem lesions in monkey', 'J Neurophysiol', '10.1152/jn.1987.57.5.1383', 'a'],
  waespen: ['Waespe W, Cohen B, Raphan T', 1985, 'Dynamic modification of the vestibulo-ocular reflex by the nodulus and uvula', 'Science', '10.1126/science.3871968', 'a'],
  halmagyih: ['Halmagyi GM, Curthoys IS', 1988, 'A clinical sign of canal paresis', 'Arch Neurol', '10.1001/archneur.1988.00520310043015', 'a'],
  kattah: ['Kattah JC and others', 2009, 'HINTS to diagnose stroke in the acute vestibular syndrome', 'Stroke', '10.1161/STROKEAHA.109.551234', 'a'],
  takagi: ['Takagi M, Zee DS, Tamargo RJ', 1998, 'Effects of lesions of the oculomotor vermis on eye movements in primate: saccades', 'J Neurophysiol', '10.1152/jn.1998.80.4.1911', 'a'],
  robinsonf: ['Robinson FR, Straube A, Fuchs AF', 1993, 'Role of the caudal fastigial nucleus in saccade generation II', 'J Neurophysiol', '10.1152/jn.1993.70.5.1741', 'a'],
  buttner: ['Büttner-Ennever JA and others', 1982, 'Vertical gaze paralysis and the rostral interstitial nucleus of the MLF', 'Brain', '10.1093/brain/105.1.125', 'a'],
  ramat: ['Ramat S and others', 2007, 'What clinical disorders tell us about the neural control of saccadic eye movements', 'Brain', '10.1093/brain/awl309', 'c'],
  keanepre: ['Keane JR', 1990, 'The pretectal syndrome: 206 patients', 'Neurology', '10.1212/wnl.40.4.684', 'a'],
  richards: ['Richards BW, Jones FR, Younge BR', 1992, 'Causes and prognosis in 4,278 cases of paralysis of the oculomotor, trochlear, and abducens nerves', 'Am J Ophthalmol', '10.1016/s0002-9394(14)74718-x', 'a'],
  patel: ['Patel SV and others', 2004, 'Incidence, associations, and evaluation of sixth nerve palsy using a population-based method', 'Ophthalmology', '10.1016/j.ophtha.2003.05.024', 'a'],
  thurston: ['Thurston SE and others', 1988, 'Two distinct deficits of visual tracking caused by unilateral lesions of cerebral cortex in humans', 'Ann Neurol', '10.1002/ana.410230309', 'a'],
  shaikho: ['Shaikh AG and others', 2010, 'Oculopalatal tremor explained by a model of inferior olivary hypertrophy and cerebellar plasticity', 'Brain', '10.1093/brain/awp323', 'a'],
  shaikhm: ['Shaikh AG and others', 2008, 'Saccadic burst cell membrane dysfunction is responsible for saccadic oscillations', 'J Neuroophthalmol', '10.1097/WNO.0b013e31818eb3a5', 'a'],
  bahn: ['Bahn RS', 2010, "Graves' ophthalmopathy", 'N Engl J Med', '10.1056/NEJMra0905750', 'a'],
  halmagyis: ['Halmagyi GM and others', 1994, 'Jerk-waveform see-saw nystagmus due to unilateral meso-diencephalic lesion', 'Brain', '10.1093/brain/117.4.789', 'a'],
  baloh: ['Baloh RW', 2003, 'Vestibular neuritis', 'N Engl J Med', '10.1056/NEJMcp021154', 'c'],
  waespew: ['Waespe W, Wichmann W', 1990, "Oculomotor disturbances during visual-vestibular interaction in Wallenberg's lateral medullary syndrome", 'Brain', '10.1093/brain/113.3.821', 'f'],
  chen: ['Chen AL and others', 2010, 'The disturbance of gaze in progressive supranuclear palsy', 'Front Neurol', '10.3389/fneur.2010.00147', 'a'],
  pierrotc: ['Pierrot-Deseilligny C, Milea D, Müri RM', 2004, 'Eye movement control by the cerebral cortex', 'Curr Opin Neurol', '10.1097/00019052-200402000-00005', 'a'],
  rivaud: ['Rivaud S and others', 1994, 'Eye movement disorders after frontal eye field lesions in humans', 'Exp Brain Res', '10.1007/BF00232443', 'a'],
  fisher: ['Fisher CM', 1967, 'Some neuro-ophthalmological observations', 'J Neurol Neurosurg Psychiatry', '10.1136/jnnp.30.5.383', 'c'],
  meienberg: ['Meienberg O, Büttner-Ennever JA, Kraus-Ruppert R', 1981, 'Unilateral paralysis of conjugate gaze due to lesion of the abducens nucleus', 'Neuro-Ophthalmology', '10.3109/01658108109010259', 'c'],
  frohman: ['Frohman EM and others', 2005, 'The neuro-ophthalmology of multiple sclerosis', 'Lancet Neurol', '10.1016/s1474-4422(05)00992-0', 'c'],
  keanecs: ['Keane JR', 1996, 'Cavernous sinus syndrome: analysis of 151 cases', 'Arch Neurol', '10.1001/archneur.1996.00550100033012', 'a'],
  pierrotv: ['Pierrot-Deseilligny C, Milea D', 2005, 'Vertical nystagmus: clinical facts and hypotheses', 'Brain', '10.1093/brain/awh532', 'a'],
  leighpan: ['Leigh RJ, Robinson DA, Zee DS', 1981, 'A hypothetical explanation for periodic alternating nystagmus', 'Ann N Y Acad Sci', '10.1111/j.1749-6632.1981.tb30906.x', 'c'],
  kaminski: ['Kaminski HJ and others', 1990, 'Why are eye muscles frequently involved in myasthenia gravis?', 'Neurology', '10.1212/wnl.40.11.1663', 'c'],
  terao: ['Terao Y and others', 2013, "New perspectives on the pathophysiology of Parkinson's disease as assessed by saccade performance", 'Clin Neurophysiol', '10.1016/j.clinph.2013.01.021', 'a'],
  choi: ['Choi KD, Jung DS, Kim JS', 2004, 'Specificity of "peering at the tip of the nose" for a diagnosis of thalamic hemorrhage', 'Arch Neurol', '10.1001/archneur.61.3.417', 'a'],
  hanson: ['Hanson MR and others', 1986, 'Selective saccadic palsy caused by pontine lesions', 'Ann Neurol', '10.1002/ana.410200206', 'a'],
  jacobson: ['Jacobson DM', 2001, 'Relative pupil-sparing third nerve palsy: etiology and clinical variables predictive of a mass', 'Neurology', '10.1212/wnl.56.6.797', 'f'],
  strupp: ['Strupp M and others', 2017, 'Bilateral vestibulopathy: diagnostic criteria (Bárány Society)', 'J Vestib Res', '10.3233/VES-170619', 'a'],
  demerd: ['Demer JL and others', 2007, "MRI evidence for widespread orbital dysinnervation in dominant Duane's retraction syndrome", 'Invest Ophthalmol Vis Sci', '10.1167/iovs.06-0632', 'c'],
  xia: ['Xia S and others', 2014, "MRI findings in Duane's ocular retraction syndrome", 'Clin Radiol', '10.1016/j.crad.2013.12.010', 'a'],
  rambold: ['Rambold H, Kömpf D, Helmchen C', 2001, 'Convergence retraction nystagmus: a disorder of vergence?', 'Ann Neurol', '10.1002/ana.1263', 'a'],
  pierrota: ['Pierrot-Deseilligny C, Gautier JC, Loron P', 1988, 'Acquired ocular motor apraxia due to bilateral frontoparietal infarcts', 'Ann Neurol', '10.1002/ana.410230216', 'a'],
  bhid: ['Bhidayasiri R, Plant GT, Leigh RJ', 2000, 'A hypothetical scheme for the brainstem control of vertical gaze', 'Neurology', '10.1212/wnl.54.10.1985', 'a'],
  marti: ['Marti S and others', 2008, 'A model-based theory on the origin of downbeat nystagmus', 'Exp Brain Res', '10.1007/s00221-008-1396-7', 'a'],
  kaneko: ['Kaneko CR', 1996, 'Effect of ibotenic acid lesions of the omnipause neurons on saccadic eye movements in rhesus macaques', 'J Neurophysiol', '10.1152/jn.1996.75.6.2229', 'a'],
  suzuki: ['Suzuki Y and others', 1995, 'Deficits in torsional and vertical rapid eye movements after lesions of the riMLF', 'Exp Brain Res', '10.1007/BF00241117', 'a'],
  selhorst: ['Selhorst JB and others', 1976, 'Disorders in cerebellar ocular motor control I. Saccadic overshoot dysmetria', 'Brain', '10.1093/brain/99.3.497', 'a'],
  wu: ['Wu YT, Cafiero-Chin M, Marques C', 2015, 'Wall-eyed bilateral internuclear ophthalmoplegia: review', 'Clin Exp Optom', '10.1111/cxo.12200', 'a'],
  johnston: ['Johnston JL, Sharpe JA', 2025, 'Wall-eyed internuclear ophthalmoplegia: history and hypothesis', 'Can J Neurol Sci', '10.1017/cjn.2024.317', 'a'],
  roig: ['Roig C and others', 1994, 'Nuclear oculomotor nerve syndrome due to mesencephalic infarction or hemorrhage (in Spanish)', 'Neurologia', 'PMID:8086184', 'a'],
  bogous: ['Bogousslavsky J and others', 1983, 'Internuclear ophthalmoplegia, prenuclear paresis of contralateral superior rectus, and bilateral ptosis', 'J Neurol', '10.1007/BF00313631', 'a']
};

/* what else runs through the damaged area, for the brain lesions (written for the right side) */
const TR = {
  nuc3: [['Third nerve nucleus, right', 'Right third nerve palsy'], ['Crossing superior rectus fibers', 'Weak upgaze of the left eye too'], ['Central caudal nucleus, midline', 'Ptosis on both sides'], ['Red nucleus and cerebellar outflow nearby', 'Left tremor or ataxia'], ['Cerebral peduncle, if the lesion extends forward', 'Left hemiparesis (Weber syndrome)']],
  ino: [['Medial longitudinal fasciculus, right', 'Slow or absent adduction of the right eye'], ['Otolith fibers in the same bundle', 'Skew, right eye often higher'], ['Vertical vestibular fibers in the same bundle', 'Weak vertical reflex, vertical gaze-evoked nystagmus when both sides are hit']],
  webino: [['Both medial longitudinal fasciculi', 'Neither eye adducts'], ['Vertical vestibular fibers on both sides', 'Poor vertical reflex and gaze holding']],
  nuc6: [['Sixth nerve motor neurons', 'Right eye does not abduct'], ['Internuclear neurons to the left MLF', 'Left eye does not adduct'], ['Facial nerve fibers looping over the nucleus', 'Right facial weakness, forehead included']],
  pprf: [['Burst neurons for right saccades', 'No right saccades'], ['Medial lemniscus, just in front', 'Left loss of vibration and position sense'], ['Corticospinal tract, further forward', 'Left hemiparesis']],
  oneh: [['Right sixth nucleus or PPRF', 'No right gaze in either eye'], ['Right MLF', 'No adduction of the right eye'], ['Facial nerve fibers', 'Right facial palsy: eight-and-a-half syndrome']],
  upbeat: [['Ventral tegmental tract, both sides', 'Eyes sink and beat up'], ['Medial lemniscus nearby', 'Loss of position sense']],
  rimlf: [['riMLF, both sides', 'No vertical saccades'], ['Medial thalamus, same artery (Percheron)', 'Drowsiness, memory loss'], ['Interstitial nucleus of Cajal', 'Poor vertical gaze holding']],
  pari: [['Posterior commissure', 'Upgaze palsy, lid retraction'], ['Pretectal fibers for the light reflex', 'Light-near dissociation'], ['Aqueduct', 'Hydrocephalus'], ['Fourth nerve, if the lesion extends down', 'Vertical double vision']],
  psp: [['riMLF', 'Slow vertical saccades'], ['Superior colliculus and nigra', 'Square wave jerks'], ['Central mesencephalic reticular formation', 'Later, slow horizontal saccades']],
  inc: [['Interstitial nucleus of Cajal, right', 'Torsional and vertical drift, tilt of the head to the left'], ['riMLF (spared)', 'Quick phases are kept']],
  dip: [['Cortex and basal ganglia, widespread', 'Coma, loss of voluntary gaze'], ['Pontine gaze centers and vestibular pathways (spared)', 'Full horizontal movement on head turning']],
  opso: [['Cerebellar vermis and fastigial nucleus', 'Loss of control over saccade burst neurons; ataxia'], ['Cortex and brainstem, often', 'Myoclonus, irritability']],
  opt: [['Central tegmental tract', 'Loss of the brake on the olive'], ['Inferior olive', 'Rhythmic firing'], ['Nucleus ambiguus outflow', 'Palatal tremor']],
  skew: [['Otolith pathway at the vestibular nucleus, before it crosses', 'Right eye lower, tilt to the right'], ['The same pathway above the pons, after it crosses', 'The reverse: left eye lower, tilt to the left']],
  wall: [['Vestibular nuclei', 'Vertigo, nystagmus, skew'], ['Inferior cerebellar peduncle', 'Saccades pulled to the right, right limb ataxia'], ['Spinal trigeminal tract', 'Right facial loss of pain and temperature'], ['Spinothalamic tract', 'Left body loss of pain and temperature'], ['Nucleus ambiguus', 'Hoarseness, trouble swallowing'], ['Descending sympathetic fibers', 'Right Horner syndrome']],
  nph: [['Nucleus prepositus and medial vestibular nucleus', 'Horizontal gaze is not held'], ['Interstitial nucleus of Cajal (spared)', 'Vertical gaze is held better']],
  floc: [['Flocculus to the superior vestibular nucleus', 'Downbeat nystagmus'], ['Flocculus to the integrator', 'Gaze-evoked nystagmus'], ['Pontine nuclei to flocculus', 'Jerky pursuit, cannot cancel the vestibular reflex']],
  nod: [['Nodulus to the vestibular nuclei', 'Unstable velocity storage: periodic alternating nystagmus'], ['Vestibulospinal control', 'Truncal ataxia']],
  verm: [['Dorsal vermis to the fastigial nucleus', 'Short saccades to the right'], ['Midline spinocerebellum', 'Gait ataxia']],
  fast: [['Fastigial outflow, which crosses at once', 'A one-sided nucleus lesion usually damages fibers from the other side too, so clinical signs are often on both sides'], ['Superior cerebellar peduncle nearby', 'Limb ataxia']],
  fef: [['Frontal eye field and its descending fibers', 'Eyes toward the lesion'], ['Motor cortex, just behind', 'Left face and arm weakness'], ['Frontal language network of the dominant hemisphere, usually the {L}', 'Non-fluent aphasia if a lesion on that side extends into it']],
  ppc: [['Both parietal eye fields', 'Late, inaccurate visual saccades'], ['Dorsal visual stream', 'Misreaching, seeing one object at a time'], ['Lower visual fields, if white matter is hit', 'Lower field loss']],
  mt: [['MT and MST to the pontine nuclei', 'Poor pursuit to the right'], ['Optic radiation nearby', 'Left visual field loss'], ['Parietal lobe', 'Neglect of the opposite side, mostly after {R}-sided lesions']],
  pd: [['Nigra pars reticulata to the colliculus', 'Small saccades'], ['Nigrostriatal dopamine loss', 'Slowness, rigidity, tremor']]
};
TR.flut = TR.opso;
const PER = ['cn3', 'cn3p', 'cn3s', 'cn3i', 'cn4', 'cn6', 'cavs', 'mfs', 'mg', 'ted', 'duane', 'vn', 'bvp'];
for (const l of L) { l.full = l.group === g7 ? 'Thalamic hemorrhage: ' + l.name[0].toLowerCase() + l.name.slice(1) : l.name; if (TR[l.id]) l.tracts = TR[l.id]; l.loc = l.loc || (PER.includes(l.id) ? 'P' : 'C'); }

/* build model parameters for a lesion on a side */
function build(les, side, k, form) {
  const p = S.healthy(); if (!les) return p;
  p.fix = les.fix; les.make(p, k); const f = les.forms && les.forms[form || 0]; if (f && f[2]) f[2](p, k); return les.sided && side === 'L' ? S.mirror(p) : p;
}
const API = { L, A, NAMES, PATHS, REFS, build, byId: id => L.find(x => x.id === id), groups: [g1, g0, g4, g2, g3, g5, g7, g6] };
if (typeof module !== 'undefined') module.exports = API; else root.EyeLesions = API;
})(this);

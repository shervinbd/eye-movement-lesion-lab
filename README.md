# Eye movement lesion lab

An interactive teaching tool for neurology residents and medical students. Choose a lesion, run bedside eye movement tests on a simulated 3D patient, and see which nerve or pathway is damaged and why the pattern appears.

**Open it here: https://shervinbd.github.io/eye-movement-lesion-lab/**

For education only. Not for diagnosis or treatment decisions.

## What it covers

- Cranial nerve palsies (including third nerve divisions), muscle and neuromuscular disease, Miller Fisher syndrome
- Brainstem, cerebellar and hemispheric lesions, and thalamic hemorrhage by site, with the tracts involved
- BPPV by canal, with positional tests
- Repositioning maneuvers at the bottom of each BPPV page, only those that apply to that canal (Epley, Semont, barbecue roll, both Gufoni versions, head shaking, Yacovino). Body, canal crystals, eyes and eye trace run together, with the expected eye movement for every step
- A HINTS exam mode, a peripheral or central filter, and a mystery patient quiz

## Run it on your own computer

The page loads its data with `fetch`, so it needs a local web server. Opening `index.html` directly will not work.

```
python3 -m http.server 8000
```

Then open http://localhost:8000. It needs WebGL and an internet connection, because three.js and the font load from public CDNs.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Page, bedside tests, HINTS and quiz |
| `sim.js` | Eye movement and eye muscle simulation |
| `ear.js`, `earview.js` | Canals, crystals, head positions, and the inner ear view |
| `lesions.js` | Lesions, explanations and references |
| `scene.js`, `anatomy.json` | 3D brain, nerves and eye muscles |
| `face.js`, `face.json`, `skin.jpg`, `relief.jpg` | 3D face |
| `body.js`, `body.json` | 3D body and couch for positional tests and maneuvers |

## Tests

```
node tests/behavior.test.js
```

## Limits

Lesions are typical textbook forms. Nerve palsies and BPPV are simulated; brain lesion patterns are set from published descriptions. Twelve key papers were read in full and are marked in the reference lists; most of the others were read as abstracts. The page footer has the full list of limits.

## Copyright and reuse

This educational resource was developed with AI-assisted content creation and software development.

© 2026 Shervin Badihian. Open for reuse. Some files hold both code and content, so the split is by kind of material:

| Material | License |
| --- | --- |
| Program code, including the tests | [MIT](LICENSE) |
| Teaching text and original drawings, wherever they appear | [CC BY 4.0](LICENSE-CONTENT) |
| Brain meshes, face model and body model (below) | Their own terms |

To credit the content: "Eye movement lesion lab by Shervin Badihian, CC BY 4.0", with a link to https://shervinbd.github.io/eye-movement-lesion-lab/ and a note of any changes.

The brain, face and body models are third-party material, modified for this project, and keep their own terms:

- Brain meshes in `anatomy.json`: adapted (simplified and recolored) from BodyParts3D, © 2008 Life Science Integrated Database Center, licensed under [CC Attribution-Share Alike 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). The adapted meshes stay under that license.
- Face model in `face.json`, `skin.jpg` and `relief.jpg`: adapted from the [ICT FaceKit](https://github.com/ICT-VGL/ICT-FaceKit) light model, © 2020 USC Institute for Creative Technologies, MIT. Keep [`ict-facekit-license.txt`](ict-facekit-license.txt) with any copy of these files.
- Body model in `body.json`: adapted (reshaped, dressed and recolored) from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh, shape targets and rig, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

The page loads three.js r128 (MIT) and the Schibsted Grotesk font (SIL Open Font License) from outside services.

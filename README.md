# Playfield Labs

Website for [tryworldlabs.com](https://tryworldlabs.com).

The homepage is a warm, orange, scroll-driven WebGL field. Procedural silk terrain, sparkles, dust, cursor trails, and click ripples surround particle sculptures that morph through six story chapters. The copy introduces Playfield Labs' original training data, game-engine learning environments, long-horizon tasks, and controlled evaluation. Chapter numbers identify the story sequence; they are not research or business metrics. The research thesis and email contact remain accessible.

The original sculptures follow the research itself: layered data sheets with moving tokens; a stepped game environment with an agent moving toward a goal gate; a branching planning graph with travelling signals; a scanning verification frame; and a connected research loop linking data, worlds, planning, and evaluation. These are conceptual process illustrations, not screenshots of implemented products or reported benchmark results. All geometry is sampled once from weighted lines, boxes, and nodes. The scene reuses one sculpture draw call and the same particle count; motion runs in the vertex shader.

`index.html` contains all homepage CSS and one inline module, with no build step, images, or videos. It can be opened directly as a local file; an internet connection is needed for the Three.js r160 CDN import and Google Fonts Geist. Ambient audio starts only after choosing Sound on. The page supports mobile layouts, keyboard navigation, reduced motion, and a readable scroll story when WebGL or the CDN is unavailable.

The hero is visible in the initial HTML. There is no loading overlay, progress counter, artificial startup delay, or scroll lock; the WebGL scene initializes behind the usable page.

The WebGL scene uses a bounded render resolution independent of DOM text: at most 1.1 million pixels on desktop and 480,000 on small screens. Terrain streak noise is interpolated from the vertex shader instead of recalculated per pixel. Geometry is reduced, invisible ceiling layers are skipped, and idle trail textures and settled particle buffers stop uploading. The scene targets 60 frames per second during interaction and 30 while idle (15 with reduced motion), and lowers resolution further if sustained frame delays are detected. Film grain stays on one static viewport-sized layer; rendering stops in hidden tabs.

## Files

- `index.html`: standalone procedural WebGL homepage, including styles, shaders, sound, and interactions.
- `memo.html`, `memo.css`: a detailed research memo at `/memo` covering game-engine RL, connected creative workflows, verification, existing-game partnerships, a proposed hosting model, broader simulation applications, and controlled experiments. It cites eight research papers and four primary technical references. The memo retains its editorial typography and responsive and print layouts.
- `horizon.css`: retained layout and typography for the research memo. The homepage uses inline styles.
- `assets/memo-figures/`: original workflow and training-loop diagrams, two source-derived research charts, mobile SVG compositions, downloadable PNGs, and the chart data in `research-data.csv`.
- `scripts/render-memo-figures.py`: optional Matplotlib authoring script for the figures; the site serves the committed assets and needs no Python runtime or build step.
- `assets/` and root icons: brand mark, local fonts, and their licenses.
- `scripts/dev-server.js`: local static server.
- `vercel.json`: production URL settings, including redirects from the retired `/benchmark` and `/benchmark.html` URLs to the homepage.

## Development

Use Node.js 22 or later. No dependencies or build step are required.

```bash
npm run dev
```

Open `http://localhost:3000`. Set `PORT` to use another port.

## Production

Pushes to `master` in [dhruvchaudhariwork/worldlabs-site](https://github.com/dhruvchaudhariwork/worldlabs-site) automatically deploy to [tryworldlabs.com](https://tryworldlabs.com) through Vercel.

## Illustration assets

The `/gyms` library documents ten implemented task environments separately from the research memo. Its static task briefs, native Blender reference renders, telemetry schematics, and public JSON evidence are exported from the private Playfield Gyms source checkout. The public page includes the exact execution limits and labels scripted reference results separately from learned-policy performance. It uses no WebGL, loading screen, or continuously running animation. `python scripts/check-gyms.py` runs optional headless layout, filter, detail, and evidence-link checks against the local server; it requires Python Playwright installed separately and never attaches to a user browser.

The current memo contains three figures in the shared homepage style:

1. An original cross-tool workflow showing asset authoring, engine integration, runtime verification, and shared task state.
2. An original proposed execution/training architecture with protected verification, episode records, and model updates owned by the AI lab.
3. Two independently redrawn research charts. Panel A uses GPT-5.4/Codex rows from [GameDevBench v2, Table 2](https://arxiv.org/html/2602.11103v2#S4.T2.fig1): 41.1% versus 52.0% pass@1 without/with screenshot and video feedback. This is an inference comparison with different inference costs, not an RL training result. Panel B uses [Play to Generalize v4, Table 2](https://arxiv.org/html/2506.08011v4#S2.T2): Qwen2.5-VL-7B versus ViGaL Snake + Rotation on MathVista (68.0 → 71.9), MathVerse (49.0 → 52.4), and MathVision (26.0 → 27.5). Error bars are the reported after-RL standard deviations over three runs (0.4, 0.2, 0.3 percentage points). Baseline variability is not reported. Both charts use full 0–100% axes and describe separate experiments, not a common leaderboard.

The diagrams describe proposals, not an implemented product. The charts visualize published numerical results, not Playfield Labs measurements; no original paper artwork is reproduced. Source versions, exact values, and uncertainty are recorded in the downloadable CSV. The authoring script embeds the local Geist glyphs as SVG paths and writes a separate mobile layout for each asset, keeping labels sharp and independent of external fonts. To regenerate, use the optional command documented at the top of the script.

The retained illustration from the earlier memo is a conceptual image generated with the built-in image-generation tool, not a screenshot of an implemented environment. It is saved as `assets/memo-environment.jpg` (1600 × 800) and `assets/memo-environment-800.jpg` (800 × 400). The current memo uses a text-based illustrative task; the earlier illustration is retained as an unused source asset. The local EB Garamond and Geist fonts are losslessly compressed to WOFF2; glyph coverage and advance metrics are preserved, with the original licenses alongside them.

<details>
<summary>Cover generation prompt</summary>

Use case: stylized-concept. Asset type: wide editorial cover illustration for a Playfield Labs research memo about AI agents completing work across game engines and creative tools. Create a refined architectural-scale model of a small playable 3D test environment: two pale concrete platforms joined by a narrow walkable bridge, with a simple rectangular sliding gate and its frame at the far end. The gate is the single focal object, in a muted desaturated green-gray. One small white cylindrical player proxy on the bridge suggests gameplay testing. A separated wireframe study of the same rectangular gate stands unobtrusively beside the model, suggesting an asset moving from creation to integration. Precise orthographic three-quarter view, elegant technical monograph rendering, off-white matte background, very soft natural shadows, subtle surface texture. Wide 2:1 composition with generous breathing room, scene centered and readable at small size. Restrained grayscale with only the green-gray gate as accent. No text, numbers, labels, logos, interface panels, browser chrome, arrows, gradients, glow, scenery, robots, or decorative objects. This is a conceptual editorial illustration, not a product screenshot.

</details>

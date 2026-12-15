# Playfield Labs

The homepage, gym library, research memo, developer proposals and contact page share local fonts and static HTML. The local Node server and Vercel both run the same inquiry handler.

## Development

Use Node.js 22 or later. Run `npm ci`, then `npm run dev`. The server defaults to port 3000. There is no build step.

Run `node --test` for inquiry checks with an in-memory mail transport. The optional browser checks in `scripts/check-gyms.py` require Python Playwright, Chromium and the local server on port 3000.

## Contact and game proposals

Both forms post JSON to `/api/inquiry`. Nodemailer sends plain text to the published Playfield address. The visitor supplies the reply address only. The handler does not store submissions. Keep secrets in server-side environment settings. The local server reads the process environment.

Direct submission requires an authorized SMTP account, an approved sender address and outbound SMTP access. Configure `SMTP_HOST`, `SMTP_PORT` (465 for implicit TLS or 587 for required STARTTLS), `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` (bare email address). Without configuration the forms prepare drafts for visitors to send themselves.

The handler limits JSON to 16 KiB and allows up to ten mail attempts per minute per warm function instance across both forms. The limit resets on cold starts and cannot coordinate separate instances. Origin checks restrict browsers but direct clients can omit or forge those headers. Before enabling public traffic, apply a per-client rate limit and a global quota for POST /api/inquiry at the hosting layer. Check the real request size at ingress if the platform parses or normalizes JSON before invocation.

Test both forms with permission, check receipt in the Playfield inbox and verify Reply-To. A configured status only indicates that settings are present. An SMTP acceptance response cannot confirm inbox delivery.

## Production

Pushes to `master` in [dhruvchaudhariwork/worldlabs-site](https://github.com/dhruvchaudhariwork/worldlabs-site) automatically deploy to [tryworldlabs.com](https://tryworldlabs.com) through Vercel.

## Illustration assets

The [gym samples and capture plan](docs/gym-samples.md) documents the ten scripted reference logs, their image provenance, the limits of the public export and proposed native work. Run `python scripts/check-samples.py` alongside the gym layout checks to compare the interactive viewer with the checked-in JSON.

The current memo contains three figures in the shared homepage style:

1. An original cross-tool workflow showing asset authoring, engine integration, runtime verification, and shared task state.
2. An original proposed execution/training architecture with protected verification, episode records, and model updates owned by the AI lab.
3. Two independently redrawn research charts. Panel A uses GPT-5.4/Codex rows from [GameDevBench v2, Table 2](https://arxiv.org/html/2602.11103v2#S4.T2.fig1): 41.1% versus 52.0% pass@1 without/with screenshot and video feedback. This is an inference comparison with different inference costs, not an RL training result. Panel B uses [Play to Generalize v4, Table 2](https://arxiv.org/html/2506.08011v4#S2.T2): Qwen2.5-VL-7B versus ViGaL Snake + Rotation on MathVista (68.0 → 71.9), MathVerse (49.0 → 52.4), and MathVision (26.0 → 27.5). Error bars are the reported after-RL standard deviations over three runs (0.4, 0.2, 0.3 percentage points). Baseline variability is not reported. Both charts use full 0–100% axes and describe separate experiments, not a common leaderboard.

The diagrams describe proposals, not an implemented product. The charts visualize published numerical results, not Playfield Labs measurements; no original paper artwork is reproduced. Source versions, exact values, and uncertainty are recorded in the downloadable CSV. The authoring script embeds the local Geist glyphs as SVG paths and writes a separate mobile layout for each asset, keeping labels sharp and independent of external fonts. To regenerate, use the optional command documented at the top of the script.

The retained illustration from the earlier memo is a conceptual image generated with the built-in image-generation tool, not a screenshot of an implemented environment. It is saved as `assets/memo-environment.jpg` (1600 × 800) and `assets/memo-environment-800.jpg` (800 × 400). The homepage uses this illustration as a concept study. The local EB Garamond and Geist fonts are losslessly compressed to WOFF2; glyph coverage and advance metrics are preserved, with the original licenses alongside them.

<details>
<summary>Cover generation prompt</summary>

Use case: stylized-concept. Asset type: wide editorial cover illustration for a Playfield Labs research memo about AI agents completing work across game engines and creative tools. Create a refined architectural-scale model of a small playable 3D test environment: two pale concrete platforms joined by a narrow walkable bridge, with a simple rectangular sliding gate and its frame at the far end. The gate is the single focal object, in a muted desaturated green-gray. One small white cylindrical player proxy on the bridge suggests gameplay testing. A separated wireframe study of the same rectangular gate stands unobtrusively beside the model, suggesting an asset moving from creation to integration. Precise orthographic three-quarter view, elegant technical monograph rendering, off-white matte background, very soft natural shadows, subtle surface texture. Wide 2:1 composition with generous breathing room, scene centered and readable at small size. Restrained grayscale with only the green-gray gate as accent. No text, numbers, labels, logos, interface panels, browser chrome, arrows, gradients, glow, scenery, robots, or decorative objects. This is a conceptual editorial illustration, not a product screenshot.

</details>

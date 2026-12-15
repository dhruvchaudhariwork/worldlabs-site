# Gym samples and capture plan

## Developer note

The [catalog](../assets/gyms/catalog.json) maps ten gym IDs to images and per-gym JSON in release 0.1.0. [The release report](../assets/gyms/verification.json) records 120 scripted successes across four seeds and three difficulties per gym, plus ten rejected no-op controls. Its scope covers mechanics and artifacts. It provides no trained-policy scores, pixel-only evaluation or production training corpus.

[The library](../gyms.html) keeps thumbnails, briefs and links readable without scripts. [The viewer](../samples.js) fetches a gym’s JSON only when opened. For example, [SpanWorks](../assets/gyms/spanworks.json) has one canonical episode at seed 17, difficulty 1. Its 13 authoring actions precede 18 runtime actions. The other 11 cases supply summaries. The viewer preserves action order and raw pairs, numbers steps from one and counts Boolean verifier flags across groups. Those checks describe the episode as a whole. They are neither action labels nor rewards. The negative case is a separate run.

| Preview source | What it supports |
| --- | --- |
| SpanWorks, Workcell Clearance, Gate Foundry, Asset Rescue | Native Blender Cycles renders of reference assets. Compare the WebP bytes with `preview_attribution.published_image_sha256`. The original source artifact hashes alone cannot recreate the underlying files. |
| Relay Vault, Occluded Inspection | Static reconstructions of a telemetry route and logged camera coverage. |
| Cargo Dock | SVG of a recorded Bullet trajectory. Its 492 physics ticks and the [39 recorded actions](../assets/gyms/cargo_dock.json) use different units. The export supplies no tick-to-action map. |
| Freight Lift, Circuit Recovery, Airlock Authority | Schematics of lift travel, controller state and the airlock assembly. |
| [Harbor pilot](../assets/harbor-verification.json) | Separate migration study with 42 scripted histories and fault controls. No action log or replay media is supplied here. |

The UI cites the per-gym record and its preview attribution. SVG annotations are read as diagram labels. No image is a gameplay screenshot or synchronized frame. The native projects, verifier binaries, action dictionary, observation streams and reward histories are absent here.

To refresh, review the approved public files together, update the HTML metadata, descriptions and selected check keys, then run `python scripts/check-gyms.py` and `python scripts/check-samples.py` against the local server on port 3000 with Playwright and Chromium available. These checks compare the export with itself and its presentation. They cannot independently replay the native environments.

## Prioritized next work

These are proposals for later, separately authorized work. This site change does not modify any native gym.

1. **Curate one redacted Cargo Dock trace.** Arrange read access to the source repository, a pinned release and permission to export the data. A separate read-only spot-check supplied by the project owner reports a 39-step episode with actions, rewards, flags, structured state and a local path. This site audit did not inspect that source. Confirm the episode identity, seed, difficulty, policy, source revision and verifier result before joining anything. Matching length alone is insufficient.

   Define a versioned allowlist of public fields with types, units, action meanings and observation timing. Keep agent-visible inputs separate from privileged verifier state. Export a new file from the allowlist. Reject unexpected nested fields, local paths, identifiers, tokens, private assets and free-form logs. Review the resulting file manually, hash the public bytes and record the redaction version. Require every action to match the public sequence, check terminal flags against the verifier and test that a deliberately introduced private field fails review. Never serve the raw source log.

2. **Capture synchronized media separately.** Arrange the original Panda3D/Bullet project, compatible engine build, render-capable runner, approved camera and licensed assets. Cargo Dock currently runs headless. Capture a fixed overhead view plus optional close-ups during a validated replay. Store action index, pre/post state, physics tick interval, simulation time, frame index and camera metadata in a sidecar. Confirm the payload pose, collision events and terminal outcome match the reference within documented tolerances. If they diverge, keep the static diagram. Label offscreen renders, reconstructed overlays and actual agent observations separately. Publish small stills first with optional on-demand media, text equivalents and manual stepping. Measure mobile transfer and decoding before expanding.

3. **Add paired failure and recovery tasks.** Start with a blocked aisle in Workcell Clearance or a shifted obstacle in Cargo Dock. Compare a valid solution, an idle control and a plausible failing attempt on the same seed. Verify clearance, final pose and recovery cost from independent state. For SpanWorks, pair an intact-looking but unsupported deck with a traversable repair. This needs the original Blender export, Godot import and collision checks. Save before/after geometry and contact evidence. Keep the existing release frozen and hold out new layouts and assets for evaluation.

4. **Expand only after native verification.** For the harbor study, compare migrations on unseen ownership histories, interrupted updates and resumed play. That requires the Godot town, SQLite fixtures and grader. For Roblox, the current evidence covers Lune/Luau and place artifacts. Arrange Studio play-mode, physics and replication tests before claiming those behaviors. Hosted OpenGameEval jobs, learned-policy training and pixel-only evaluation remain untested. Report any future policies separately by observation access, task split, seed, action budget and failure type, alongside scripted and idle controls.

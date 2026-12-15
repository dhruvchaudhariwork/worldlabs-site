// Load one published episode on demand. The preview is static, never a per-step frame.
(() => {
  const dialog = document.querySelector('#sample');
  if (!dialog.showModal) return;
  const find = selector => dialog.querySelector(selector);
  const slider = find('#step');
  const previews = [...document.querySelectorAll('.gym-card')];
  const records = new Map();
  let active, request;

  // Plain-language excerpts keyed to the actual verification flags. No action decoding.
  const highlights = {
    spanworks: ['runtime', ['actual_glb_imported', 'actual_bridge_contacts', 'native_goal_reached'],
      'Godot imported the GLB. The character made contact with the bridge and reached the goal.'],
    workcell_clearance: ['runtime', ['fresh_import_geometry_checks_pass', 'fresh_payload_sweeps_clear'],
      'A fresh import passed geometry checks and the payload cleared the aisle.'],
    gate_foundry: ['controller_artifact', ['terminal_passage_verified', 'terminal_secured_after_passage'],
      'The controller verified passage and secured the gate afterward.'],
    relay_vault: ['runtime', ['correct_cargo', 'delivery_complete', 'energy_remaining'],
      'The right cargo reached the bay with energy to spare.'],
    freight_lift: ['runtime', ['upper_landing_reached', 'auxiliary_door_regression'],
      'The passenger reached the upper landing and the other door still worked.'],
    cargo_dock: ['runtime', ['native_payload_pose_matches_replay', 'native_payload_rotation_matches_replay'],
      'The saved payload position and rotation matched the physics replay.'],
    occluded_inspection: ['runtime', ['reopened_artifact_inspection_rays_match', 'reopened_artifact_targets_covered'],
      'After reopening the scene, the inspection rays matched and covered the targets.'],
    circuit_recovery: ['runtime', ['native_load_powered', 'no_safety_trip'],
      'The load regained power without a safety trip.'],
    asset_rescue: ['authoring', ['glb_object_set', 'glb:WorkbenchShelf', 'glb:WorkbenchTop'],
      'The GLB contained the expected objects, including the shelf and worktop.'],
    airlock_authority: ['controller_artifact', ['reference_cargo_delivered', 'reference_door_interlock'],
      'The controller delivered the cargo and passed the door interlock check.']
  };

  function displayStep(actions) {
    const step = Number(slider.value);
    const { stage, action } = actions[step - 1];
    const pair = '[' + action.join(', ') + ']';
    find('#number').textContent = `${step} / ${actions.length} · ${stage}`;
    find('#pair').textContent = pair;
    slider.setAttribute('aria-valuetext', `Step ${step} of ${actions.length}, ${stage}, pair ${pair}`);
    find('.current')?.classList.remove('current');
    find('.steps').children[step - 1].classList.add('current');
  }

  function renderEpisode(data, card) {
    const { canonical_episode: run, gym, preview_attribution: preview } = data;
    const actions = run?.actions;
    const reference = data.cases?.find(item => item.gym === card.id && item.policy === 'reference' &&
      item.seed === run?.seed && item.difficulty === run?.difficulty);
    if (gym?.id !== card.id || !reference || reference.steps !== run.steps ||
        reference.success !== run.success || reference.independent_verified !== run.independent_verified ||
        !Array.isArray(actions) || !actions.length ||
        actions.length !== run.steps || !actions.every(({ stage, action }) =>
          ['authoring', 'runtime'].includes(stage) && Array.isArray(action) &&
          action.length === 2 && action.every(Number.isInteger))) {
      throw new Error('No complete action log');
    }

    find('#identity').textContent = `Scripted · Seed ${run.seed} · Difficulty ${run.difficulty}`;
    const attribution = preview.render
      ? `Blender ${preview.native_version} · ${preview.render.engine} · Seed ${preview.seed}`
      : preview.caption;
    const kind = card.querySelector('figcaption').textContent;
    find('#credit').textContent = kind + ' · ' + attribution;
    if (!preview.render) {
      const description = document.createElement('span');
      description.textContent = card.querySelector('img').alt;
      find('#credit').append(description);
    }
    const counts = new Map();
    const marks = actions.map(({ stage }) => {
      counts.set(stage, (counts.get(stage) || 0) + 1);
      const mark = document.createElement('span');
      mark.className = stage;
      return mark;
    });
    find('#stages').textContent = [...counts].map(([stage, n]) => n + ' ' + stage).join(' · ') + ' actions';
    find('.steps').replaceChildren(...marks);
    slider.max = actions.length;
    slider.value = 1;
    slider.oninput = () => displayStep(actions);
    displayStep(actions);

    const groups = Object.entries(run.checks);
    if (!groups.length || !groups.every(([, values]) => values &&
        Object.values(values).length && Object.values(values).every(value => typeof value === 'boolean'))) {
      throw new Error('No usable verification details');
    }
    const flags = groups.flatMap(([, values]) => Object.values(values));
    const passed = flags.filter(value => value === true).length;
    const verified = run.success === true && run.independent_verified === true &&
      flags.length > 0 && passed === flags.length;
    const [group, keys, explanation] = highlights[card.id] || ['', [], 'Read the verifier flags below.'];
    find('#outcome').textContent = verified && keys.every(key => run.checks[group]?.[key] === true)
      ? explanation
      : 'Check the source for the recorded outcome.';
    const control = data.negative_case;
    find('#control').textContent = control?.policy === 'noop' && control.rejected === true
      ? `Separate control: doing nothing was rejected after ${control.steps} steps.` : '';
    find('#scope').textContent = data.scope;
    find('#checks summary').textContent = `${verified ? 'Verified' : 'Unconfirmed'} · ${passed} of ${flags.length} checks passed`;
    for (const [group, values] of groups) {
      const heading = document.createElement('h4');
      heading.textContent = group.replaceAll('_', ' ');
      const list = document.createElement('ul');
      for (const [name, value] of Object.entries(values)) {
        const item = document.createElement('li');
        const result = document.createElement('span');
        result.textContent = value === true ? 'Pass · ' : 'Failed · ';
        item.toggleAttribute('data-pass', value === true);
        const key = document.createElement('span');
        for (const part of name.split(/(?<=[_:])/)) {
          if (key.firstChild) key.append(document.createElement('wbr'));
          key.append(part);
        }
        item.append(result, key);
        list.append(item);
      }
      find('#flags').append(heading, list);
    }
    find('#episode').hidden = false;
    find('#load-state').textContent = '';
  }

  async function show(card) {
    active = card;
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const visible = previews.filter(item => !item.hidden);
    find('#position').textContent = `${visible.indexOf(card) + 1} of ${visible.length}`;
    find('#previous').disabled = find('#next').disabled = visible.length === 1;
    const image = card.querySelector('img');
    const name = card.querySelector('h3').textContent;
    find('#sample-title').textContent = name;
    find('#identity').textContent = 'Scripted reference';
    find('#assignment').textContent = card.querySelector('.description').textContent;
    const picture = new Image();
    picture.id = 'picture';
    picture.alt = image.alt;
    picture.src = image.src;
    find('#original').href = image.src;
    find('#original').replaceChildren(picture);
    find('#original').setAttribute('aria-label', 'Open full-size preview of ' + name + (image.src.endsWith('.webp') ? '. ' + image.alt : ''));
    find('#credit').textContent = card.querySelector('figcaption').textContent;
    find('#discuss').href = card.querySelector('.brief-links a:last-child').href;
    const url = find('#record').href = card.querySelector('.brief-links a').href;
    find('#episode').hidden = true;
    find('#flags').replaceChildren();
    find('#checks').open = false;
    find('#load-state').textContent = 'Loading reference record…';
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;

    try {
      if (!records.has(url)) {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error('Unavailable record');
        const data = await response.json();
        if (controller.signal.aborted) return;
        records.set(url, data);
      }
      renderEpisode(records.get(url), card);
    } catch {
      if (!controller.signal.aborted) {
        records.delete(url);
        find('#load-state').textContent = 'A complete reference sample is unavailable. Check the source record or reopen to retry.';
      }
    }
  }

  function move(offset) {
    const available = previews.filter(card => !card.hidden);
    show(available[(available.indexOf(active) + offset + available.length) % available.length]);
  }
  function stepBy(amount) {
    slider.value = Number(slider.value) + amount;
    slider.oninput();
  }
  find('#back-step').onclick = () => stepBy(-1);
  find('#forward-step').onclick = () => stepBy(1);
  find('#previous').onclick = () => move(-1);
  find('#next').onclick = () => move(1);
  find('#close-sample').onclick = () => dialog.close();
  // Chromium can move focus to browser chrome at the ends of a native dialog.
  // Recompute the boundaries when filtering disables buttons or a record fails.
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    const controls = [...dialog.querySelectorAll('button:enabled, a[href], input:enabled, summary')]
      .filter(element => element.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (event.target === dialog || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });
  dialog.addEventListener('close', () => request?.abort());
  for (const card of previews) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'open-sample';
    button.onclick = () => show(card);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'View sample for ' + card.querySelector('h3').textContent);
    const label = document.createElement('span');
    label.textContent = 'View sample ↗';
    const image = card.querySelector('img');
    image.replaceWith(button);
    button.append(image, label);
  }
})();

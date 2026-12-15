import { invalidField } from './inquiry-fields.js';

const form = document.querySelector('#inquiry');
const button = form.querySelector('button');
const status = form.querySelector('[role=status]');
const draft = document.querySelector('#draft');
const project = form.elements.kind.value === 'project';
const email = 'dhruv@tryworldlabs.com';
const gym = new URLSearchParams(location.search).get('gym');
if (!project && gym && !form.elements.message.value) {
  form.elements.message.value = 'About ' + gym.slice(0, 80) + ': ';
}

let draftOnly = false;
function updateDraft() {
  const data = new FormData(form);
  const subject = project ? 'Playfield game proposal' : 'Playfield contact';
  const body = [...data].filter(([key]) => key !== 'kind')
    .map(([key, value]) => key + ': ' + value).join('\r\n');
  draft.href = 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.toWellFormed());
}

function fallback(note) {
  status.textContent = note + ' Open the draft and send it in your email app, or email ' + email + ' directly.';
  draft.hidden = false;
}
form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  if (status.dataset.accepted) {
    status.textContent = '';
    delete status.dataset.accepted;
  }
  if (!draft.hidden) updateDraft();
});
const unavailable = 'Online submission is unavailable. Nothing was sent.';
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (button.disabled) return;
  const data = Object.fromEntries(new FormData(form));
  const invalid = invalidField(data);
  if (invalid) {
    const field = form.elements.namedItem(invalid);
    field.setCustomValidity({
      link: 'Use a public http:// or https:// link without spaces or login details.',
      email: 'Enter one email address with a full domain, such as name@example.org.'
    }[invalid] || 'Enter text for this field.');
    field.reportValidity();
    return;
  }
  if (draftOnly) {
    updateDraft();
    draft.click();
    status.textContent = 'Send the draft in your email app. If it didn’t open, email ' + email + ' directly.';
    return;
  }
  button.disabled = true;
  const fields = form.querySelectorAll('input, select, textarea');
  fields.forEach(field => field.disabled = true);
  draft.hidden = true;
  status.textContent = 'Sending…';
  try {
    const response = await fetch(form.action, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(30000)
    });
    const { state } = await response.json();
    if (response.ok && state === 'accepted') {
      status.textContent = 'The outgoing mail server accepted your message for delivery.';
      status.dataset.accepted = 'true';
      form.reset();
      draft.removeAttribute('href');
    } else if (state === 'invalid') {
      status.textContent = 'Nothing was sent. Check the email address and make sure all fields contain text.';
    } else if (state === 'limited') {
      status.textContent = 'Nothing was sent. Please wait a minute before trying again.';
    } else if (state === 'unavailable') {
      fallback(unavailable);
    } else throw new Error();
  } catch {
    fallback('We couldn’t confirm submission. Trying again could send a duplicate.');
  } finally {
    fields.forEach(field => field.disabled = false);
    if (!draft.hidden) updateDraft();
    button.disabled = false;
    if (document.activeElement === document.body) button.focus({ preventScroll: true });
  }
});

try {
  const response = await fetch(form.action, { signal: AbortSignal.timeout(6000) });
  if (response.ok && (await response.json()).state === 'configured') button.disabled = false;
  else throw new Error();
} catch {
  draftOnly = true;
  button.textContent = 'Open email draft →';
  button.disabled = false;
  status.textContent = 'Online submission is unavailable. Review and send the draft in your email app.';
}

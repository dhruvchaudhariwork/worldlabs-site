import { createSiteServer } from '../scripts/dev-server.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleInquiry } from '../api/inquiry.js';

const contact = { kind: 'contact', name: 'Tester', email: 'tester@example.org', message: 'A question' };
const project = { ...contact, kind: 'project', game: 'Test game', engine: 'Godot',
  link: 'https://example.org/demo', deal: 'License' };

async function post(body, sender, headers = {}, allow) {
  const req = { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body };
  const res = {
    setHeader() {},
    writeHead(code) { this.code = code; },
    end(json) { this.state = JSON.parse(json).state; }
  };
  await handleInquiry(req, res, () => sender && { sendMail: sender }, allow);
  return [res.code, res.state];
}

test('missing configuration never acknowledges a submission', async () => {
  assert.deepEqual(await post(contact), [503, 'unavailable']);
});

test('reject invalid fields before sending', async () => {
  for (const patch of [{ message: ' ' }, { message: 'a'.repeat(2001) },
    { email: 'a@example.org\r\nBcc: b@example.org' }, { link: 'file:///tmp' },
    { deal: 'Other' }, { engine: '' }, { kind: 'unknown' }]) {
    assert.deepEqual(await post({ ...project, ...patch }), [400, 'invalid']);
  }
});

test('both forms use a fixed recipient and preserve the supplied details', async () => {
  for (const body of [project, contact]) {
    let sent;
    const result = await post({ ...body, to: 'other@example.org' }, async message => {
      sent = message;
      return { accepted: [message.to] };
    });
    assert.deepEqual(result, [200, 'accepted']);
    assert.equal(sent.to, 'dhruv@tryworldlabs.com');
    assert.equal(sent.replyTo, body.email);
    for (const [key, value] of Object.entries(body)) {
      if (key !== 'kind') assert.ok(sent.text.includes(value));
    }
  }
});

test('reject failed or unconfirmed SMTP handoffs', async () => {
  for (const send of [async () => ({ accepted: [] }), async () => { throw new Error(); }]) {
    assert.deepEqual(await post(project, send), [502, 'unconfirmed']);
  }
});

test('reject ambiguous addresses, unsafe project links and control characters', async () => {
  for (const patch of [{ email: 'a..b@example.org' }, { email: 'x@example.org,b@example.org' },
    { email: 'x@-bad.example' }, { email: 'x@example.org\n' },
    { name: 'first\u2028second' }, { message: 'a\0b' }, { game: 'a'.repeat(101) },
    { link: 'https://user:pass@example.org' }, { link: 'https://example.org/a b' }]) {
    assert.deepEqual(await post({ ...project, ...patch }), [400, 'invalid']);
  }
});

test('check declared and parsed sizes, request type and browser origin', async () => {
  for (const [headers, status] of [
    [{ 'content-type': 'text/plain' }, 415], [{ 'content-encoding': 'gzip' }, 415],
    [{ 'content-length': '20000' }, 413], [{ 'content-length': '-1' }, 400],
    [{ 'sec-fetch-site': 'same-site' }, 403], [{ origin: 'https://other.example', host: 'example.org' }, 403]
  ]) assert.equal((await post(contact, null, headers))[0], status);
  assert.equal((await post({ ...project, padding: '中'.repeat(6000) }))[0], 413);
});

test('throttled requests do not send', async () => {
  let calls = 0;
  assert.deepEqual(await post(contact, () => calls++, {}, () => false), [429, 'limited']);
  assert.equal(calls, 0);
});

test('local HTTP handler checks SMTP acceptance for both forms without sending mail', async t => {
  let mail;
  const site = createSiteServer((req, res) => handleInquiry(req, res, () => mail));
  await new Promise(resolve => site.listen(0, '127.0.0.1', resolve));
  t.after(() => site.close());
  const base = 'http://127.0.0.1:' + site.address().port;
  const endpoint = base + '/api/inquiry';
  const send = body => fetch(endpoint, {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8', Origin: base },
    body, duplex: 'half'
  });
  for (const data of [contact, project]) {
    const body = JSON.stringify(data);
    mail = undefined;
    assert.equal((await (await fetch(endpoint)).json()).state, 'unavailable');
    assert.equal((await send(body)).status, 503);
    mail = { sendMail: async message => ({ accepted: [message.to] }) };
    assert.equal((await (await fetch(endpoint)).json()).state, 'configured');
    const response = await send(body);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { state: 'accepted' });
    mail = { sendMail: async message => ({ rejected: [message.to], accepted: [] }) };
    assert.equal((await send(body)).status, 502);
    mail = { sendMail: async () => { throw new Error('simulated timeout'); } };
    const failure = await send(body);
    assert.equal(failure.status, 502);
    assert.deepEqual(await failure.json(), { state: 'unconfirmed' });
  }
  assert.equal((await send('{')).status, 400);
  async function* oversized() {
    yield ' '.repeat(12000);
    yield ' '.repeat(5000);
  }
  assert.equal((await send(oversized())).status, 413);
  assert.equal((await fetch(endpoint, { method: 'DELETE' })).status, 405);
  for (const [from, to] of [['/benchmark', '/'], ['/benchmark.html', '/'],
    ['/gyms.html?x=1', '/gyms?x=1'], ['/memo/', '/memo']]) {
    const res = await fetch(base + from, { redirect: 'manual' });
    assert.equal(res.status, 308);
    assert.equal(res.headers.get('location'), to);
  }
});

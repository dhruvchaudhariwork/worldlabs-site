import { validEmail, invalidField } from '../inquiry-fields.js';
import nodemailer from 'nodemailer';

const recipient = 'dhruv@tryworldlabs.com';
const maxBytes = 16 * 1024;

function format(data) {
  if (invalidField(data)) return;
  const project = data.kind === 'project';
  const lines = ['Name: ' + data.name, 'Email: ' + data.email];
  if (project) {
    lines.push('Game: ' + data.game, 'Engine: ' + data.engine, 'Link: ' + data.link, 'Agreement: ' + data.deal);
  }
  return {
    to: recipient,
    replyTo: data.email,
    subject: project ? 'Playfield game proposal' : 'Playfield contact',
    text: [...lines, '', data.message].join('\n')
  };
}

function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !['465', '587'].includes(SMTP_PORT) || !SMTP_USER || !SMTP_PASS ||
      !validEmail(SMTP_FROM)) return;
  return nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT), secure: SMTP_PORT === '465', requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    disableFileAccess: true, disableUrlAccess: true
  }, { from: SMTP_FROM });
}

// Bound outgoing work on a warm instance. Global limits belong at the edge.
const attempts = [];
function admit() {
  const now = Date.now();
  while (attempts.length && attempts[0] <= now - 60000) attempts.shift();
  if (attempts.length >= 10) return false;
  attempts.push(now);
  return true;
}

export default function inquiry(req, res) {
  return handleInquiry(req, res, transport, admit);
}

export async function handleInquiry(req, res, getTransport, allow = () => true) {
  const respond = (status, state) => {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ state }));
  };
  if (req.method === 'GET') return respond(200, getTransport() ? 'configured' : 'unavailable');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return respond(405, 'method');
  }
  const headers = req.headers;
  if (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin') return respond(403, 'forbidden');
  if (headers.origin && ![`https://${headers.host}`, `http://${headers.host}`].includes(headers.origin)) {
    return respond(403, 'forbidden');
  }
  if (headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      (headers['content-encoding'] && headers['content-encoding'] !== 'identity')) return respond(415, 'invalid');
  const length = headers['content-length'];
  if (length !== undefined && !/^\d+$/.test(length)) return respond(400, 'invalid');
  if (Number(length) > maxBytes) return respond(413, 'invalid');
  let message;
  try {
    // Vercel parses JSON. The local Node server exposes the request stream.
    let data = req.body;
    if (data === undefined) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > maxBytes) return respond(413, 'invalid');
        chunks.push(chunk);
      }
      data = JSON.parse(Buffer.concat(chunks).toString());
    }
    if (Buffer.byteLength(JSON.stringify(data)) > maxBytes) return respond(413, 'invalid');
    message = format(data);
  } catch {
    return respond(400, 'invalid');
  }
  if (!message) return respond(400, 'invalid');
  const mail = getTransport();
  if (!mail) return respond(503, 'unavailable');
  if (!allow()) {
    res.setHeader('Retry-After', '60');
    return respond(429, 'limited');
  }
  try {
    const result = await mail.sendMail(message);
    if (Array.isArray(result.accepted) && result.accepted.includes(recipient) && !result.rejected?.length) return respond(200, 'accepted');
  } catch {
    // Never expose SMTP diagnostics or submission contents.
  }
  return respond(502, 'unconfirmed');
}

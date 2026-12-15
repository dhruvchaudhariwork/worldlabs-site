// Keep the draft, browser submission and server on the same field rules.
export function validEmail(value) {
  if (typeof value !== 'string' || value.length > 254 || /[^\x21-\x7e]/.test(value)) return false;
  const [local, domain, ...rest] = value.split('@');
  return !rest.length && local.length <= 64 && /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i.test(local) &&
    !local.startsWith('.') && !local.endsWith('.') && !local.includes('..') &&
    !!domain && domain.includes('.') && domain.split('.').every(label =>
      /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

const single = (value, limit) => typeof value === 'string' && value.trim() &&
  value.length <= limit && !/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(value);

function validLink(value) {
  if (!single(value, 400) || !/^https?:\/\/[^/]/i.test(value) || /[\s\\]/.test(value)) return false;
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url && !url.username && !url.password && url.hostname.includes('.');
}

export function invalidField(data) {
  if (!data || !['contact', 'project'].includes(data.kind)) return 'kind';
  if (!single(data.name, 100)) return 'name';
  if (!validEmail(data.email)) return 'email';
  if (data.kind === 'project') {
    if (!single(data.game, 100)) return 'game';
    if (!single(data.engine, 80)) return 'engine';
    if (!validLink(data.link)) return 'link';
    if (!['Sale', 'License', 'Open to either'].includes(data.deal)) return 'deal';
  }
  if (typeof data.message !== 'string' || !data.message.trim() || data.message.length > 2000 ||
      /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(data.message)) return 'message';
}

// Anonymous visit counting for the admin's Analytics page.
// Only a random browser id is sent: no name, email or IP address is stored.
import { sendBeaconJson } from './apiClient';

const KEY = 'aamadmii_visitor';
let waiting = []; // events from before we know whether this is an admin
let enabled = null;
let last = '';

function visitorId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    // randomUUID only exists on https and localhost
    id = crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
      (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    localStorage.setItem(KEY, id);
  }
  return id;
}

function source() {
  try {
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    return host && host !== location.hostname ? host : 'Direct';
  } catch {
    return 'Direct';
  }
}
const landedFrom = source();

const device = () => (innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop');

function send(event) {
  try {
    sendBeaconJson('/track', { visitor: visitorId(), device: device(), source: landedFrom, ...event });
  } catch { /* counting visits must never break the shop */ }
}

export function track(type, product) {
  const event = { type, path: location.pathname.slice(0, 200) };
  // Built-in sample products have number ids that the database does not know
  if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(product)) event.product = product;
  const key = JSON.stringify(event);
  if (key === last && type !== 'cart') return;
  last = key;
  if (enabled === null) waiting.push(event);
  else if (enabled) send(event);
}

export function setTracking(on) {
  enabled = on;
  if (on) waiting.forEach(send);
  waiting = [];
}

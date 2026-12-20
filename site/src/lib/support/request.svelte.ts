/**
 * SENDING A SUPPORT REQUEST — to the site's Worker (worker/index.ts,
 * /api/support), which checks it again and keeps it in the Studio
 * (Support requests). `status`: sending now (the button quiet, not
 * clickable; "Sending…" in the note's place, for a second at least, Marco
 * 8 Dec), or the last sending failed (a short message in the note's place,
 * on the footer's line; the form stays, nothing typed is lost).
 */
import {renew, token} from './turnstile.ts';

export const SENDING = 'Sending…';
export const FAILED = 'The information could not be sent. Please try again.';
const SHOWN = 1000; // "Sending…", at least (ms)

export const status = $state({sending: false, failed: false});

export type Request = {
  kind: 'donation' | 'sponsorship';
  amount?: number; // a donation
  tier?: {label: string; amount: number}; // a sponsorship, as shown
  organisation: string;
  vat: string;
  web: string; // a sponsorship's website (not `website`: that is the bots' field)
  name: string;
  surname: string;
  email: string;
  address: string;
  postcode: string;
  city: string;
  country: string;
  region: string;
  message: string;
  website: string; // the hidden field: filled in only by bots
};

/** Sends it; true once it is kept */
export async function deliver(request: Request): Promise<boolean> {
  status.sending = true;
  status.failed = false;
  const started = performance.now();
  let ok = false;
  try {
    const turnstile = await token();
    const r = await fetch('/api/support', {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({...request, turnstile})
    });
    ok = r.ok && ((await r.json()) as {ok?: boolean}).ok === true;
  } catch {
    ok = false;
  }
  renew();
  const left = SHOWN - (performance.now() - started);
  if (left > 0) await new Promise((done) => setTimeout(done, left));
  // Kept: "Sending…" stays while the form and its line leave (the page
  // clears it: `reset`); else the message
  if (!ok) {
    status.sending = false;
    status.failed = true;
  }
  return ok;
}

/** As before any sending: the page, on arriving and on changing form */
export function reset() {
  status.sending = false;
  status.failed = false;
}

/**
 * SENDING A SUPPORT REQUEST — to the site's Worker (worker/index.ts,
 * /api/support), which checks it again and keeps it in the Studio
 * (Support requests). `status`: sending now (the button quiet, not
 * clickable), or the last sending failed (a short message in the note's
 * place, on the footer's line; the form stays, nothing typed is lost).
 */
import {renew, token} from './turnstile.ts';

export const FAILED = 'It could not be sent. Please try again.';

export const status = $state({sending: false, failed: false});

export type Request = {
  kind: 'donation' | 'sponsorship';
  amount?: number; // a donation
  tier?: {label: string; amount: number}; // a sponsorship, as shown
  organisation: string;
  vat: string;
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
  status.sending = false;
  status.failed = !ok;
  return ok;
}

/**
 * THE WORKER. The site (site/build) is served by Cloudflare as static
 * files before any code runs; only /api/* comes here first
 * (wrangler.jsonc: run_worker_first), and an address with no file, handed
 * back to the files (the site's 404 page).
 *
 * POST /api/support — what the Support page's form sends
 * (site/src/lib/support/): checked again here with the form's own rules
 * (the browser is never trusted), then Turnstile (Cloudflare's bot check,
 * invisible on the page), then kept in Sanity as a Support request
 * (studio/schemaTypes/documents/supportRequest.ts), private: its ID has a
 * dot. Nothing else is kept (no IP address). A hidden field left empty by
 * people (`website`): filled in, it is a bot, told it went through.
 *
 * POST /api/newsletter — the address typed in the newsletter's field
 * (site/src/lib/newsletter/): the same checks (the address's rule,
 * Turnstile, the bots' field), then kept in Sanity as a Newsletter
 * subscriber (studio/schemaTypes/documents/subscriber.ts), private in the
 * same way. Its ID is made from the address: sent twice, it is kept once,
 * and the answer is the same — the page never says whether an address was
 * already there. No newsletter service yet (Johanna, 10 Dec): the list is
 * only kept.
 *
 * Secrets (Worker → Settings → Variables and Secrets; never in the repo):
 * SANITY_TOKEN (the "Support form" token, Editor) and TURNSTILE_SECRET.
 * Locally (wrangler dev): the same names in .dev.vars (gitignored).
 */
import {COUNTRIES} from '../site/src/lib/support/countries.ts';
import {REGIONS} from '../site/src/lib/support/regions.ts';

type Env = {
  ASSETS: {fetch: (request: Request) => Promise<Response>};
  SANITY_TOKEN?: string;
  TURNSTILE_SECRET?: string;
};

const SANITY = 'https://485esptu.api.sanity.io/v2025-01-01/data';
const DATASET = 'production';
const TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const {pathname} = new URL(request.url);
    if (pathname === '/api/support') return support(request, env);
    if (pathname === '/api/newsletter') return newsletter(request, env);
    return env.ASSETS.fetch(request);
  }
};

const answer = (status: number, body: object, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex', // (_headers doesn't reach what the code answers)
      ...headers
    }
  });

async function support(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return answer(405, {ok: false, error: 'method'}, {allow: 'POST'});
  // Sent by the site's own pages only
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, {ok: false, error: 'origin'});
  if (!env.SANITY_TOKEN || !env.TURNSTILE_SECRET) return answer(503, {ok: false, error: 'setup'});

  const body = await request.text();
  if (body.length > 20000) return answer(413, {ok: false, error: 'size'});
  let sent: Record<string, unknown>;
  try {
    sent = JSON.parse(body);
  } catch {
    return answer(400, {ok: false, error: 'form'});
  }
  if (!sent || typeof sent !== 'object' || Array.isArray(sent)) return answer(400, {ok: false, error: 'form'});
  if (sent.website) return answer(200, {ok: true}); // (the bots' field)

  const page = await supportPage();
  if (!page) return answer(502, {ok: false, error: 'cms'});
  const fields = check(sent, page);
  if (!fields) return answer(400, {ok: false, error: 'form'});
  if (!(await human(sent.turnstile, request.headers.get('cf-connecting-ip'), env.TURNSTILE_SECRET)))
    return answer(403, {ok: false, error: 'turnstile'});
  return (await keep(fields, env.SANITY_TOKEN))
    ? answer(200, {ok: true})
    : answer(502, {ok: false, error: 'cms'});
}

// The newsletter's field: one address (the checks before it as support()'s)
async function newsletter(request: Request, env: Env): Promise<Response> {
  if (request.method !== 'POST') return answer(405, {ok: false, error: 'method'}, {allow: 'POST'});
  if (request.headers.get('origin') !== new URL(request.url).origin) return answer(403, {ok: false, error: 'origin'});
  if (!env.SANITY_TOKEN || !env.TURNSTILE_SECRET) return answer(503, {ok: false, error: 'setup'});

  const body = await request.text();
  if (body.length > 4000) return answer(413, {ok: false, error: 'size'});
  let sent: Record<string, unknown>;
  try {
    sent = JSON.parse(body);
  } catch {
    return answer(400, {ok: false, error: 'form'});
  }
  if (!sent || typeof sent !== 'object' || Array.isArray(sent)) return answer(400, {ok: false, error: 'form'});
  if (sent.website) return answer(200, {ok: true}); // (the bots' field)

  const email = typeof sent.email === 'string' && sent.email.length <= TEXTS.email ? sent.email.trim().toLowerCase() : '';
  if (!EMAIL.test(email)) return answer(400, {ok: false, error: 'form'});
  if (!(await human(sent.turnstile, request.headers.get('cf-connecting-ip'), env.TURNSTILE_SECRET)))
    return answer(403, {ok: false, error: 'turnstile'});
  return (await subscribe(email, env.SANITY_TOKEN))
    ? answer(200, {ok: true})
    : answer(502, {ok: false, error: 'cms'});
}

// THE FORM'S RULES (SupportForm.svelte), again
type Tier = {label: string; amount: number};
type Page = {currency: string; tiers: Tier[]};

const TEXTS = {
  organisation: 300,
  vat: 60,
  web: 300,
  name: 200,
  surname: 200,
  email: 254,
  address: 500,
  postcode: 40,
  city: 200,
  country: 100,
  region: 100,
  message: 2000
} as const;
type Text = keyof typeof TEXTS;
const NEEDED: Text[] = ['name', 'surname', 'email', 'address', 'postcode', 'city', 'country'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WEB = /^(https?:\/\/)?[^\s\/@]+\.[^\s\/@]{2,}(\/\S*)?$/i;
const MESSAGE_WORDS = 100;
const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
const MOST = 1_000_000; // a donation, at most (no such limit on the page)
const countries = new Set(COUNTRIES.map(([, name]) => name));

function check(sent: Record<string, unknown>, page: Page): Record<string, string | number> | null {
  const kind = sent.kind;
  if (kind !== 'donation' && kind !== 'sponsorship') return null;
  const t = {} as Record<Text, string>;
  for (const [name, most] of Object.entries(TEXTS) as [Text, number][]) {
    const value = sent[name] ?? '';
    if (typeof value !== 'string' || value.length > most) return null;
    t[name] = value.trim();
  }
  t.email = t.email.toLowerCase();
  if (kind === 'donation') t.organisation = t.vat = t.web = '';
  if ([...NEEDED, ...(kind === 'sponsorship' ? (['organisation'] as const) : [])].some((name) => !t[name])) return null;
  if (!EMAIL.test(t.email) || !countries.has(t.country)) return null;
  if (t.web && !WEB.test(t.web)) return null;
  const region = REGIONS[t.country];
  if (region ? !region.list.includes(t.region) : t.region) return null;
  if (words(t.message) > MESSAGE_WORDS) return null;

  let amount: number;
  let tier = '';
  if (kind === 'donation') {
    amount = sent.amount as number;
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MOST) return null;
  } else {
    // A tier as the page showed it, and still in the Studio
    const asked = sent.tier as Partial<Tier> | null;
    const found = page.tiers.find((x) => x.label === asked?.label && x.amount === asked?.amount);
    if (!found) return null;
    ({amount, label: tier} = found);
  }
  const kept: Record<string, string | number> = {kind, amount, currency: page.currency};
  for (const [name, value] of Object.entries({...t, tier})) if (value) kept[name] = value;
  return kept;
}

// The Support page's currency and tiers, as published (read as anyone can)
async function supportPage(): Promise<Page | null> {
  const query = '*[_id == "support"][0]{currency, "tiers": sponsorship.tiers[]{label, amount}}';
  try {
    const r = await fetch(`${SANITY}/query/${DATASET}?perspective=published&query=${encodeURIComponent(query)}`);
    if (!r.ok) return null;
    const {result} = (await r.json()) as {result?: {currency?: string; tiers?: Tier[]} | null};
    return {currency: result?.currency || 'CHF', tiers: result?.tiers ?? []};
  } catch {
    return null;
  }
}

// Turnstile: the token the widget gave the page, checked with the secret
async function human(token: unknown, ip: string | null, secret: string): Promise<boolean> {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch(TURNSTILE, {method: 'POST', body: form});
    return r.ok && ((await r.json()) as {success?: boolean}).success === true;
  } catch {
    return false;
  }
}

// Kept as a Support request: status New, the time it came
async function keep(fields: Record<string, string | number>, token: string): Promise<boolean> {
  const doc = {
    _id: `supportRequest.${crypto.randomUUID()}`,
    _type: 'supportRequest',
    status: 'new',
    received: new Date().toISOString(),
    ...fields
  };
  try {
    const r = await fetch(`${SANITY}/mutate/${DATASET}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', authorization: `Bearer ${token}`},
      body: JSON.stringify({mutations: [{create: doc}]})
    });
    return r.ok;
  } catch {
    return false;
  }
}

// Kept as a Newsletter subscriber, once: the ID is the address's SHA-256
// (an address already there is left as it is, with its first date)
async function subscribe(email: string, token: string): Promise<boolean> {
  try {
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
    const id = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const doc = {_id: `subscriber.${id}`, _type: 'subscriber', email, received: new Date().toISOString()};
    const r = await fetch(`${SANITY}/mutate/${DATASET}`, {
      method: 'POST',
      headers: {'content-type': 'application/json', authorization: `Bearer ${token}`},
      body: JSON.stringify({mutations: [{createIfNotExists: doc}]})
    });
    return r.ok;
  } catch {
    return false;
  }
}

/**
 * TURNSTILE — Cloudflare's check that a person, not a program, sends a
 * form (the Support page's, the newsletter's field); invisible (the widget's mode, set in Cloudflare: nothing
 * is shown). Its script is loaded only once the form is first used
 * (`start`, on the first focus in it), not for every visit to the page.
 * The widget lives in a box the page gives it (`place`); it hands over a
 * token, renewed by itself before it expires (5 minutes). A token is good
 * once: after each sending, `renew`. The Worker checks it with the secret
 * (worker/index.ts).
 *
 * The site key is public. Cloudflare's widget "DELUS Support form"
 * (account DELUS Journal): hostnames the workers.dev address,
 * delusjournal.com, localhost.
 */
const SITEKEY = '0x4AAAAAAGk__NzAF1624VOh';
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

type Api = {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

let loading: Promise<Api> | null = null;
const load = () =>
  (loading ??= new Promise<Api>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => {
      const api = (window as unknown as {turnstile?: Api}).turnstile;
      if (api) resolve(api);
      else reject(new Error('turnstile'));
    };
    script.onerror = () => {
      loading = null; // (tried again at the next sending)
      script.remove();
      reject(new Error('turnstile'));
    };
    document.head.append(script);
  }));

let box: HTMLElement | null = null;
let api: Api | null = null;
let widget: string | null = null;
let current = ''; // the latest token, unused
let waiting: ((token: string) => void)[] = [];

/**
 * The box the widget lives in, as an action: each page with a form gives
 * its own (Support, About). Going from one such page to the other, the
 * page left is taken away only once it has faded out — after the new
 * one has placed its box: so a box arriving takes over (the widget of
 * the box before it is removed), and a box leaving clears only what is
 * still its own.
 */
export function place(node: HTMLElement) {
  if (widget) api?.remove(widget);
  widget = null;
  current = '';
  box = node;
  return {
    destroy() {
      if (box !== node) return;
      if (widget) api?.remove(widget);
      box = widget = null;
      current = '';
    }
  };
}

/** The check starts (once): the script, then the widget */
export async function start() {
  if (widget || !box) return;
  api = await load();
  if (widget || !box) return;
  widget = api.render(box, {
    sitekey: SITEKEY,
    'refresh-expired': 'auto',
    callback: (token: string) => {
      current = token;
      for (const give of waiting.splice(0)) give(token);
    },
    'expired-callback': () => (current = ''),
    'error-callback': () => void (current = '') // (Turnstile tries again by itself)
  });
}

/** A token, as soon as there is one — empty if none comes in `ms` */
export async function token(ms = 15000): Promise<string> {
  try {
    await start();
  } catch {
    return '';
  }
  if (current) return current;
  return new Promise((resolve) => {
    const give = (t: string) => (clearTimeout(timer), resolve(t));
    const timer = setTimeout(() => {
      waiting = waiting.filter((g) => g !== give);
      resolve('');
    }, ms);
    waiting.push(give);
  });
}

/** Once a token has been used: the next one */
export function renew() {
  current = '';
  if (widget) api?.reset(widget);
}

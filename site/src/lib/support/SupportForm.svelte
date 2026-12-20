<!--
  THE SUPPORT FORM — what is given first, then (two lines further down)
  who gives it:
  - a donation: its amount, chosen in a line among those offered (the
    CMS: 5, 10, 25, 50), each with its currency (CHF, in small capitals,
    as the tiers'), or typed in the last place, "Other";
  - a sponsorship: its tier — its amount, what it is for below — the
    tiers in a line where they fit;
  - then (a sponsorship) the organisation's name and, on
    the same line where it fits, its VAT number if it has one (an EU office
    needs it on the invoice); name, email, invoice address — the country
    from a list, and a state or province where the country needs one (the
    United States, Canada, Australia: regions.ts);
  - (a sponsorship) its website, if it has one (20 Dec, Marco);
  - last, a message for the editors, if any: it grows as it is typed; a
    hundred words at most (counted for its last 20 words, Field.svelte).
  Six tracks: names two a line, email and address a line each, postcode,
  city and country three a line where they fit (Field.svelte).

  Its feel (Marco: "top-notch, very smooth"):
  - each field as Field.svelte: what is wrong is said on leaving the
    field or on sending, never while typing, and goes once solved;
  - the amounts and the tiers: in a line, no line under them; a ring
    before each, filled once chosen; the one chosen in full ink. "Other" is a field in the line itself: typing
    in it chooses it, and choosing it puts the caret in;
  - Enter goes to the next field (the iPhone's keyboard shows "next");
    on the last one, or once everything is filled in, it sends;
  - sending with something missing: the caret goes to the first field
    to fix, brought gently into view;
  - the browser can fill name, email and address in one go (autocomplete).

  THE BUTTON and, beside it, the note on what follows (the invoice): on
  the footer's line, outside the form — the page places them
  (routes/support/+page.svelte; the button sends this form by its id).
  On Phone, where there is no footer's line, they come here, after the
  fields. The button is quiet until everything is filled in (`complete`),
  then in ink.

  SENDING (request.svelte.ts): to the site's Worker, which checks it again
  and keeps it in the Studio (Support requests); Cloudflare's Turnstile,
  invisible, says a person sent it (its script loaded at the first focus
  in the form: turnstile.ts). While sending, the button is quiet; once
  kept, `onsent` (the page shows the thanks); if it fails, a short
  message in the note's place (Note.svelte) and the form as it was. A
  field no one sees (`website`, out of sight and out of the tab order):
  only bots fill it in.
-->
<script lang="ts">
  import Field from './Field.svelte';
  import {COUNTRIES} from './countries.ts';
  import {REGIONS} from './regions.ts';
  import Inlines from '#lib/article/Inlines.svelte';
  import type {Inline} from '#lib/data/fixtures.ts';
  import Send from './Send.svelte';
  import Note from './Note.svelte';
  import {draft, FORM_ID, type Kind} from './draft.svelte.ts';
  import {deliver, status} from './request.svelte.ts';
  import {start} from './turnstile.ts';
  import {still} from '#lib/motion/still.ts';

  type Props = {
    kind: Kind;
    amounts: number[];
    tiers: {label: string; amount: number}[];
    currency: string;
    note: string | Inline[];
    complete?: boolean;
    onsent: () => void;
  };
  let {kind, amounts, tiers, currency, note, complete = $bindable(false), onsent}: Props = $props();

  let form: HTMLFormElement;
  let other = $state<HTMLInputElement>(); // the amount typed
  let typing = $state(false); // the caret in it
  let submits = $state(0);
  let website = $state(''); // (the bots' field)

  type Group = 'amount' | 'tier';
  type Name =
    | Group
    | 'office'
    | 'vat'
    | 'name'
    | 'surname'
    | 'email'
    | 'address'
    | 'postcode'
    | 'city'
    | 'country'
    | 'region'
    | 'web'
    | 'message';
  // In the order of the page (Enter goes through them in this order)
  // A state or province, where the country needs one (regions.ts)
  const region = $derived(REGIONS[draft.country]);
  const who = $derived<Name[]>([
    'name',
    'surname',
    'email',
    'address',
    'postcode',
    'city',
    'country',
    ...(region ? (['region'] as const) : [])
  ]);
  const names = $derived<Name[]>(
    kind === 'donation' ? ['amount', ...who, 'message'] : ['tier', 'office', 'vat', ...who, 'web', 'message']
  );
  // Another country: the region chosen for the last one goes
  $effect(() => {
    if (draft.region && !region?.list.includes(draft.region)) draft.region = '';
  });

  const countries = COUNTRIES.map(([, name]) => name);

  // The message: a hundred words at most (Marco, 7 Dec)
  const MESSAGE_WORDS = 100;
  const words = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // A website: a name with a dot, http(s):// or not (example.org, www.example.org/en)
  const WEB = /^(https?:\/\/)?[^\s\/@]+\.[^\s\/@]{2,}(\/\S*)?$/i;
  function problem(name: Name): string {
    if (name === 'amount') {
      if (draft.choice === null) return 'Please choose an amount';
      return draft.choice === 'other' && !(Number(draft.other) > 0) ? 'Please enter an amount' : '';
    }
    if (name === 'tier') return draft.tier === null ? 'Please choose one' : '';
    if (name === 'vat') return ''; // (not every office has one)
    if (name === 'web') return !draft.web.trim() || WEB.test(draft.web.trim()) ? '' : 'Please check this address';
    if (name === 'message') return words(draft.message) > MESSAGE_WORDS ? `Please keep it to ${MESSAGE_WORDS} words` : '';
    if (name === 'region' && !region) return '';
    const v = draft[name].trim();
    if (!v)
      return name === 'country' ? 'Please choose a country' : name === 'region' ? 'Please choose one' : 'Please fill this in';
    if (name === 'email') return EMAIL.test(v) ? '' : 'Please check this address';
    return '';
  }
  $effect(() => {
    complete = names.every((n) => !problem(n));
  });

  // The amounts and the tiers: what is wrong is said on sending, and goes
  // once solved — or changed (choosing "Other" before typing in it)
  const said = $state<Record<Group, string>>({amount: '', tier: ''});
  const open = $state<Record<Group, boolean>>({amount: false, tier: false});
  $effect(() => {
    if (open.amount && problem('amount') !== said.amount) open.amount = false;
  });
  $effect(() => {
    if (open.tier && problem('tier') !== said.tier) open.tier = false;
  });

  // Bring a field gently into view (at once with reduced motion)
  const show = (el: HTMLElement) => {
    el.focus({preventScroll: true});
    el.scrollIntoView({block: 'center', behavior: still() ? 'auto' : 'smooth'});
  };
  // A field's input (or list): a field by its name; a group by the
  // choice made (the amount typed, for "Other"), else its first
  function inputOf(name: Name): HTMLElement | null {
    if (name === 'amount' && draft.choice === 'other') return other ?? null;
    if (name === 'amount' || name === 'tier') {
      const all = [...form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)];
      return all.find((el) => el.checked) ?? all[0] ?? null;
    }
    return form.querySelector<HTMLElement>(`[name="${name}"]`);
  }

  async function send(event: SubmitEvent) {
    event.preventDefault();
    if (status.sending) return;
    draft.email = draft.email.trim().toLowerCase(); // (as on leaving its field)
    submits++;
    for (const group of ['amount', 'tier'] as const) {
      said[group] = names.includes(group) ? problem(group) : '';
      open[group] = !!said[group];
    }
    const first = names.find((n) => problem(n));
    if (first) {
      const el = inputOf(first);
      if (el) show(el);
      return;
    }
    const sponsor = kind === 'sponsorship';
    const tier = sponsor && draft.tier !== null ? tiers[draft.tier] : undefined;
    const sent = await deliver({
      kind,
      amount: sponsor ? undefined : draft.choice === 'other' ? Number(draft.other) : (draft.choice ?? undefined),
      tier: tier && {label: tier.label, amount: tier.amount},
      organisation: sponsor ? draft.office : '',
      vat: sponsor ? draft.vat : '',
      web: sponsor ? draft.web : '',
      name: draft.name,
      surname: draft.surname,
      email: draft.email,
      address: draft.address,
      postcode: draft.postcode,
      city: draft.city,
      country: draft.country,
      region: region ? draft.region : '',
      message: draft.message,
      website
    });
    if (sent) onsent();
  }

  // Enter: sends once all is filled in; else to the next field — or
  // sends, on the last one
  function enter(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.isComposing) return;
    const at = event.target;
    if (!(at instanceof HTMLInputElement || at instanceof HTMLSelectElement)) return; // (in the message, a new line)
    event.preventDefault();
    if (complete) return void form.requestSubmit();
    const here = names.indexOf((at === other ? 'amount' : at.name) as Name);
    const next = names
      .slice(here + 1)
      .map(inputOf)
      .find((el) => el);
    if (next) show(next);
    else form.requestSubmit();
  }

  // The amount typed: whole francs, digits only
  const typed = () => {
    const kept = draft.other.replace(/\D/g, '');
    if (kept !== draft.other) draft.other = kept;
  };
</script>

<!-- (Enter is caught here for all the fields: the keys come from them) -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<form id={FORM_ID} bind:this={form} novalidate onsubmit={send} onkeydown={enter} onfocusin={() => start().catch(() => {})}>
  <!-- (for bots only: out of sight, out of the tab order) -->
  <input class="trap" name="extra" tabindex="-1" autocomplete="off" aria-hidden="true" bind:value={website} />
  <div class="fields">
    {#if kind === 'donation'}
      <fieldset class="group first" class:wrong={open.amount} aria-describedby={open.amount ? 'amount-said' : undefined}>
        <legend class="label name">Amount</legend>
        <div class="choices in-line">
          {#each amounts as n (n)}
            <label class="choice" class:chosen={draft.choice === n}>
              <input type="radio" name="amount" value={n} bind:group={draft.choice} />
              <span class="dot" aria-hidden="true"></span>
              <span><Inlines parts="{n} {currency}" /></span>
            </label>
          {/each}
          <!-- "Other": its ring a label of its own, the field beside it —
               not inside the label: Safari gives a click in the field to
               the label's ring, which takes the focus from the field.
               Chosen, the caret goes into the field — a moment later:
               Safari focuses the ring itself after its change -->
          <span class="choice" class:chosen={draft.choice === 'other'}>
            <label class="ring">
              <input
                type="radio"
                name="amount"
                value="other"
                aria-label="Another amount"
                bind:group={draft.choice}
                onchange={() => setTimeout(() => other?.focus())}
              />
              <span class="dot" aria-hidden="true"></span>
            </label>
            <!-- As wide as what is typed, or as the word Other while it is
                 empty (the ghost, unseen, gives the width): chosen, the word
                 goes and its place stays — nothing moves. The currency, its
                 place kept from the start, fades in once the field is left
                 with an amount in it, a word space after it (one run of
                 text, as in the amounts offered) -->
            <span>
              <span class="sized">
                <span class="ghost" aria-hidden="true">{draft.other || 'Other'}</span>
                <input
                  name="other"
                  bind:this={other}
                  bind:value={draft.other}
                  oninput={typed}
                  onfocus={() => ((draft.choice = 'other'), (typing = true))}
                  onblur={() => (typing = false)}
                  placeholder={draft.choice === 'other' ? '' : 'Other'}
                  aria-label="Another amount, in {currency}"
                  size="1"
                  inputmode="numeric"
                  autocomplete="off"
                  enterkeyhint="next"
                />
              </span>
              {' '}<span class="unit" class:shown={draft.choice === 'other' && !!draft.other && !typing}
                ><Inlines parts={currency} /></span
              >
            </span>
          </span>
        </div>
        <div class="said" class:open={open.amount}>
          <p id="amount-said"><span>{said.amount}</span></p>
        </div>
      </fieldset>
    {:else}
      <fieldset class="group first" class:wrong={open.tier} aria-describedby={open.tier ? 'tier-said' : undefined}>
        <legend class="label name">Tier</legend>
        <div class="choices in-line">
          {#each tiers as tier, i (i)}
            <label class="choice tier" class:chosen={draft.tier === i}>
              <input type="radio" name="tier" value={i} bind:group={draft.tier} />
              <span class="dot" aria-hidden="true"></span>
              <!-- (as any Louize text: acronyms, CHF, in small capitals) -->
              <span class="what">
                <span><Inlines parts="{tier.amount} {currency}" /></span>
                <span class="label"><Inlines parts={tier.label} sc={false} /></span>
              </span>
            </label>
          {/each}
        </div>
        <div class="said" class:open={open.tier}>
          <p id="tier-said"><span>{said.tier}</span></p>
        </div>
      </fieldset>
      <Field
        label="Organisation"
        name="office"
        bind:value={draft.office}
        message={problem('office')}
        {submits}
        size="twoThirds"
        autocomplete="organization"
        enterkeyhint="next"
      />
      <Field
        label="VAT number (optional)"
        name="vat"
        bind:value={draft.vat}
        {submits}
        size="third"
        autocapitalize="characters"
        spellcheck="false"
        enterkeyhint="next"
      />
    {/if}

    <Field
      label="Name"
      name="name"
      bind:value={draft.name}
      message={problem('name')}
      {submits}
      start
      pair
      autocomplete="given-name"
      autocapitalize="words"
      spellcheck="false"
      enterkeyhint="next"
    />
    <Field
      label="Surname"
      name="surname"
      bind:value={draft.surname}
      message={problem('surname')}
      {submits}
      pair
      autocomplete="family-name"
      autocapitalize="words"
      spellcheck="false"
      enterkeyhint="next"
    />
    <Field
      label="Email"
      name="email"
      type="email"
      bind:value={draft.email}
      message={problem('email')}
      {submits}
      size="whole"
      lowercase
      inputmode="email"
      autocomplete="email"
      autocapitalize="off"
      spellcheck="false"
      enterkeyhint="next"
    />
    <Field
      label="Invoice address"
      name="address"
      bind:value={draft.address}
      message={problem('address')}
      {submits}
      size="whole"
      autocomplete="street-address"
      enterkeyhint="next"
    />
    <Field
      label="Postcode"
      name="postcode"
      bind:value={draft.postcode}
      message={problem('postcode')}
      {submits}
      size="third"
      start
      pair
      autocomplete="postal-code"
      enterkeyhint="next"
    />
    <Field
      label="City"
      name="city"
      bind:value={draft.city}
      message={problem('city')}
      {submits}
      size="third"
      pair
      autocomplete="address-level2"
      autocapitalize="words"
      enterkeyhint="next"
    />
    <Field
      label="Country"
      name="country"
      bind:value={draft.country}
      message={problem('country')}
      {submits}
      size="third"
      options={countries}
      autocomplete="country-name"
      enterkeyhint="next"
    />
    <!-- The United States, Canada, Australia: a state or province, under
         the country's line (it fades in; nothing above it moves) -->
    {#if region}
      <Field
        label={region.label}
        name="region"
        bind:value={draft.region}
        message={problem('region')}
        {submits}
        start
        appear
        options={region.list}
        autocomplete="address-level1"
        enterkeyhint="next"
      />
    {/if}
    <!-- A sponsorship: its website, if it has one -->
    {#if kind === 'sponsorship'}
      <Field
        label="Website (optional)"
        name="web"
        bind:value={draft.web}
        message={problem('web')}
        {submits}
        size="whole"
        inputmode="url"
        autocomplete="url"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="next"
      />
    {/if}
    <!-- A few words for the editors, if any: the last field -->
    <Field
      label="Message (optional)"
      name="message"
      bind:value={draft.message}
      message={problem('message')}
      words={MESSAGE_WORDS}
      {submits}
      size="whole"
      start
      multiline
      maxlength={2000}
    />
  </div>

  <!-- Phone only: on the other screens, on the footer's line (the page) -->
  <div class="send">
    <Send ready={complete} busy={status.sending} />
    <p class="note"><Note {note} /></p>
  </div>
</form>

<style>
  /* The bots' field: out of sight */
  .trap {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  /* Six tracks, a column apart (Marco, 7 Dec): a half is three tracks, a
     third two — two halves or three thirds have the same space between
     them. 5 units between rows (--row): what is wrong with a field is
     said in that space (Field.svelte), a unit under its line and 2 units
     over the next field's name, so it reads as its own. The fields take
     their width from the form's own (a container): see Field.svelte */
  .fields {
    --row: calc(5 * var(--u));
    container-type: inline-size;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    column-gap: var(--col);
    row-gap: var(--row);
  }

  /* THE AMOUNTS AND THE TIERS — choices in the field's type, in a line
     (as many lines as needed), no line under them (Marco, 7 Dec). A ring
     before each, filled once chosen; quiet, the one chosen in full ink,
     half the ink under the pointer */
  .group {
    position: relative;
    grid-column: 1 / -1;
    display: grid;
    align-content: start;
    margin: 0;
    padding: 0;
    border: 0;
    min-width: 0;
  }
  /* What is given, then twice the rows' space before who gives it */
  .first {
    margin-bottom: var(--row);
  }
  .group legend {
    padding: 0;
    margin-bottom: var(--u);
    color: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    transition: --lit var(--hover);
  }
  .group:focus-within legend {
    --lit: 1;
  }
  .choices.in-line {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: calc(4 * var(--u));
    row-gap: var(--u);
  }
  .choice {
    position: relative;
    display: flex;
    align-items: baseline;
    gap: calc(1.5 * var(--u));
    font: var(--type-text);
    color: color-mix(in srgb, var(--ink) calc(var(--lit) * 100%), var(--ink-quiet));
    cursor: pointer;
    transition: --lit var(--hover);
  }
  .choice:hover {
    --lit: 0.5;
  }
  .choice.chosen {
    --lit: 1;
  }
  .choice input[type='radio'] {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    margin: 0;
  }
  /* The ring: 1.5 units, filled once chosen; centred on the text's
     x-height — where Louize's old-style figures and small letters stand —
     not on its line: on the baseline, raised by half the x-height (ex, the
     choice's own font) less half its size */
  .dot {
    flex: none;
    align-self: baseline;
    transform: translateY(calc(0.75 * var(--u) - 0.5ex));
    width: calc(1.5 * var(--u));
    height: calc(1.5 * var(--u));
    border: 1px solid currentColor;
    border-radius: 50%;
    background: color-mix(in srgb, currentColor calc(var(--on, 0) * 100%), transparent);
    transition: background-color var(--hover);
  }
  .chosen .dot {
    --on: 1;
  }
  /* A tier: its amount, what it is for on the line below (Marco, 7 Dec)
     — in small capitals, as a field's name (TIER), in the choice's colour;
     the ring by the amount (the first line's baseline: the choice's) */
  .what {
    display: grid;
  }

  .choice input[type='radio']:focus-visible ~ .dot {
    outline: 1px solid var(--ink-quiet);
    outline-offset: calc(0.5 * var(--u));
  }

  /* "Other": a field in the line, as wide as what is typed */
  .sized {
    display: inline-grid;
    vertical-align: baseline;
  }
  /* The currency after the amount typed: unseen until the field is left
     with an amount in it, then fading in (its place always kept) */
  .unit {
    opacity: 0;
    transition: opacity var(--fade-time) ease;
  }
  .unit.shown {
    opacity: 1;
  }
  .ghost,
  .sized input {
    grid-area: 1 / 1;
    font: var(--type-text);
  }
  .ghost {
    visibility: hidden;
    white-space: pre;
    min-width: 1ch; /* (room for the caret, empty) */
  }
  /* (the ring's label lays out as if it weren't there: the ring is the
     choice's, as the others') */
  .ring {
    display: contents;
  }
  .sized input {
    cursor: text;
    width: 100%;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: none;
    color: inherit; /* the choice's: quiet, in ink once chosen */
    caret-color: var(--ink);
    outline: none;
    appearance: none;
  }
  .sized input::placeholder {
    color: inherit; /* the choice's: quiet, in ink once chosen */
    opacity: 1;
  }

  /* What is wrong with the amounts or the tiers: as a field's — under
     the line, in the space before the next row, moving nothing */
  .said {
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--hover);
  }
  .said.open {
    opacity: 1;
  }
  .said span {
    display: block;
    padding-top: var(--u);
    font: var(--type-ui);
  }

  /* Phone: the amounts and the tiers one a line, always (Marco, 8 Dec) */
  @media (max-width: 767px) {
    .choices.in-line {
      flex-direction: column;
      align-items: start;
    }
  }

  /* The button and the note: Phone only, 8 units under the last field, in
     the footer's type (as on the footer's line, on the other screens) */
  .send {
    display: none;
  }
  @media (max-width: 767px) {
    .send {
      display: grid;
      justify-items: start;
      gap: calc(2 * var(--u));
      margin-top: calc(8 * var(--u));
      font: var(--type-ui);
    }
    .note {
      margin: 0;
      color: var(--ink-quiet);
    }
  }
</style>

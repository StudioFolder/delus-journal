/**
 * What is typed into the Support form, kept while the visitor browses the
 * site: leaving the page and coming back, the form is as it was left
 * (in memory only: nothing is stored in the browser). Name, email and
 * address are shared by the two forms, so switching keeps them.
 */
export type Kind = 'donation' | 'sponsorship';

/** The form's id, for the button that sends it from outside it (the page) */
export const FORM_ID = 'support-form';
/** The button's word */
export const SEND = 'Submit';

export type Draft = {
  kind: Kind;
  choice: number | 'other' | null; // a donation: one of the amounts offered, or another
  other: string; // that other amount: whole francs, digits only
  tier: number | null; // a sponsorship: the place of its tier
  office: string; // a sponsorship: the office's name, as printed
  vat: string; // a sponsorship: its VAT number, if it has one
  web: string; // a sponsorship: its website, if it has one
  name: string;
  surname: string;
  email: string;
  address: string;
  postcode: string;
  city: string;
  country: string;
  region: string; // a state or province, where the country needs one (regions.ts)
  message: string; // a few words for the editors, if any
};

const blank = (kind: Kind): Draft => ({
  kind,
  choice: null,
  other: '',
  tier: null,
  office: '',
  vat: '',
  web: '',
  name: '',
  surname: '',
  email: '',
  address: '',
  postcode: '',
  city: '',
  country: '',
  region: '',
  message: ''
});

export const draft = $state<Draft>(blank('donation'));

/** Once sent: everything empty again, the same form chosen */
export const clear = () => Object.assign(draft, blank(draft.kind));

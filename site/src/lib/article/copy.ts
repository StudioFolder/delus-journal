/**
 * Copies a text to the clipboard: through the Clipboard API where the
 * page is served securely (https, localhost); elsewhere — a phone on the
 * local dev server, over plain http — the API is missing, and the old way
 * is used: a hidden field selected and copied, in the tap itself.
 * Throws when the browser refuses (then nothing was copied).
 */
export async function copy(text: string) {
  if (window.isSecureContext && navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true; // no keyboard on a phone
  field.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px';
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length); // iOS
  const done = document.execCommand('copy');
  field.remove();
  if (!done) throw new Error('not copied');
}

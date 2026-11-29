// Which Alternative text fields of a document are empty, and the text of
// each (for fill-alt-texts.mjs).

// What to set in one document: [[path, text] …], and the images left alone
export function plan(doc, alts) {
  const set = [];
  const kept = [];
  const unknown = [];
  const walk = (node, path, key) => {
    if (Array.isArray(node)) {
      for (const item of node) if (item && typeof item === 'object' && item._key) walk(item, `${path}[_key=="${item._key}"]`, key);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const ref = node.asset?._ref;
    // (the two kinds of image with an Alternative text field: an Image —
    // figure — and a Cover image)
    if (ref && (node._type === 'figure' || key === 'cover')) {
      if (node.alt?.trim()) kept.push(path);
      else if (alts[ref]) set.push([`${path}.alt`, alts[ref]]);
      else unknown.push(path);
    }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('_') && k !== 'asset') walk(v, path ? `${path}.${k}` : k, k);
  };
  walk(doc, '', '');
  return {set, kept, unknown};
}

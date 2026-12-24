// The counts quoted in README.md and index.html <meta> tags.
//
// data.js is the single source of truth for them. This module is the single definition of
// *where* the prose quotes them, and check-data.mjs (CI) fails if any quoted count disagrees.
// After a data refresh, correct the prose at the places the failure lists.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// `kind` is which count the number states. Each `re` captures the number as its only group
// and must match exactly once in its file.
const CLAIMS = [
  { file: 'README.md', kind: 'present', re: /starts from the (\d[\d,]*) states/ },
  { file: 'README.md', kind: 'withinTwo', re: /(\d[\d,]*) polities within two successions/ },
  { file: 'README.md', kind: 'generations', re: /the full range reaches (\d+)/ },
  { file: 'README.md', kind: 'nodes', re: /country succession — (\d[\d,]*) polities/ },
  { file: 'README.md', kind: 'nodes', re: /^- \*\*(\d[\d,]*) polities/m },
  { file: 'README.md', kind: 'edges', re: /(\d[\d,]*) succession edges/ },
  { file: 'README.md', kind: 'present', re: /^- (\d[\d,]*) of them exist today/m },
  { file: 'README.md', kind: 'generations', re: /up to (\d+) generations back/ },
  { file: 'README.md', kind: 'infoboxEdges', re: /(\d[\d,]*) from Wikipedia infoboxes/ },
  { file: 'README.md', kind: 'wikidataEdges', re: /plus (\d[\d,]*) that only Wikidata carries/ },
  { file: 'index.html', kind: 'nodes', re: /<meta name="description" content="[^"]*? (\d[\d,]*) states/ },
  { file: 'index.html', kind: 'edges', re: /<meta name="description" content="[^"]*? (\d[\d,]*) succession links/ },
  { file: 'index.html', kind: 'nodes', re: /<meta property="og:description" content="(\d[\d,]*) polities/ },
  { file: 'index.html', kind: 'edges', re: /<meta property="og:description" content="[^"]*? (\d[\d,]*) succession links/ },
];

/** Claims under `root` that disagree with `counts`, as readable strings. Throws if one is missing. */
export function mismatches(root, counts) {
  return CLAIMS.flatMap(({ file, kind, re }) => {
    const all = [...readFileSync(join(root, file), 'utf8').matchAll(new RegExp(re.source, re.flags + 'g'))];
    if (all.length !== 1) throw new Error(`${file}: expected exactly 1 match for ${re}, found ${all.length}`);
    const quoted = Number(all[0][1].replace(/,/g, ''));
    return quoted === counts[kind] ? [] : [`${file}: says ${quoted} ${kind}, data.js has ${counts[kind]}`];
  });
}

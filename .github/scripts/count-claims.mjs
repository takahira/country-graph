// The figures quoted in README.md and index.html <meta> tags.
//
// data.js is the single source of truth for them. This module is the single definition of
// *where* the prose quotes them:
//   - check-data.mjs (CI) fails if any quoted figure disagrees with data.js;
//   - `node .github/scripts/count-claims.mjs --write` rewrites them. The data generator's
//     publish step (private country-data repo) runs it right after replacing data.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function loadGraph(root) {
  const sandbox = {};
  new Function('window', readFileSync(join(root, 'data.js'), 'utf8'))(sandbox);
  return sandbox.GRAPH;
}

/** Every figure the prose may quote: { kind: number }. */
export function figuresOf(G) {
  const flagged = G.edges.filter((e) => e[2] === 1).length;
  const share = (test) => Math.round(100 * G.nodes.filter(test).length / G.nodes.length);
  return {
    ...G.stats,                       // measured while the data was built
    nodes: G.nodes.length,
    edges: G.edges.length,
    flaggedEdges: flagged,
    infoboxEdges: G.edges.length - flagged,
    wikidataEdges: flagged - G.stats.restoredEdges,
    present: G.nodes.filter((n) => n.d === 0).length,
    withinTwo: G.nodes.filter((n) => n.d <= 2).length,
    generations: G.nodes.reduce((max, n) => Math.max(max, n.d), 0),
    oldestBC: -G.nodes.reduce((min, n) => Math.min(min, n.a), 0),
    bothDatesFromInfobox: share((n) => n.p === undefined),
    before500BC: share((n) => n.a < -500),
    since1900: share((n) => n.a >= 1900),
    withReligion: G.nodes.filter((n) => n.k !== undefined).length,
  };
}

// Each `re` captures the figure as its only group and must match exactly once in its file.
// It is written back in the style of `format`.
const count = (n) => n.toLocaleString('en-US');       // 3724 -> "3,724"
const tenth = (n) => n.toFixed(1);                    // 84 -> "84.0"
const plain = String;
const readme = (kind, re, format = count) => ({ file: 'README.md', kind, re, format });
const meta = (kind, re) => ({ file: 'index.html', kind, re, format: count });
const CLAIMS = [
  readme('present', /starts from the (\d[\d,]*) states/),
  readme('withinTwo', /(\d[\d,]*) polities within two successions/),
  readme('generations', /the full range reaches (\d+)/),
  readme('nodes', /country succession — (\d[\d,]*) polities/),
  readme('nodes', /^- \*\*(\d[\d,]*) polities/m),
  readme('edges', /(\d[\d,]*) succession edges/),
  readme('oldestBC', /spanning (\d+) BC to the present/, plain),
  readme('present', /^- (\d[\d,]*) of them exist today/m),
  readme('generations', /up to (\d+) generations back/),
  readme('before500BC', /before 500 BC \((\d+)% of the polities\)/),
  readme('since1900', /to 1900–\d+ \((\d+)% of them\)/),
  readme('unreachable', /^- (\d[\d,]*) polities are dropped for having no path/m),
  readme('bothDatesFromInfobox', /(\d+)% of nodes take both dates from the infobox/),
  readme('checkedYears', /source field — (\d[\d,]*) of [\d,]+ derivable/),
  readme('checkedYears', /source field — [\d,]+ of (\d[\d,]*) derivable/),
  readme('startAgreement', /([\d.]+)% exact\/near\s+agreement on start years/, tenth),
  readme('endAgreement', /agreement on start years and ([\d.]+)% on end years/, tenth),
  readme('infoboxEdges', /(\d[\d,]*) from Wikipedia infoboxes/),
  readme('flaggedEdges', /plus (\d[\d,]*) the infoboxes lack/),
  readme('wikidataEdges', /the infoboxes lack: (\d[\d,]*) that/),
  readme('restoredEdges', /and (\d+) restored by hand/),
  readme('edgesWikidataLacks', /\((\d[\d,]*) edges Wikidata lacks\)/),
  readme('flaggedEdges', /The (\d[\d,]*) are flagged/),
  readme('placedInRegion', /([\d.]+)% of nodes are placed/, tenth),
  readme('placedByHand', /are placed, (\d+) of them by hand/),
  readme('regionAgreement', /continent property on ([\d.]+)% of the/, tenth),
  readme('regionComparable', /% of the\s+(\d[\d,]*) checkable nodes/),
  readme('withReligion', /That gives (\d[\d,]*) polities at least one religion/),
  readme('endBeforeStart', /(\d+) records give an end before their start/),
  readme('missingBC', /drawn as points; (\d+) more had a/),
  readme('noYear', /^- (\d+) polities carry no usable date/m),
  meta('nodes', /<meta name="description" content="[^"]*? (\d[\d,]*) states/),
  meta('edges', /<meta name="description" content="[^"]*? (\d[\d,]*) succession links/),
  meta('nodes', /<meta property="og:description" content="(\d[\d,]*) polities/),
  meta('edges', /<meta property="og:description" content="[^"]*? (\d[\d,]*) succession links/),
];

/** Where one claim stands in `text`: [start, end). Throws unless it is there exactly once. */
function locate(text, { file, re }) {
  const all = [...text.matchAll(new RegExp(re.source, re.flags + 'dg'))];
  if (all.length !== 1) throw new Error(`${file}: expected exactly 1 match for ${re}, found ${all.length}`);
  return all[0].indices[1];
}

function wanted({ kind, format }, figures) {
  if (!Number.isFinite(figures[kind])) throw new Error(`data.js has no figure for ${kind}`);
  return format(figures[kind]);
}

/** Claims under `root` that disagree with `figures`, as readable strings. Throws if one is missing. */
export function mismatches(root, figures) {
  return CLAIMS.flatMap((claim) => {
    const text = readFileSync(join(root, claim.file), 'utf8');
    const quoted = text.slice(...locate(text, claim)), want = wanted(claim, figures);
    return quoted === want ? [] : [`${claim.file}: says ${quoted} for ${claim.kind}, data.js has ${want}`];
  });
}

/** New contents of the files whose figures changed: Map(file -> text). Writes nothing. */
export function rewritten(root, figures) {
  const files = new Map();
  for (const claim of CLAIMS) {
    const text = files.get(claim.file) ?? readFileSync(join(root, claim.file), 'utf8');
    const [start, end] = locate(text, claim);
    files.set(claim.file, text.slice(0, start) + wanted(claim, figures) + text.slice(end));
  }
  return new Map([...files].filter(([file, text]) => text !== readFileSync(join(root, file), 'utf8')));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.slice(2).join(' ') !== '--write') {
    console.error('usage: node .github/scripts/count-claims.mjs --write');
    process.exit(2);
  }
  const root = join(fileURLToPath(import.meta.url), '../../..');
  const figures = figuresOf(loadGraph(root));
  const stale = mismatches(root, figures);
  // Everything is computed before the first write, so a missing claim changes nothing.
  for (const [file, text] of rewritten(root, figures)) writeFileSync(join(root, file), text);
  console.log(stale.length ? 'rewritten:\n  ' + stale.join('\n  ') : 'quoted figures are up to date');
}

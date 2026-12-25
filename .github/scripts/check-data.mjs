// Sanity-check the prebuilt data.js artifact: shape, counts, edge indices, and
// that no raw wikitext markup leaked into display strings.
import { figuresOf, loadGraph, mismatches } from './count-claims.mjs';

const G = loadGraph('.');

const fail = (msg) => { console.error('FAIL: ' + msg); process.exit(1); };
if (!G || !Array.isArray(G.nodes) || !Array.isArray(G.edges) || !Array.isArray(G.buckets)) fail('GRAPH shape');
if (G.nodes.length < 3400) fail('unexpected node count: ' + G.nodes.length);
if (G.edges.length < 6500) fail('unexpected edge count: ' + G.edges.length);
if (G.buckets.length !== 7) fail('unexpected region count: ' + G.buckets.length);
if (!G.edges.every(([s, t]) => Number.isInteger(s) && Number.isInteger(t) && s >= 0 && s < G.nodes.length && t >= 0 && t < G.nodes.length)) fail('edge index out of range');
if (!G.nodes.every((n) => typeof n.w === 'string' && n.w)) fail('node missing w');

// `t` is omitted when it equals `w`, `p` when both dates came from the infobox.
if (G.nodes.some((n) => n.t !== undefined && n.t === n.w)) fail('redundant t field');
if (G.nodes.some((n) => n.p !== undefined && n.p === 'ii')) fail('redundant p field');
if (!G.nodes.every((n) => n.p === undefined || /^[iwne-]{2}$/.test(n.p))) fail('bad provenance code');

const labels = G.nodes.map((n) => n.t ?? n.w);
if (new Set(labels).size !== labels.length) fail('duplicate display labels');

// Every polity has a founding year (the layout has nowhere to put one without),
// and the span must not run backwards.
if (!G.nodes.every((n) => Number.isFinite(n.a))) fail('node missing a start year');
if (!G.nodes.every((n) => Number.isFinite(n.b) && n.b >= n.a)) fail('span ends before it starts');
if (!G.nodes.every((n) => Number.isInteger(n.g) && (n.g === -1 || (n.g >= 0 && n.g < G.buckets.length)))) fail('region index out of range');

// The second way to color: `k` lists one to three groups of `kinds`, `kn` names the religions
// behind "Other religions". Both are absent where no source states a religion.
if (!Array.isArray(G.kinds) || G.kinds.length !== 8) fail('kinds is not the list of eight religion groups');
const validGroups = ({ k }) => k === undefined || (Array.isArray(k) && k.length >= 1 && k.length <= 3
  && new Set(k).size === k.length && k.every((g) => G.kinds[g] !== undefined));
const badGroups = G.nodes.filter((n) => !validGroups(n));
if (badGroups.length) fail('bad religion groups: ' + badGroups.slice(0, 5).map((n) => n.w).join(', '));
const rare = G.kinds.indexOf('Other religions');
const unnamed = G.nodes.filter((n) => Boolean(n.k?.includes(rare)) !== Boolean(n.kn));
if (unnamed.length) fail('"Other religions" and its name disagree: ' + unnamed.slice(0, 5).map((n) => n.w).join(', '));
if (G.nodes.filter((n) => n.k).length < 3000) fail('too few polities have a religion');

// Every polity is an ancestor of a state that exists today, and `d` is how many
// successions separate the two. The depth slider reads it, so it has to be
// present, non-negative, and consistent: above generation 0 there must be a
// successor exactly one generation nearer the present.
if (!G.nodes.every((n) => Number.isInteger(n.d) && n.d >= 0)) fail('node missing a generation depth');
const present = G.nodes.filter((n) => n.d === 0);
if (present.length < 190) fail('only ' + present.length + ' present-day states');
// data.js is a snapshot regenerated outside this repo; every generation-0 state in it ends in
// the year it was built. Deriving that year from the clock would make CI fail one day with no
// change to the data, so it is pinned here. Raise it whenever data.js is regenerated.
const SNAPSHOT_YEAR = 2026;
if (!present.every((n) => n.b >= SNAPSHOT_YEAR)) fail('a generation-0 state ends before ' + SNAPSHOT_YEAR);
const nearer = new Set();
for (const [s, t] of G.edges) if (G.nodes[s].d === G.nodes[t].d + 1) nearer.add(s);
const orphans = G.nodes.filter((n, i) => n.d > 0 && !nearer.has(i));
if (orphans.length) fail('nodes whose generation has no path to the present: ' + orphans.slice(0, 5).map((n) => n.w).join(', '));

const residue = G.nodes.filter((n) => /\[\[|\[http|\{\{|<[a-z/]/i.test((n.t ?? '') + (n.v ?? '')));
if (residue.length) fail('wikitext residue: ' + residue.slice(0, 5).map((n) => n.w).join(', '));

// The stored degree drives node size and label priority, so it has to agree
// with the edges actually drawn — counting edges to nodes that were later
// dropped once left Ancient Egypt looking connected with nothing attached.
const deg = new Array(G.nodes.length).fill(0);
for (const [s, t] of G.edges) { deg[s]++; deg[t]++; }
const wrongDegree = G.nodes.filter((n, i) => n.c !== deg[i]);
if (wrongDegree.length) fail('stored degree disagrees with the edge list: ' + wrongDegree.slice(0, 5).map((n) => n.w).join(', '));

// KNOWN-RECORD ASSERTIONS.
//
// Shape checks cannot catch a well-formed wrong number. Each pin below is a
// value that was read off the source by hand, and several encode a bug that
// actually shipped once:
//   - the Roman Empire arrived as year -1 because {{Line-height|1.3em|27 BC…}}
//     leaked a CSS length into the number scan, and for a BC date there was no
//     larger number to outvote it.
//   - the Soviet Union had four successors, because its infobox names
//     'Post-Soviet states' rather than the fifteen republics; the republics are
//     reachable only through Wikidata's P1366.
const byArticle = new Map(G.nodes.map((n, i) => [n.w, { ...n, i }]));
const succOf = new Map(), predOf = new Map();
for (const [s, t] of G.edges) {
  if (!succOf.has(s)) succOf.set(s, []);
  if (!predOf.has(t)) predOf.set(t, []);
  succOf.get(s).push(t);
  predOf.get(t).push(s);
}

const EXPECTED = [
  // Wikidata gives Russia four inception claims (880, 1547, 1721, 1991). Taking
  // the earliest plotted the Soviet Union's successors a thousand years above
  // the state they succeeded.
  ['Russia', { a: 1991 }],
  ['Roman Empire', { a: -27, b: 1453 }],
  // Ancient Egypt is deliberately absent — its successor 'Roman Egypt' uses
  // no {{Infobox country}}, so nothing links it to modern Egypt.
  ['Egypt', { d: 0 }],
  ['Germany', { d: 0 }],
  ['Kingdom of Prussia', { d: 1 }],
  ['Holy Roman Empire', { a: 962, b: 1806 }],
  ['Austria-Hungary', { a: 1867, b: 1918 }],
  ['Soviet Union', { a: 1922, b: 1991 }],
  ['Czechoslovakia', { a: 1918, b: 1993 }],
  ['Ottoman Empire', { a: 1299, b: 1923 }],
  // Named only as somebody's predecessor or successor. Their own infoboxes went unread,
  // which put them at 395, at 1204 and at the single year 330 BC.
  ['Byzantine Empire', { a: 330, b: 1453 }],
  ['Dvaravati', { a: 601, b: 1100 }],
  ['Sogdia', { a: -600, b: 1100 }],
];
for (const [article, want] of EXPECTED) {
  const node = byArticle.get(article);
  if (!node) fail('expected record missing: ' + article);
  for (const [k, v] of Object.entries(want)) {
    if (node[k] !== v) fail(`${article}: ${k} is ${JSON.stringify(node[k])}, expected ${JSON.stringify(v)}`);
  }
}

// Regions decide the colour. A colony's "country" is its owner and "Africa" does not tell
// Egypt from Ghana, so these once stood in Africa, in Europe or in the Middle East.
const EXPECTED_REGION = [
  ['Company rule in India', 'South Asia'],
  ['British Malaya', 'East Asia & the Pacific'],
  ['Fourth Dynasty of Egypt', 'Middle East & North Africa'],
  ['Mali Empire', 'Sub-Saharan Africa'],
  ['Tibetan Empire', 'East Asia & the Pacific'],
  ['Ottoman Crete', 'Europe'],
];
for (const [article, want] of EXPECTED_REGION) {
  const got = G.buckets[byArticle.get(article)?.g];
  if (got !== want) fail(`${article}: region is ${got}, expected ${want}`);
}

// A heading ("Various official religions") and the examples in "1% others (incl. ...)" were
// once read as leading religions.
const EXPECTED_RELIGION = [
  ['Holy Roman Empire', 'Christianity'],
  ['Tunisia', 'Islam'],
  ['Bengal Presidency', 'Islam, Hinduism, Christianity'],
  ['Soviet Union', 'Secular'],
];
for (const [article, want] of EXPECTED_RELIGION) {
  const got = byArticle.get(article)?.k?.map((g) => G.kinds[g]).join(', ');
  if (got !== want) fail(`${article}: religion is ${got}, expected ${want}`);
}

// The canonical dissolutions: if the succession pipeline regresses, these thin out.
const MIN_SUCCESSORS = [['Soviet Union', 15], ['Austria-Hungary', 6], ['Holy Roman Empire', 10]];
for (const [article, min] of MIN_SUCCESSORS) {
  const i = byArticle.get(article).i;
  const n = (succOf.get(i) || []).length;
  if (n < min) fail(`${article}: ${n} successors, expected at least ${min}`);
}

const wikidataOnly = G.edges.filter((e) => e[2] === 1).length;
let stale;
try {
  stale = mismatches('.', figuresOf(G));
} catch (err) {
  fail('quoted figure not found: ' + err.message);
}
if (stale.length) fail('README/meta figures out of sync with data.js (count-claims.mjs --write corrects them):\n  ' + stale.join('\n  '));

console.log(`data OK: ${G.nodes.length} nodes / ${G.edges.length} edges `
  + `(${wikidataOnly} Wikidata-only) / ${G.buckets.length} regions`);

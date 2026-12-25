# Country Succession Graph

An interactive 3D visualization of how states, empires and kingdoms succeeded one
another, built from English Wikipedia's *predecessor / successor* infobox fields.
Polities spiral up a **time helix** (height = year of founding), colored by region
or, with one switch, by religion, and sized by number of successions. Lines run from
a state to its successors, so a break-up fans outward and a unification converges.
Click any polity to see what it came from and what it became in a card beside the
helix; from there, *Show lineage* lays out up to three generations each way.

The graph is defined **backwards from the present**: it starts from the 197 states
that exist today and walks up the succession chains, so everything in it is an
ancestor of somewhere that still exists. **Generations back** in the settings caps how many
generations of succession to show — 0 is the present day alone, 2 gets you the
1,504 polities within two successions of it, and the full range reaches 18.

Unlike a language, a polity occupies a **span** of time rather than an instant, so
`?shape=ribbon` redraws every node as a ribbon running from its founding year to
its dissolution — see [Layout](#layout).

**Live:** <https://taka-hira.dev/country-graph/>

![Time helix of country succession — 3,724 polities as glowing coloured spheres spiralling up a dark 3D chart, with year labels from 3000 BC to the present down the left edge](assets/screenshot.png)

## About

- **3,724 polities, 7,429 succession edges**, spanning 3400 BC to the present.
- 197 of them exist today; the rest are their ancestors, up to 18 generations back.
  The largest hubs are the Ottoman Empire, the Russian Empire, the Kingdom of
  Prussia, the Mughal Empire and the Qing dynasty.
- Dependency-free and fully self-contained: vanilla JavaScript + Canvas 2D. No
  build step, no libraries, no external requests — fonts are bundled, so it also
  works offline.
- Run locally: clone and open `index.html` — no server, no build required.

## Controls

- Drag / one finger — rotate & tilt
- Two-finger scroll — pan
- Mouse wheel / pinch — zoom
- Click a polity — trace its succession and open its detail card (Esc or a click on empty
  space returns to the view as you left it)
- *Show lineage* in the card — choose 1–3 generations, point at a polity to trace its route,
  click to move to it (Esc or *Back to graph* returns to the helix and the card)
- *Region* / *Religion* (in front of the legend chips) — what the color shows
- *Settings* (above the legend) — newest on top · rotate · scroll through time · center on
  click · how many generations of succession to show, counting back from today
- *How to use* — this list, in the page
- Search (top right) — jump to a country (arrow keys + Enter work too)
- Legend chips — show the countries of one color

## Layout

Height is the year. The vertical axis is deliberately **non-linear**: in linear
time, half the axis would go to the years before 500 BC (5% of the polities) and
2% of it to 1900–2026 (22% of them). A monotonic exponent bends the axis toward
the crowded modern end, cutting the density spread between the emptiest and
busiest era from roughly 110× to 9×. Ordering and the year grid stay honest —
only the spacing bends.

Two independent choices ship, switchable from the query string.

**`?shape=`** — what a polity is:

| | `sphere` (default) | `ribbon` |
| --- | --- | --- |
| A polity is | one sphere at its founding year | a ribbon from founding to dissolution |
| Reads well for | who existed when, and which states are hubs | how long each state lasted |
| Cost | the lifespan is in the card, not the shape | at this many spans the ribbons overlap heavily |
| Measured | 52 fps | 44 fps |

**`?turns=`** — what the angle means:

| | `5` (default) | `0` |
| --- | --- | --- |
| Angle means | time — the helix from [pl-graph](https://taka-hira.dev/pl-graph/) | region — seven sectors of a cylinder |
| Reads well for | the sweep of the whole timeline | regional density, side by side |
| Measured (ribbon) | 44 fps | 60 fps |

The combinations are independent, so `?shape=ribbon&turns=0` gives lifespans as
vertical rods grouped into regional bands
([spiral](assets/layout-helix.png) · [cylinder](assets/layout-cylinder.png)).

## Data notes

- Node set: English Wikipedia articles transcluding `{{Infobox country}}` **and**
  its `/formernext` block (i.e. those declaring predecessors or successors), plus
  every present-day sovereign state, then pruned to what is reachable by walking
  predecessors back from those states. Note that `{{Infobox former country}}` is a
  *redirect* to `{{Infobox country}}` — reading only the pages that spell the
  redirect out yields 1,153 articles instead of 4,147, silently dropping the
  Achaemenid Empire, the Qing dynasty and 3,000 more.
- **Why reachability rather than notability:** filtering on fame is heavily
  region-biased. A 20-language-edition cut keeps 47% of Europe but 30% of South
  Asia, and it keeps three Carpathian micro-republics of 1918 (15–22 editions
  each) while dropping South Africa 1961–1984 (0 editions). Ancestry of a
  present-day state is a property of the data, not of who wrote about it.
- 675 polities are dropped for having no path to the present. Most are genuinely
  disconnected, but some are casualties of a broken chain: Ancient Egypt's
  successor is `Roman Egypt`, which carries no `{{Infobox country}}`, so nothing
  links it to modern Egypt. Relaying through such non-country articles was
  measured (against the 671 dropped at the time) and recovered only 108 of them,
  so it is not done.
- **Years:** 92% of nodes take both dates from the infobox. The rest fall back to
  Wikidata (P571/P576), to "still extant", or to an adjacent polity's date; the
  detail card states which. Where Wikidata lists several founding years for a
  present-day state, the one on which a predecessor ended wins. Every extracted
  year was machine-checked against its source field — 8,144 of 8,144 derivable,
  0 invented. Cross-checked against Wikidata independently: 84.0% exact/near
  agreement on start years and 86.8% on end years, the remainder being genuine
  Wikipedia↔Wikidata disagreements about the history rather than parsing errors.
- **Edges:** 6,970 from Wikipedia infoboxes plus 459 the infoboxes lack: 453 that
  only Wikidata carries, and 6 restored by hand after an edit removed them from the
  articles (without them, 73 states from Bavaria to Ulm would vanish).
  The infobox is by far the richer source (6,220 edges Wikidata lacks), but it is
  thin on modern break-ups — the Soviet Union's infobox names two successors where
  Wikidata's P1366 names all fifteen republics. The 459 are flagged in
  `data.js`.
- **Regions** come from coordinates (Wikidata P625, the article, or the capital
  city), falling back to the present-day countries named in the infobox, the
  continent, the neighbours in the succession graph, and Wikidata's country;
  99.8% of nodes are placed, 14 of them by hand from their articles. The regions
  read off coordinates agree with Wikidata's continent property on 99.8% of the
  891 checkable nodes.
- Regions are kept to seven so that their colors stay easy to tell apart: the closest
  two measure ΔE 8.9 with a color vision deficiency and 16.2 without, above floors of
  8 and 15.
- **Religions** come from the infobox: at most three per polity, official ones first, then
  the majority. Named minorities and shares under 10% are left out. Where the infobox has
  no religion, it comes from a sentence or a category of the article, from other language
  editions of Wikipedia, from Wikidata, or from the name itself (a sultanate, a
  prince-bishopric). That gives 3,192 polities at least one religion. The rest stay gray:
  nothing is inferred from a region, a neighbour or a ruler.
- Religions with few polities (Judaism, Jainism, Zoroastrianism, Sikhism and others) share
  one color; the detail card names them. The eight religion colors clear the same floors
  (10.9 and 20.4). A ribbon takes the color of the first religion.
- Succession is Wikipedia's and Wikidata's self-reported data, rendered as-is.
  19 records give an end before their start and are drawn as points; 7 more had a
  missing BC marker (Old Chosŏn reads "2333" with no era beside "108 BCE") and
  were repaired.
- 79 polities carry no usable date from any source and are not shown.
- Eighteen present-day countries — Germany, Greece, Portugal, Switzerland,
  Australia among them — appear only because Wikidata records their predecessors.
  Their succession chains end at a `History of …` article on Wikipedia, so the
  infoboxes alone leave them out of the graph entirely.
- `data.js` is a prebuilt artifact — the extraction pipeline is not included in
  this repository.

## Credits

- Built on the presentation approach of
  **[pl-graph](https://github.com/takahira/pl-graph)** — a dependency-free,
  rotating Canvas 2D time helix — which in turn was inspired by Marble's
  learning-topic graph ([withmarbleapp/os-taxonomy](https://github.com/withmarbleapp/os-taxonomy)).
- Country data (`data.js`) adapted from **Wikipedia** (mostly the English edition) and
  **Wikidata** (CC0) and licensed
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), not MIT — see
  [LICENSE-DATA.md](LICENSE-DATA.md).
- Fonts **Orbitron** and **Space Grotesk** (SIL Open Font License — full license
  texts in [fonts/](fonts/)), bundled as woff2.
- Code licensed under the **MIT License** (see [LICENSE](LICENSE)).

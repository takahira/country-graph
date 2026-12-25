# License of the country data

The MIT license in [LICENSE](LICENSE) covers the code. It does **not** cover `data.js`.

`data.js` is adapted from articles on the [English Wikipedia](https://en.wikipedia.org/),
written by their contributors, and from [Wikidata](https://www.wikidata.org/)
([CC0](https://creativecommons.org/publicdomain/zero/1.0/)). It is licensed under
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/).

**Changes made:** the name, date, government, religion and *predecessor / successor* fields were
extracted from article infoboxes and normalized, link targets were resolved, missing dates and
succession links were filled in from Wikidata, polities were grouped into regions, polities
with no succession path to a present-day state were left out, and a few values were corrected.
Religions were grouped, and those that an infobox does not state were filled in from the text
and categories of the article, from Wikidata, and from the same article in other language
editions of Wikipedia (also CC BY-SA 4.0).

**Source articles:** the `w` field of each entry is the article title; the article and its
list of authors are at `https://en.wikipedia.org/wiki/<title>`, which also links to the article
in the other languages.

If you redistribute or adapt `data.js`, keep this attribution, state your own changes, and
license the result under CC BY-SA 4.0 or a compatible license.

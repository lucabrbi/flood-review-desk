# Add a borough

Created by [Luca Barbieri](https://github.com/lucabrbi). You can add a borough with its evidence alone. The street columns, rain charts and 3D map are optional.

You need Node 22 or later, and the council's flood investigation. Councils in England publish these under section 19 of the Flood and Water Management Act 2010, so search for "section 19" and the borough's name.

## 1. Make the starter file

```
node tools/new-borough.mjs CMD "Camden" 2021-07-12
```

Use a short ID in capitals, the borough's name and the date of the flood. This makes `data/camden.json` and adds the borough to `data/boroughs.json`.

## 2. Fill in the gaps

Every gap says `TODO`. Run this as often as you like to see what is missing:

```
node build.mjs
```

It will not build until every gap is filled and every statement has a quote and a source.

**Each source needs** its publisher, exact title, date as printed, date as `YYYY-MM` for sorting, the time it covers and its web address. Set `pages` to the number of pages in a PDF, or `null` for a web page.

**Each follow-up needs:**

| Field | What to write |
|---|---|
| `theme` | One of: `counts`, `warning`, `plan`, `reporting`, `gullies`, `suds`, `homes`, `utility`, `rain`, `mapping`, `community`, `scrutiny` |
| `origin` | Where it came from, such as `Investigation recommendation` or `Committee request, 23 October 2025` |
| `leads` | The organisations asked to act, or an empty list if the source does not say |
| `ownerAsWritten` | The same, in the words of the source |
| `claims` | The recommendation, then every later passage about it |
| `briefClaims` | The IDs of the passages to print on the one-page brief |
| `gapTopic` | The end of the sentence "No later update found in the sources reviewed through … on …" |
| `question` | One question, up to 300 characters |
| `closure` | `null`, unless a source says in words that it is closed |

**Each passage needs** a quote of fewer than 15 words, the same thing in plain English, the heading above it and the page. If the printed page number is different from the PDF's, give both.

## 3. Outline the quotes on their pages

This step needs a Mac. Skip it if all your sources are web pages.

Save each PDF in `.sources/` under its source ID, such as `.sources/S19.pdf`. Then run these, with your own file name:

```
osascript -l JavaScript tools/locate-quotes.js data/camden.json .sources
```
```
osascript -l JavaScript tools/page-layouts.js data/rbkc.json,data/westminster.json,data/camden.json .sources data/page-layouts.json
```

The first command fails if a quote is not on its page word for word. The second needs the PDFs for every borough in the list, so run `bash tools/check-sources.sh` first to download the others. Each source ID must be different from the ones the other boroughs use.

## 4. Build and look

```
node build.mjs
```

Open `flood-review-desk.html`. Your borough is in the menu, in search, in the comparison and in the committee pack.

## 5. Send it

Read [the rules for evidence](../CONTRIBUTING.md#rules-for-evidence), then open a pull request. Say which papers you could not find, because the tool shows that too.

## Optional: the map, the streets and the rain

- `tools/street-counts.js` reads a council's table of flooded streets. Every table is laid out differently, so expect to edit it.
- `tools/make-relief.mjs` makes the ground model from open height and street data. Add your borough's box to the list at the top.
- `tools/rainfall.mjs` downloads the rain gauge readings.

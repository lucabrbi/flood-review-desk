<!-- Pictures use a CDN address so that GitHub serves them from its picture cache. Plain relative paths go through raw.githubusercontent.com, which often fails in Safari. If a picture changes, push it first, then update the commit in its address. -->
# Flood Review Desk

## Created by [Luca Barbieri](https://github.com/lucabrbi)

**© 2026 Luca Barbieri. You may use this only if you credit me clearly, on screen. [See the terms](#credit-is-required).**

**Follow a flood recommendation to its latest public evidence, then print a one-page committee brief with exact page references.**

## [Open the live demo](https://lucabrbi.github.io/flood-review-desk/)

<a href="https://lucabrbi.github.io/flood-review-desk/"><picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/story.jpg">
  <img alt="A 27-second film of the story. Rain falls on a 3D model of Kensington and Chelsea as the gauge reading climbs every 15 minutes. Columns rise on 49 flooded streets. Four different property counts appear on a flood gauge. Then 21 lines grow from 2021 to 2026, and two of them stop at June 2022." src="https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/story.webp">
</picture></a>

Council documents give four different numbers of properties for the 12 July 2021 flood in Kensington and Chelsea: at least 340, over 500, over 600 and 785. They do not all measure the same thing, and they sit in four different places.

This tool helps a scrutiny officer find the page behind a claim, see how long ago each recommendation was last mentioned, and turn a gap into a question for committee. It covers two boroughs, with 35 follow-ups and 122 quoted passages.

> This is an independent demo built from public documents. It is not a council service. No council officer has tested it yet, and it makes no claim about time saved.

## Try it

**[Open it in your browser](https://lucabrbi.github.io/flood-review-desk/)**, on a computer or a phone. GitHub hosts that page, so GitHub can see that you visited. Your notes stay in your browser.

To use it offline, download [flood-review-desk.html](flood-review-desk.html) and double-click it. That one file is the whole tool. It needs no account, installation or internet connection, and it sends nothing anywhere.

**Start with The story.** Scroll, or press play, and it takes you through the storm, the flooded streets and the documents that followed. The rain on screen follows real gauge readings.

Then try the desk itself:

1. Choose **Kensington and Chelsea**, then **See the 21 follow-ups**, then **Flood forecasting and who gets the alerts**.
2. Choose the February 2025 entry about three occasions. The page beside it moves to the passage on page 8.
3. Edit the question and choose **Save question**.
4. Choose **Open the brief**, then **Print or save as PDF**. See a [printed example](docs/sample-brief.pdf).

[![One follow-up: evidence on the left, the passage on its page in the middle, the officer's question on the right](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/evidence.jpg)](docs/images/evidence.jpg)

The dark side is the evidence, which cannot be edited. The white side is what the officer writes.

[![The opening screen for Kensington and Chelsea: a relief model of the borough with a column on each flooded street, beside a flood gauge marked with four different published property counts](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/opening.jpg)](docs/images/opening.jpg)

## What it does

- **Two boroughs.** Westminster flooded on 12 July and again on 25 July 2021. The tool keeps the two dates apart.
- **Search.** Press `/` to search every quote, topic and organisation in both boroughs, and every street with five or more flooded properties.
- **Committee pack.** Tick the follow-ups you want. You get a contents list, then one A4 page for each.
- **Question check.** It points out a figure that is not in the evidence, wording that goes further than the sources, and personal details. It gives advice and never blocks a save.
- **Copying.** Copy a quote with its source, or a whole brief as plain text for an email or a paper.
- **Side by side.** Compare what each council last said on the same topic. It is not a ranking.
- **Open data.** The evidence is also in [three plain spreadsheets](data/open/README.md), so you can use it without the tool.

[![The opening screen for Westminster, with the counts for 12 July and 25 July 2021 grouped separately](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/westminster.jpg)](docs/images/westminster.jpg)

[![The contents page of a committee pack, listing each question, who was asked to act and the months since the latest source](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/pack.jpg)](docs/images/pack.jpg)

## What it found

| Finding | Where it comes from |
|---|---|
| Four published property counts in Kensington and Chelsea, measured in different ways | Four documents, linked from the first screen |
| The 2025 review recommended setting out how flood alerts are shared more widely. The 2026 review says the new flood plan was adopted, but not whether it covers this. | Annual reviews, February 2025 page 9 and February 2026 page 3 |
| No later public update found on Thames Water sharing its sewer forecasts, 54 months after the recommendation | Kensington and Chelsea flood investigation, June 2022, PDF page 7 |
| The Holland Park gauge caught 16.0 mm between 15:00 and 16:30 on 12 July. Radar showed 60.0 mm in the same place. | The same investigation, PDF page 50 |
| Westminster's street table gives a total of 254 flooded properties. By our count, its rows add up to 261. | Westminster flood investigation, November 2022, Table 2, pages 15 to 19 |
| One Westminster page says drainage work in Carlton Vale is due in summer 2027. Another says building should begin in autumn 2027. | Two council web pages, both read on 29 December 2026 |

[![Rain recorded every 15 minutes at Holland Park and Putney Heath on 12 July 2021, with the higher radar figure drawn over the Holland Park reading](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@852c49c5ac4979fe4c4434341581d6efeaf5de89/docs/images/rain.jpg)](docs/images/rain.jpg)

A gap means we found nothing later in the sources reviewed up to 29 December 2026. It does not mean nothing was done.

**What we could not review:**
- Kensington and Chelsea: the minutes of the 23 November 2026 meeting, which were not yet online, and the new flood plan itself.
- Westminster: scrutiny committee papers, which our tools could not open.

## Rules built into the evidence

- The file will not build if a claim lacks a quote, a page or a source. Web pages are marked as having no page number.
- Nothing is recorded as closed unless a source says so in words. Three committee requests are, and each says what the closure covers. No recommendation is.
- Every number on a gauge must appear in the quote behind it.
- Streets with fewer than five flooded properties are counted but not named.
- Officer notes are stored apart from the evidence, and every save is kept as a version.

## Add your borough

You can add a borough without writing code. One command makes a starter file:

```
node tools/new-borough.mjs CMD "Camden" 2021-07-12
```

The build then lists every gap, and refuses the file until each statement has a quote and a source. See [how to add a borough](docs/add-a-borough.md).

Know a document we missed? [Send the link and the page](https://github.com/lucabrbi/flood-review-desk/issues/new?template=later-source.yml). A page number is the most useful thing you can give. [More ways to help](CONTRIBUTING.md).

## How it is made

Plain HTML, CSS and JavaScript, with no libraries. The relief model is drawn with WebGL from the Environment Agency's 2-metre ground survey, with OpenStreetMap streets laid over it. Browsers without WebGL show a flat map. The film above was recorded from the tool itself, frame by frame. The page sketches use the real position of the text on each cited page, without copying the words.

The map shows ground height, drawn 14 times taller. A column's height is a number of properties, not a depth of water, and it stands in the middle of the street. **The map does not show flood extent or flood risk.**

| Task | Command |
|---|---|
| Rebuild after editing `data/` or `src/` | `node build.mjs` |
| Test the evidence rules, search, question check, spreadsheets and versions | `npm test` |
| Test it in a real browser, offline | `npm run check:browser` (needs Google Chrome) |
| Check that the PDFs have not changed and each quote is still on its page | `bash tools/check-sources.sh` (Mac, online) |
| Record the film again | `node tools/make-film.mjs` (needs Google Chrome) |
| Download the rain readings again and check them against the investigation | `node tools/rainfall.mjs` (online) |

You need Node 22 or later. There is nothing to install.

- `data/rbkc.json` and `data/westminster.json`: the evidence
- `data/streets-*.json` and `data/rainfall.json`: street counts and rain gauge readings
- `data/open/`: the evidence as spreadsheets, written by the build
- `data/page-layouts.json` and `data/relief-*.json`: page layouts and ground heights, made by the scripts in `tools/`
- `src/`: the interface, the story, shared logic and relief model
- [docs/for-councils.md](docs/for-councils.md): data, security, accessibility and what a trial would involve

## Credit is required

You may use, change and share this work, including commercially. In return, you must credit me where people will see it.

**If you use the code or design**, your version must show this each time it opens, at least as prominently as any other name on it:

> Flood Review Desk, created by Luca Barbieri
> © 2026 Luca Barbieri
> https://github.com/lucabrbi

**If you use the evidence records or writing**, put this next to them and say what you changed:

> Evidence records by Luca Barbieri, https://github.com/lucabrbi, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

A credit hidden in a source file or small print is not enough. If you break these terms, your licence ends unless you put it right within 30 days of finding out. After that, using my work infringes my copyright, and I can ask for it to be taken down.

| What | Licence |
|---|---|
| Code and design | [Common Public Attribution License 1.0](LICENSE). If you share a changed version or run it for others, you must also share the source code. |
| `data/rbkc.json`, `data/westminster.json`, `data/streets-*.json`, `data/open/`, `docs/`, pictures and this README | [Creative Commons Attribution 4.0](LICENSES/CC-BY-4.0.txt) |

The question, notes and brief you write with the tool are yours. This summary is here to help. The licence texts are what count.

## Other people's work

These parts are not mine, and my terms do not cover them.

- Streets, water and borough boundary, including the copies in `data/relief-*.json` and the street positions in `data/streets-*.json`: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence.
- Ground height: © Environment Agency copyright and/or database right 2015. All rights reserved. Supplied through [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- Rain gauge readings in `data/rainfall.json`: Environment Agency [Hydrology service](https://environment.data.gov.uk/hydrology/), used under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- Short quotes and street counts come from documents published by the Royal Borough of Kensington and Chelsea and Westminster City Council, and are cited to the page. One quote comes from the National Flood Forum's website.

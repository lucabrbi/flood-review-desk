<!-- Pictures use a CDN address so that GitHub serves them from its picture cache. Plain relative paths go through raw.githubusercontent.com, which often fails in Safari. If a picture changes, push it first, then update the commit in its address. -->
# Flood Review Desk

## Created by [Luca Barbieri](https://github.com/lucabrbi)

**© 2026 Luca Barbieri. You may use this only if you credit me clearly, on screen. [See the terms](#credit-is-required).**

**Follow a flood recommendation to its latest public evidence, then print a one-page committee brief with exact page references.**

[![The opening screen: the borough's ground as a relief model, with four different published property counts marked on a flood gauge](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@d4ae5fa4a4d54f3464020a2646cdac7edab45caa/docs/images/opening.jpg)](docs/images/opening.jpg)

Council documents give four different numbers of properties for the 12 July 2021 flood in Kensington and Chelsea: at least 340, over 500, over 600 and 785. They do not all measure the same thing, and they sit in four different places.

This tool helps a scrutiny officer find the page behind a claim, see how long ago each recommendation was last mentioned, and turn a gap into a question for committee.

> This is an independent demo built from public documents. It is not a council service. No council officer has tested it yet, and it makes no claim about time saved.

## Try it

Download [flood-review-desk.html](flood-review-desk.html) and double-click it. That one file is the whole tool. It needs no account, installation or internet connection, and it sends nothing anywhere.

1. Choose **See the seven follow-ups**, then **Flood forecasting and who gets the alerts**.
2. Choose the February 2025 entry about three occasions. The page beside it moves to the passage on page 8.
3. Edit the question and choose **Save question**.
4. Choose **Open the brief**, then **Print or save as PDF**. See a [printed example](docs/sample-brief.pdf).

[![One recommendation: evidence on the left, the passage on its page in the middle, the officer's question on the right](https://cdn.jsdelivr.net/gh/lucabrbi/flood-review-desk@d4ae5fa4a4d54f3464020a2646cdac7edab45caa/docs/images/evidence.jpg)](docs/images/evidence.jpg)

The dark side is the evidence, which cannot be edited. The white side is what the officer writes.

## What it found in this case

| Finding | Where it comes from |
|---|---|
| Four published property counts, measured in different ways | Four documents, linked from the first screen |
| The 2025 review recommended setting out how flood alerts are shared more widely. The 2026 review says the new flood plan was adopted, but not whether it covers this. | Annual reviews, February 2025 page 9 and February 2026 page 3 |
| No later public update found on Thames Water sharing its sewer forecasts, 54 months after the recommendation | Flood investigation, June 2022, PDF page 7 |

A gap means we found nothing later in the sources reviewed up to 28 December 2026. It does not mean nothing was done. Environment Select Committee papers after 24 November 2025, and the flood plan itself, were not reviewed.

## Rules built into the evidence

- The file will not build if a claim lacks a quote, a page or a source. Web pages are marked as having no page number.
- Nothing is recorded as closed unless a source says so in words.
- Every number on the first screen must appear in the quote behind it.
- Officer notes are stored apart from the evidence, and every save is kept as a version.

## How it is made

Plain HTML, CSS and JavaScript, with no libraries. The relief model is drawn with WebGL from the Environment Agency's 2-metre ground survey, with OpenStreetMap streets laid over it. Browsers without WebGL show a flat map. The page sketches use the real position of the text on each cited page, without copying the words.

The map shows ground height, drawn 14 times taller. **It does not show flood extent or flood risk.**

| Task | Command |
|---|---|
| Rebuild after editing `data/` or `src/` | `node build.mjs` |
| Test the evidence rules, CSV and versions | `npm test` |
| Test it in a real browser, offline | `npm run check:browser` (needs Google Chrome) |
| Check that the PDFs have not changed and each quote is still on its page | `bash tools/check-sources.sh` (Mac, online) |

You need Node 22 or later. There is nothing to install.

- `data/records.json`: the evidence
- `data/page-layouts.json` and `data/relief.json`: page layouts and ground heights, made by the scripts in `tools/`
- `src/`: the interface, shared logic and relief model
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
| `data/records.json`, `docs/`, pictures and this README | [Creative Commons Attribution 4.0](LICENSES/CC-BY-4.0.txt) |

The question, notes and brief you write with the tool are yours. This summary is here to help. The licence texts are what count.

## Other people's work

These parts are not mine, and my terms do not cover them.

- Streets, water and borough boundary, including the copy in `data/relief.json`: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence.
- Ground height: © Environment Agency copyright and/or database right 2015. All rights reserved. Supplied through [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
- Short quotes come from documents published by the Royal Borough of Kensington and Chelsea, and are cited to the page.

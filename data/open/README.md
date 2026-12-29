# The evidence as spreadsheets

Created by [Luca Barbieri](https://github.com/lucabrbi). These three files hold the same records as the tool. `node build.mjs` writes them, so edit the JSON files in `data/` and not these.

| File | One row is | Use it to |
|---|---|---|
| [follow-ups.csv](follow-ups.csv) | One follow-up | Sort by how long ago each one was last mentioned |
| [evidence.csv](evidence.csv) | One quoted passage | Find the document, page and link behind a statement |
| [flooded-streets.csv](flooded-streets.csv) | One street | See how many properties each council's own table reports |

**Before you use them:**
- `months_since_latest_source` counts from the newest source we found to the cut-off date. It does not show that nothing was done.
- Streets with fewer than five flooded properties are left out, so that no home stands out. A missing street may also mean that nobody reported it.
- The two councils collected their street counts in different ways, so do not rank one against the other.

**Credit is required.** Put this next to anything you make with the records, and say what you changed:

> Evidence records by Luca Barbieri, https://github.com/lucabrbi, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The quotes and street counts come from the councils' own documents, which stay theirs.

# Help improve Flood Review Desk

Created and maintained by [Luca Barbieri](https://github.com/lucabrbi).

You do not need to write code. The most useful thing you can send is a page number.

## Send a later source

If you know a public document that says more about one of the follow-ups, [send the link and the page](https://github.com/lucabrbi/flood-review-desk/issues/new?template=later-source.yml). A gap in the tool only means that we did not find anything later.

## Report a mistake

[Tell us which statement is wrong](https://github.com/lucabrbi/flood-review-desk/issues/new?template=mistake.yml), and what the document says instead.

## Add your borough

One command makes a starter file. The build then lists what is missing until every statement has a quote and a source. Follow [Add a borough](docs/add-a-borough.md).

## Rules for evidence

1. **Use public documents only.** Do not send anything marked confidential, even if you found it online.
2. **Quote fewer than 15 words**, exactly as printed, with the page number.
3. **Say what the source says and no more.** "No later update found" is fine. "Nothing was done" is not, unless a source says it.
4. **Mark something closed only when a source does,** in words.
5. **Leave people out.** No names of residents, no addresses, and no street with fewer than five flooded properties.

## Change the code

There is nothing to install. You need Node 22 or later.

1. Edit the files in `src/`, `data/` or `tools/`. Do not edit `flood-review-desk.html` or `data/open/`, because the build writes them.
2. Run `node build.mjs`, then `npm test`.
3. If you changed what people see, run `npm run check:browser`. It needs Google Chrome.
4. Commit the rebuilt files with your change. The check on GitHub fails if they do not match.

Please keep it free of libraries, and working offline from one file.

## Credit

By sending a change you agree that it can be shared under this project's licences: [CPAL 1.0](LICENSE) for code, and [CC BY 4.0](LICENSES/CC-BY-4.0.txt) for evidence and writing. The credit to Luca Barbieri stays on screen. Add your own name to the records you write.

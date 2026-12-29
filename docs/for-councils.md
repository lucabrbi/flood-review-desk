# For councils

What an officer, an IT team or an information governance team would want to know before trying Flood Review Desk.

**Created by [Luca Barbieri](https://github.com/lucabrbi).** © 2026. Free to use if the credit stays visible on screen. Briefs and notes that officers write with it belong to them.

**Status:** working demo. No council has tested, approved or endorsed it.

## What it does

It takes an officer from a flood investigation recommendation to later evidence, a question, and a one-page A4 brief. Several briefs can print together as a committee pack. It covers Kensington and Chelsea and Westminster, and [other boroughs can be added](add-a-borough.md). It also exports a CSV whose first six columns match the action tracker in the Environment Select Committee's [November 2025 papers](https://rbkc.moderngov.co.uk/committees/documents/g4118/Public%20reports%20pack%2024th-Nov-2025%2018.30%20Environment%20Select%20Committee.pdf?T=10#page=11). Eleven more columns hold the source passages, links and officer notes. The same evidence is in [three plain spreadsheets](../data/open/README.md).

It does not replace committee software, judge whether a recommendation was met, or show flood risk.

## Data and security

- It is one HTML file. It makes no network requests. There is also a [public copy](https://lucabrbi.github.io/flood-review-desk/) on GitHub Pages. GitHub can see who visits that page, so use the downloaded file for real work.
- Links to council documents open only when someone chooses them.
- Notes are saved in the browser on that computer. They are not encrypted, and anyone using the same browser profile could read them.
- It holds no personal information by design. The notes box asks officers to leave it out, but cannot stop someone typing it.
- A check warns when a question or note looks like it holds an email address, phone number, full postcode or home address. It cannot catch everything.
- Streets with fewer than five flooded properties are not named, so that no home stands out.
- There is no login, shared access or audit log. A shared version would need all three, plus the council's own security review.

## Accessibility

What we checked, in Google Chrome on a Mac:

- An automated scan with axe-core 4.10.2 found no problems on nine screens, at desktop and phone width.
- The main path works with a keyboard alone.
- Pages do not scroll sideways from 320 to 1440 pixels wide.
- Movement is switched off for people who ask their device to reduce it.

We also opened the main screens in Safari's engine on a Mac and saw no errors.

What we have not checked: a screen reader, Safari with a keyboard, other browsers, Windows, or a full audit against the Web Content Accessibility Guidelines. An automated scan finds only some problems.

Public sector websites and apps have [accessibility requirements](https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps), so a live version would need a full audit.

## What a trial would involve

At least two people who prepare committee papers would each write two briefs: one with the PDFs and tracker they use now, and one with this tool. We would swap the order between them and compare the time taken and whether each page reference was right.

We would stop if a brief claimed something was closed when no source said so, or if people preferred the spreadsheet. A better spreadsheet may be enough, and the CSV export lets officers test that too.

Two people could not prove a time saving. They could show whether a longer trial is worth running.

## Keeping it up to date

Someone needs to check each record again when a new annual review or committee paper comes out. We have not yet timed this.

## Law and guidance

**Legal duties**
- Councils that lead on local flood risk must investigate floods to the extent they consider necessary or appropriate, and publish the results: [Flood and Water Management Act 2010, section 19](https://www.legislation.gov.uk/ukpga/2010/29/section/19).
- Scrutiny arrangements must cover flood risk management, and risk management authorities must comply with a scrutiny committee's request for information or a response: [Local Government Act 2000, section 9FH](https://www.legislation.gov.uk/ukpga/2000/22/section/9FH). Check the current text, because the site lists changes not yet applied.

**Official guidance**
- Defra says lead local flood authorities should periodically review progress on recommendations, and gives every six months as an example: [tracking progress](https://www.gov.uk/government/publications/investigating-a-flood-guidance-for-lead-local-flood-authorities/investigating-a-flood-guidance-for-lead-local-flood-authorities#tracking-progress).

**Our recommendation**
- Get the council's approval before an officer enters real notes, and agree who owns the records.

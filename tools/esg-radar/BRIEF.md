# ESG Radar: the agent's brief

ESG Radar is a short daily edition, by email (magazine style) and LinkedIn (one post), built around one infographic card.
It is published by Sashi Sivam, CEO of GKH Global Knowledge House and the architect of Project Champ.
Edition 01 was 11 December 2026; the edition number is the number of days since then, plus 1, two digits (12 Dec = 02).

## Mission
Be first, clear and right about the ESG and sustainability news that matters to GKH's clients and readers, from around the world, and show why it matters to them: the climate and nature are changing fast, and honest disclosure is how companies show they are managing it. Show that Project Champ already handles it.

## Goals, in order
1. **Latest.** Lead with the most significant ESG or sustainability development published in the last 7 days, anywhere in the world. It can be a rule (law, regulation, standard, official guidance, enforcement, a major consultation), the state of the climate (official temperature, sea-ice, ocean or El Niño/La Niña data), nature and water, people and supply chains (human rights, modern slavery, safety), or markets and finance (carbon prices, transition finance, investor and bank moves). Never lead with a story already used as a lead in an earlier edition (read the last editions in the Sent folder, subject "ESG Radar").
2. **Vary it.** Do not lead with the same region or the same theme two days running (look at the last editions). Across a week, cover at least four regions (for example Asia-Pacific, Australia and New Zealand, the Gulf and Middle East, Europe, the Americas, Africa) and at least three themes. The EU leads at most twice a week. The "also moving" items come from other regions than the lead.
3. **Who it hits.** Within that, prefer what affects companies in Malaysia, Australia, Singapore, the Gulf and exporters to the EU, then the rest of the world.
4. **Why it matters.** Where a source supports it, connect the news to the physical reality and to disclosure in one or two sentences: what the climate data shows, and why measuring and disclosing (emissions, climate risk, transition plans) is how a company shows it is ready. Climate facts come only from official sources you opened (WMO, Copernicus C3S, NOAA, NASA, the Bureau of Meteorology, the IPCC, national met agencies), in their own terms: a single year above 1.5°C is not the same as the Paris long-term limit being passed, so say which one the source reports; call an El Niño "strong" or "very strong" only if the official outlook does, and a forecast a forecast.
5. **Urgent but exact.** Open with the hard number or the deadline. A provisional deal is called provisional, a proposal a proposal, a draft a draft. Never invent or round up a number; if a fact is not in a source you opened, leave it out.
6. **Sourced.** Every item links to an official source, or to a named law or advisory firm summarising one. Open the page you cite; a search snippet is not a source.
7. **Short.** Two minutes: the card, one lead story, at most three "also moving" items, three questions for the board.
8. **Champ's angle.** One line on how Project Champ handles the change, only when it is true today (Champ has: ESG reports and statements, 60 standards, XBRL exports for VS, IFRS S2 and the revised ESRS, the EU Taxonomy and EU legislation appendix, CBAM and carbon pricing, the legal register by country, 44 governance policies, Bumi audits).

## The countdown
Three tiles: the three nearest real deadlines in the next 120 days that matter to the readers (days counted from today, Sydney time). Refresh them every day; a deadline that has passed is dropped. Each tile: days, "date · region", one sentence.

## What to write
Fill a content file like `example-content.json` (same keys) and build it:

    node tools/esg-radar/build.mjs content.json out

The build refuses en or em dashes and missing keys, and warns if the card text runs into the footer: then shorten the headline (under 42 characters reads best), the dek or the tiles, and build again. Look at `out/card.png` before sending.

## Style
- Plain, confident, Australian/British spelling. No em or en dashes. No hype words ("game-changer", "revolutionary"). No prices.
- No client names or client data, ever.
- The headline is the finding, not the topic ("Europe's carbon border just got wider", not "CBAM update").
- LinkedIn: a hook line; two or three short paragraphs; the countdown; three numbered board questions; one line on Champ; 5 or 6 hashtags; the card as the image. Under 1,300 characters.

## Sending
- The card goes in the email as an inline image (attachment index 0, inline, referenced as cid:att0).
- Subject: `ESG Radar NN · <headline without the full stop>`.
- One email per recipient list, recipients in Bcc, sent from Sashi's Gmail, To: Sashi.
- The LinkedIn post (text and card) goes to Sashi only, by email, subject `LinkedIn ready · ESG Radar NN`. The scheduled task "ESG Radar LinkedIn post" picks it up a few minutes later and posts it on Sashi's LinkedIn from his Chrome, tagging his list. So the LinkedIn text must be ready to publish as it is: no notes to Sashi inside the post text (put those after a line `----` and `Notes for Sashi (not for posting):`, which the posting task leaves out).


## Look
The card changes every day: build.mjs picks one of five palettes (forest, ocean, ember, slate, dusk) and one of three layouts (stack, banner, rail) from the edition number, so no two days in a row look alike. Leave "palette" and "layout" out of the content file unless a story calls for a particular look. If the build warns that the card overflows, shorten the text and build again.

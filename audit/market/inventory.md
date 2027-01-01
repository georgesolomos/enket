# Residential inventory · 31 December 2026

**A listed option still needs an address and an access check.** In 2113,
compare the offers for the distributor on the bill. In Broome, check town
supply before using A2. On an embedded network, check the seller, connection,
and right to switch. A failed collection or missing review cannot show that the
incumbent is the only choice.

For later price checks and household inputs, see the
[market comparison](README.md).

## Private replay

From the repository root, check the
[AER directory](https://www.aer.gov.au/documents/consumer-data-right-energy-retailer-base-uris-and-cdr-brands)
up to the change log against [the paths](../discovery/endpoints.txt).
Investigate any difference before collection. Use Node 26 via mise. For a new
pass run `mise exec -- node audit/market/collect.mjs market-NEW` with a fresh
identifier.

The collector writes a private [processing report](processing.md) after
the capture. Pass the previous report path after the fresh identifier
for [new calculation gaps](processing.md#when-to-update-the-engine).
If processing fails after collection, keep the capture intact and
replay it offline once the problem is resolved.

This makes thousands of public requests, independent of visits. Six readers
share one writer in a new ignored directory. Never write into a prior run. Keep
event metadata, bytes, independent checks, and review material private. A fresh
checkout cannot reproduce the dated observations.

Run `mise exec -- node audit/market/replay.mjs market-dec31` offline on this
Mac. The [collector](collect.mjs) uses the
[archive's pagination checks](../../src/ingest/snapshot.ts) before any detail
selection. The [replay](replay.mjs) verifies request versions, bytes, and
[every raw listing field](inventory.ts) before using trimmed names.

Keep failed endpoints unknown, retain failed details in the listing
denominator, and investigate any discrepancies before using the result. Never
infer a withdrawal from an interrupted run.
[Portable cases](../../test/integration/audit/market.test.ts) cover duplicate
and business pages, an opaque identifier, a changed brand or location,
inclusive starts, exclusive ends, and exclusions.

## Feed reconciliation

Compared at the end of collection, **2026-12-31 12:32:13.454 UTC**. The January
directory PDF matched the earlier capture byte for byte. All 76 endpoints
completed. Between 12:28:26 and 12:32:13 UTC all 11,752 requests succeeded on
the first transport attempt. Red Energy repeated an ID during pagination.
Restarted at 950 instead of 1,000 and discarded the first set for counting. No
missing directory endpoint or unresolved pagination failure. No inference about
sellers outside the directory.

- Of 19,430 electricity listings, 7,766 business records were out of scope. All
  **11,664 residential revisions** matched v3 details. 829 had ended, none were
  future, and **10,835** were in date from 37 endpoints. Market 8,671, standing
  2,135, and regulated 29. Count once by endpoint, full opaque ID, and update.
  No wholesale, battery, or limited-access filter.
- Count each included postcode once after exclusions. No current exclusion
  removed an included code. **2,221 postcodes**, including 424 shared, gave
  **2,981 postcode and distributor combinations** and **2,851,437 revision and
  supply combinations**. The three Essential labels overlap. Confirm the exact
  area, town, clock, and direct supply. Never choose a neighbour from a
  postcode alone.
- Independently read the raw pages, totals, and details in Python, checked
  hashes, compared each raw page by ID with both earlier 31 December passes,
  and formed sets of revision triples for each supply. No change. Kept the
  independent route digests and scripts under `.enket/p13a/`. The earlier 121,
  23, and 68 detail files in the three stores matched their fresh bytes, with
  overlap. Against 29 December, ten Victorian GloBird IDs disappeared, none
  were added, and twelve changed only update and end. No successor established.
  See the
  [exact classes and networks](../national/20261231-sources.md#live-feed).
- Of the current listings, 9,605 have no stated end. Recheck twelve GloBird
  ends at **1 January 00:00 UTC**, including the ten absences and any same-ID
  changes. Next are 40 EnergyAustralia on 11 January at 00:00, 80 Red on 13
  January at 00:00, and 22 and 44 Alinta at 13 January 13:00 and 14 January
  00:00 UTC. Another 579 end across 29 June to 1 July, 413 on 30–31 July, 20 on
  18 November 2027, and 20 on 30 June 2028 UTC. Preserve exact timestamps. A
  scheduled end cannot establish withdrawal, renewal, or a regulatory
  extension.

## Other supply

The following ledger counts **base tariff families**, with distinct variants,
overlays, and omissions shown separately. It cannot measure all addresses, all
private contracts, or statewide availability. For each family without a scoped
national row, all four homes stop at the review or location requirement. Keep
these failures outside the feed counts. The
[original manual reviews](../regional/tariffs.md#wa-review) remain limited to
five schedules at three localities. No new selection.

**Western Power · SWIS** — Perth 6000 A1 and Midday Saver.

EV Add On and invitation-only Community Battery lack projections. EV Home,
Smart Home, SmartPower SM1, and hot water B1 are existing-only. K1 is mixed
use.

**Horizon · town** — Broome 6725 A2 with town confirmation.

MyPower is closed across six capacity options. Check existing contracts. K2 is
mixed use.

**Horizon · remote** — No comparison.

Missing options include Community Residential prepaid or postpaid, Community for qualifying staff or
employed residents, and unmetered subscription with four occupancy and cooling
combinations. Check Schedule 1A and the service provider.

**Power and Water · main NT systems** — Darwin City 0800 Jacana Standard and
Time of Use.

Jacana prepayment and Rimfire Standard Anytime lack projections. Rimfire timed
is existing-only. No wider town mapping.

**Power and Water · remote** — No comparison.

Standard and prepayment require separate site, seller, and metering checks,
including Jabiru, Alyangula, and Nhulunbuy. Confirm IES supply independently.

**WA.** The
[July schedule](https://www.synergy.net.au/-/media/Files/PDF-Library/Standard_Electricity_Prices_Charges_brochure.pdf)
still matched the earlier bytes. Checked pages 2–10,
[Midday Saver](https://www.synergy.net.au/Your-home/Energy-plans/Midday-Saver),
and
[EV requirements](https://www.synergy.net.au/Your-home/Energy-plans/Electric-Vehicle-Add-On).

Check AMI, costs, vehicle registration, and four bands. A community battery
invitation changes the first 4 kWh overnight and adds a daily fee. Battery
Rewards requires separate VPP and device eligibility.
[Horizon pricing](https://www.horizonpower.com.au/utilities/pricing/) and
[MyPower status](https://happ.prod-cms12.horizonpower.com.au/help-support/bills-and-payments/How-do-I-manage-my-MyPower-account/)
were readable via web search, with HTTP 403 on direct pricing collection.

Keep durable capture open. Check town-specific Sunshine Saver and Community
Solar Saver, DEBS, Buyback Bonus, and Community Wave separately. No automatic
stored sale or stacking.

**NT.** The
[regulator's retail review](https://utilicom.nt.gov.au/__data/assets/pdf_file/0007/1593295/2024-25-nterr.pdf)
identifies two active main-system retailers in 2024–25. Checked both directly.
[Jacana](https://jacanaenergy.com.au/residential/pricing) still shows the two
schedules, smart meter requirement, and
[164 kWh per day billing-period average](https://treasury.nt.gov.au/dtf/economic-group/electricity-pricing-reforms).

Multipurpose moved to Standard. Prepayment's displayed ex-GST amount still
fails the inclusive check. Keep the
[order and class 3a conditions](../national/20261231-sources.md#supplementary-supply).
Treasury, the order, and
[remote tariffs](https://www.powerwater.com.au/pricing) returned direct 403s.
Used the earlier same-day order review and web text where available.

The
[Rimfire 2026–27 sheet](https://rimfireenergy.com.au/wp-content/uploads/2026/09/2026-27-Energy-Pricing-Sheet.pdf)
page 2 limits timed rates to existing customers despite the
[general FAQ](https://rimfireenergy.com.au/faq/). Its anytime base matches
Jacana's listed daily and energy charges.

Check pay-on-time conditions, solar installation, promotional duration, and
peak eligibility before assuming a tie.
[Switch to Save](https://rimfireenergy.com.au/switch-to-save/) specifies signup
before 31 December 2026 despite continuing promotion. Withhold new access and
check successors at the January pass.

**Incomplete coverage.** Check
[King and Flinders Islands Tariff 51](https://www.momentumenergy.com.au/docs/default-source/default-document-library/bsi-electricity-tariffs.pdf)
from 1 September separately from TasNetworks.
[Lord Howe domestic supply](https://www.lhib.nsw.gov.au/infrastructure/electricity)
and [Norfolk Island](https://www.nirc.gov.au/Infrastructure/Electricity-System)
need local tariffs and metering. No verified route for these, Indian Ocean
territories, other isolated systems, private Pilbara networks, or embedded
sellers outside the listing frame. No postcode inference or zero price. Obtain
current schedules and an independent address crosswalk before claiming
completeness.

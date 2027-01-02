# Can I still pick the same plan in January?

**1 January 2027 UTC · private P13e check from `4cdc6ab`.** A family
looking for ZEROHERO should check the offer ID again. The name returned
in Victoria with different IDs. A similar name cannot carry over a
review of battery control, a credit, or a saved choice. New listings
remain available for inspection only. Preserve the
[December evidence](prices.md) for comparison.

**All 11,936 paired comparisons agreed outside the unpriced list.**
For each of 2,984 supplies, we ran the four ownership combinations
with the same postcode, confirmed network, and decision time on both
editions. Prices, holds, routines, and picks matched. The replay checks
the effect of the refresh. The [independent price study](prices.md)
uses its own household assumptions. Neither can tell us how a newly
listed offer would rank without reviewed terms.

## What changed overnight?

Compared the [AER directory](https://www.aer.gov.au/documents/consumer-data-right-energy-retailer-base-uris-and-cdr-brands)
with the [31 December capture](inventory.md#feed-reconciliation).
Identical PDF. All 76 electricity endpoints completed. Red Energy repeated
an ID again, so discard its first pages and use the restart at 950.
Compare by endpoint and full ID across customer classes before checking
last update, dates, geography, and detail bytes.

- **GloBird** — All twelve [scheduled ends](../national/20261231-sources.md#live-feed)
  fell at 00:00 UTC. All twelve IDs disappeared. The ten missing
  Victorian IDs from 29 December remain absent. Ten new Victorian
  market IDs start at 13:00 UTC on 31 December and ten other market
  IDs at 00:00 UTC on 1 January. One pair per network, including
  Energex, which previously had two pairs. The new
  [SA general detail](https://cdr.energymadeeasy.gov.au/globird/cds-au/v1/energy/plans/GLO1231516MRE1%40EME)
  needs its own checks. Keep the [older exceptions](../../src/interpret/participation-reviews.ts)
  confined to their evidence.
- **Origin** — 53 One Big Switch market listings disappeared without a
  stated end, and 48 appeared. The 20 Victorian additions start at
  13:00 UTC on 31 December and the other 28 at 00:00 UTC on 1 January.
  Check channel access and moving or new customer restrictions.
  Absence alone establishes neither withdrawal nor an end to a contract.
- **Darwin** — The [Rimfire tariff sheet](https://rimfireenergy.com.au/wp-content/uploads/2026/09/2026-27-Energy-Pricing-Sheet.pdf)
  still matches December. Page 2 limits timed access to existing timed
  customers. The [promotion](https://rimfireenergy.com.au/switch-to-save/)
  still requires signup before 31 December 2026. No successor confirmed.
  Keep new access and discounts out of the comparison. This does not
  extend any regulated term.

### Did the cutoff change a pick?

With the December files loaded, check 23:59:59.999 UTC on 31 December
and exactly midnight. The twelve ends cover 2,750 postcode and offer
matches. At 5000, 2000, 2113, 4000, and 2311 on the affected networks,
only the expired listings disappeared. The four homes retained identical
results outside the list. See `.enket/p13e/cutoff.mjs` on the review Mac.
This tests an edit on an open comparison. A tab left untouched cannot
learn about new offers.

For a timed human review, start with 5000 on SA Power Networks.
Two GloBird IDs ended and three Origin IDs disappeared without an end.
Review the two new GloBird circuit variants and four new Origin IDs
individually. Do not assume a one-to-one replacement. On Energex the
six absent Origin IDs had no corresponding additions in this pass.

## What a failed update means

In the [invented price reset](../../examples/reset.ts), shift 6 kWh
from evening to midday. The [fixed day](../../src/national/strategy.ts)
then buys 8 kWh at midday, 2 kWh in the evening, and 4 kWh at night.
With $1 supply, 50¢ evening, and 30¢ night, increasing midday from
10¢ to 40¢ raises Timed from $4 to $6.40. Flat stays at $5.20
($1 plus 14 kWh at 30¢).
A failed download kept the original comparison available for an offline
edit after seven days. The verified retry changed the leader for all
four homes. The old Timed pin showed replacement and the retired star
showed withdrawal. These are daily purchases only.

Repeated the [two-store rehearsal](../../review/editions.md#rehearse-a-failed-update)
with both snapshot IDs and the complete report unchanged. Ran 99
[operator and recovery cases](../../test/national.md#national-updates)
and Node–Chromium parity. Disposable authority allowed a safe older
predecessor and rejected rollback that would lose a withdrawal.
An explicit new revision needs a new key and fresh review. A return
cannot remove a previous withdrawal notice. No real signing.

## Review load

Log active person-minutes privately per task, start and stop at each
interruption, and record the number decided and left open. Separate
reconciliation, term families, variants, disputes, reuse, approval,
and recovery. Count exact revisions once across postcodes. Compare
those counts with changed household outcomes before adding automation.
The 65 absences and 68 additions fall into two families.
Count reviews separately. No timed human pass or signing
session took place. Human minutes are unknown. Exclude collection,
waiting, automated checks, and engineering from any throughput estimate.

## Can we reproduce the change?

Use the [inventory procedure](inventory.md#private-replay) with
`market-dec31` and `market-jan01` separately. Check the latter event file
against SHA-256
`6199c957d55d12be295ac8e1dba567f9957ee965293e6558f398170dc27143d6`.
The January capture ran from 03:35:12.588 to 03:39:16.109 UTC.
11,755 requests, two with a second transport attempt. No final failures.
Of 19,433 listings, 7,766 business records were outside scope. Every
residential detail matched its listing. 829 had ended and 10,838 were
current. All 11,599 residential IDs in common retained identical listing
fields and detail bytes. No exact return among the 22 older GloBird IDs.

1. Use [regionalHouseholds](selection.mjs) for the baseline. In the
   ignored `.enket/p13e/` directory, `base.mjs` adds a private exercise
   label. `verify.py` reconstructs independent route sets from raw pages,
   excluding out-of-date offers and excluded postcodes. `refresh.py`
   checks the 9,450 reviewed feed rows against fresh hashes and scopes,
   then rebuilds the remaining listing groups with new observations.
   Preserve all original review clocks and pinned rows, including the
   five manual examples. No new review date or automatic cutoff.
2. In two fresh stores, [build, validate, and diff](../../review/editions.md#review-a-national-candidate)
   the two selections without activating either. `compare.mjs` produced
   snapshots starting `53aba42d` and `bc1bb567`, and report `5d5b58b4`.
   The two trees matched. `report.py` checked digests, attribution,
   projections, and the complete listing changes independently.
   All 15 feed files had new observations. No change in locations,
   site assumptions, reviewed rows, order, or notices. The first listed
   end moved to 11 January 00:00 UTC. The remaining
   [December end groups](inventory.md#feed-reconciliation) still match.
3. Use the same January instant for both sides. Check every set of
   endpoint, ID, and update triples against the independent route sets.
   Check household results separately from the unpriced list. Count
   2,851,730 current feed matches across 2,981 supplies at 2,221
   postcodes. Keep the three additional WA and NT supplies separate.
   After verifying both builds, stopped the duplicate serial comparison
   and ran `sweep.mjs` with arguments 0 through 5 for disjoint networks.
   Each pass uses [website defaults](../../site/comparison.ts) through
   [openRegion](../../src/national/compare.ts). `total.py` checked all
   six outputs, network names, supply counts, and match totals.
   All 2,910 assigned sites kept their regional demand, city, and clock.
   The 71 unpriced feed supplies gained no reviewed prices.

This is a quiet pass for reviewed prices. A published offer could still
beat the shortlist. The [returning offer test](../../src/ingest/edition.test.ts)
uses invented evidence to check the change report, retained withdrawal,
current plan, and star together. No fresh offer inherits a pin.

## Can a 5024 household see the reviewed estimate?

**2 January 2027 UTC · private operator exercise from `e6a11bc`.**
On a copy, the older `30b7fc4e` website showed both general Lumo Basic
plans as unpriced. In Chromium with 10 kW solar, 32 kWh usable storage,
Balanced, and no controlled load, the [operator procedure](processing.md#how-enket-picks-up-new-plans)
restored `1ce9cdc0` from fit-jan02. Restarted with `npm start` on an
isolated port and verified the returned pointer. Time of use showed
$332.84/year and single rate $340.87/year. The expanded time-of-use
offer said “No separate metering fee included. Check whether your installation costs extra.”
An extra fee could change the choice. See the [review](estimates.md#metering-notices).

Rebuilt from `.enket/remaining/baseline.json`, market-jan01, and
2027-01-02T04:16:00Z. Store, 18 ledgers, coverage, build log, losses,
and completion matched byte for byte. Repeated the calculation with
the TypeScript assessment. Its processing report adds the comparison
with the earlier report. No input or output of the active preview changed.

A second archive ending 04:30:43.815 UTC on 1 January
(`market-automatic-1798777839727`) contains the same 10,838 current IDs
and detail hashes. Replayed at 04:18 UTC on 2 January against the
configured starting edition `30b7fc4e`. The resulting `033e5413`
lost no priced scopes. One additional fee flag on unchanged bytes,
[ENGIE GreenPower](remaining.md#what-does-greenpower-add), was already
present in fit-jan02. The cheapest annual plan sets differ from
`30b7fc4e` in 2,710 supply and home cases. The difference predates
this download. Comparing with `8dc38cc5` or fit-jan02 gives zero
leader or lowest price changes. Every numbered ledger row excluding
the header matched fit-jan02, including partial amounts' status,
exclusions, and reasons. These are strict study results.

On the copy, the automatic collection step switched from fit-jan02
to `033e5413` without changing the starting selector. The server
returned that ID. The [portable tests](../../test/site/local.test.ts)
cover interrupted selection, missing records, corrupt objects, research
paths, and cleanup. No human review session took place. These are
engineering checks. No new price reset or public approval.

## Two-retailer practice test

**2 January 2027 UTC.** The owner accepted this exercise for now and
will [revisit the evidence](../../DECISIONS.md#catalogue-maintenance)
at the next real price change. Neither the January scheduled ends nor
the later quiet download establishes repricing.

Start with [the two schedules](../../examples/reset.ts), omit Retiring
and notices, and assign Timed and Flat to separate invented sellers.
Keep the same 14 kWh day for both. In the second edition keep Timed’s
40¢ midday rate and raise Flat’s daily charge from $1 to $1.20.
Recompute both source hashes from their respective rates, regenerate
keys with `keyInput`, rebuild each network, and open it at the reset
instant. In all four homes the appliance shift changed from Timed
($4 against $5.20) to Flat ($5.40 against $6.40). This checks a
daily choice. The separate worker recovery test uses the original
unchanged Flat charge. No real customer bill or review time follows
from these examples.

## Does the later download change a pick?

**2 January 2027 UTC · `ef768eb` · private.** Rebuilt `033e5413`
with the committed assessment from the 04:30:43.815 UTC capture
and checked the whole store, build, ledgers, processing report,
coverage, losses, and completion against the initial build. Identical.
Retained `.enket/p13e8/quiet/` outside preview selection. Its
`evidence.json` records the inputs, clocks, and rules. The private
`network-counts.csv` (SHA-256 starts `ec2fd9e6`) splits the strict study
by network, offer class, and home. Count each revision once per
matching supply. Include 2,851,730 feed matches and 2,506 supplementary
matches. No losses. The starting edition differences above affect
11 cases with both systems, 522 solar only, 2,177 neither, and none
with a battery alone. See `leaders.json` for the exact before and after
sets, including ties. A new review can change a pick even when the
price data stays the same.

The **website** comparison used the [06:00 UTC procedure](remaining.md#reproducing-the-comparison)
and `.enket/remaining/split/`. Expanded every group by postcode,
network, home, and circuit answer. All 23,872 combinations appeared
once. Every prior annual amount and annual, summer, and winter pick
matched. The [141 additional IDs](remaining.md#what-if-no-feed-in-tariff-is-listed)
gained exactly the recorded solar comparisons. The opening setting
is No. Each pair below counts annual estimates and usage-only results
on supplies, including repeated offers across postcodes.

| Home | No separate circuit | Separate circuit |
| --- | ---: | ---: |
| Both systems | 460,720 / 88,046 | 594,205 / 106,889 |
| Battery only | 442,478 / 81,533 | 575,079 / 102,539 |
| Solar only | 439,207 / 88,046 | 586,861 / 106,889 |
| Neither | 439,196 / 81,533 | 574,295 / 102,539 |

Keep `.enket/p13e8/split/` for the grouping and exact picks. The older
full-calendar helper returned unknown export income where the website
uses zero. Repeated the 365-day calculation using the same current
listed-year assumption with all dates dispatched. All 808 representative
seasonal charge and annual checks agreed. This checks date sampling,
not the retailer’s actual export entitlement or an independent reading
of all prices.

The private distribution inventory `.enket/p13e8/holds.ndjson`
(SHA-256 starts `5168c6f1`) ties 2,224 locations, 2,984 supplies,
10,838 feed revisions, and 20 manual identities to this snapshot and
the 18 verified network files. Included every shared postcode. The
largest network file was 2,815,246 bytes. All material remains private.
The actual attribution identifies the exercise, Energy Made Easy,
Victorian Energy Compare, and manual schedules. It does not settle
the [source-specific questions](../../review/release-readiness.md#independence-and-reuse).

### What still needs a person?

The owner chose [agent investigation](../../review/README.md#ask-an-agent-to-investigate).
This quiet pass checked one extra fee flag against the previous
GreenPower decision. No new household policy decision was needed for
that flag. No timed human review took place. Engineering and replay
time cannot supply that measurement.

Rechecked seven exact Sumo and ENGIE references at 5024, 2000, 2113,
and 2321. The plan and reference amounts agreed, including the two
$898.88 GreenPower estimates. In Chromium at desktop and phone widths,
checked Tango, ENGIE, Sumo, Flipped, and OVO, with offline circuit edits
and 320 px reflow. Updated the private walkthrough for the current
address privacy rule and Unpriced tab. OVO704478MRE25@EME at 2113
showed 3¢/kWh but withheld the total because its circuit price was
missing. The ten local submissions took 1,305–2,985 ms from final
submission to settled picks. This was a local spot check. No device
or hosting performance guarantee.

Advanced the comparison starting point on the isolated copy after
checking the running ID. Verified the archived previous selector.
Removed disposable builds and rechecked all 23 input and 23 output
hashes, both snapshots, and their network files from retained copies.
The 316 built website cases and worker parity passed, including offline
edits, failed updates, retries, privacy, and rollback. Real distribution,
backup staffing, and timed human effort remain unverified.

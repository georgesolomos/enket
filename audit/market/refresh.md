# Can I still pick the same plan in January?

**1 January 2027 UTC · private P13e check from `4cdc6ab`.** A family
looking for ZEROHERO should check the offer ID again. The name returned
in Victoria with different IDs. A similar name cannot carry over a
review of battery control, a credit, or a saved choice. New listings
remain available for inspection only. Keep the
[December preview](preview.md) and its evidence intact.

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

This is a quiet pass for reviewed prices. A published offer could still
beat the shortlist. The [returning offer test](../../src/ingest/edition.test.ts)
uses invented evidence to check the change report, retained withdrawal,
current plan, and star together. No fresh offer inherits a pin.

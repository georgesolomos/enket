# Pricing the remaining offers

Reviewed 2 January 2027 UTC against market-jan01. Preserve the
original CDR fields, dates, networks, and digests in the private
processing report. The [previous study](switching.md) records the
holds before the owner clarified how to treat these fees.

## What does GreenPower add?

In 2113 on Ausgrid with solar alone and general supply, Everyday
ENG1229676MRE1@EME stays at $846.76. The exact references for
ENG1229265MRE2@EME and ENG1229177MRE2@EME now give $898.88 each.
The difference is $52.122 before rounding. Each promises 100%
matching. [ENGIE](https://engie.com.au/extras) lists $1/week.
The owner accepts the daily 14.28¢ including GST in the contract.
Seven days round to the weekly charge. Include it once outside
usage and supply discounts on the 238 matching weekly revisions.
The 80 Victorian daily bundles retain the same charge. Keep optional
extras out. ENG1230837MRE1@EME lacks the tier and remains held.
See the [reader tests](../../src/ingest/conditions.test.ts).

## What does my hot water cost?

In 3061 on AusNet with a battery alone and controlled load, Flipped
FLI820027MR@VEC estimates $496.77 against $522.43 for RED816788MR@VEC.
Adding 10¢ a day to Flipped alone would reverse that $25.66 lead.
Check meter charges, overnight access, the 24 kWh midday limit, and
the June 2027 end. No referral credit included.

After the [individual sheet review](sheets.md), the owner approved
one daily supply charge when the tariff lists one and explicitly
prices one controlled circuit. Keep the warning beside the pick,
list, exact reference, and shortlist. A single resolved overnight
band from multiple source blocks is insufficient. Preserve explicit
fees, regulatory bundles, eligibility, and unrelated holds.
See [scope tests](../../src/ingest/circuit-sheets.test.ts).

From 918b1e2a to b15e8b00, all 81,787 combined records retained
scope. The separate 23,872 website cases retained all previous
annual prices. The new daily fee assumption covered 1,125 further
revisions. With a battery alone and controlled load, 784 Victorian
supplies changed annual, summer, and winter picks. With solar alone
and a separate circuit, 460 changed summer picks. No other pick
changed in this step.

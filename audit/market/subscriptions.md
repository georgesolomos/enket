# Can I go over my subscription allowance?

**2 January 2027 · January capture, private comparison.** At 5024 with
10 kW solar and 32 kWh usable, ask who can charge the battery before
choosing ENGIE Battery Set & Forget Extra. A retailer refill counts
against the household's monthly allowance. Even with a known weekly
fee, the zero rates in the feed cannot establish savings.

## Same household, same meter readings

Take a 28-day February in SA with no opening balance. Assume an
identical routine, no exports, no separate circuit, and the same grid
imports including battery charging on each plan. Compare the advertised
$30/week on ENG1230060MRE1@EME with an illustrative GST-inclusive
$1/day plus 50¢/kWh. These are conditional costs for four complete
weeks. They exclude any plan change or unconfirmed extra charge.

| Imported kWh | Ordinary bill | Subscription fee | What changes |
| ---: | ---: | ---: | --- |
| 149 | $102.50 | $120 | Carry 1 kWh unless it expires |
| 150 | $103 | $120 | Nothing left to carry |
| 151 | $103.50 | $120 | Within the buffer |
| 180 | $118 | $120 | At the buffer, no reminder |
| 181 | $118.50 | $120 | First reminder with no prior breaches |
| 185 | $120.50 | $120 | Just 50¢ available to cover any extra cost |

The ordinary bill rises by 50¢ per extra kWh. The subscription fee
alone breaks even at 184 kWh. The conditions specify reminders,
without a verified per-kWh excess price. At 185 kWh, an additional
$1 would put the ordinary plan ahead by 50¢. Do not quote a saving.
If 10 kWh of January credit survives, 185 fits even with the buffer
calculated on the base alone. A 1 February anniversary clears that
credit and changes the result. At 181, even a 1 kWh retailer refill
can take a home from the buffer boundary to a reminder. Unused buffer
is never banked.

## Terms and discrepancies

Reviewed the [special conditions, clauses 2–6](https://engie.com.au/set-and-forget-special-conditions),
their [PDF, page 2](https://engie.com.au/sites/default/files/2026-05/ENGIE%20battery%20set%20and%20forget%20terms%20and%20conditions%202026.pdf#page=2),
and the [retailer FAQ](https://engie.com.au/residential/energy-efficiency/set-and-forget).
The PDF digest is
`b11de4f056ff579ac21b810ed6d87c8af61cfffa849208fcbd49be4fa6f586f7`.

- Extra monthly kWh from December, March, June, and September are
  150, 400, 654, and 130 in SA, and 200, 475, 484, and 175 in NSW.
  Both sum to 4,002 over twelve months against the printed 4,000.
  Confirm the signed Details and partial months. Do not allocate
  a daily tier or silently trim 2 kWh.
- Carry accumulates until the anniversary. Confirm the balance, reset
  date, and buffer treatment with carry. Excess does not roll forward.
  A reminder requires more than 120% with no carry. The FAQ describes
  possible transfer or termination after three reminders. Clause 6
  refers to consecutive twelve-month windows and leaves the consequence
  incomplete. Check prior reminders and any replacement price.
- The initial price lasts twelve months. Listed daily amounts before
  GST of 3.8961 in SA and 2.987 in NSW imply about $30 and $23 for
  seven days with GST. Only ENG1230060MRE1@EME explicitly advertises
  $30/week in the capture. Never add the two representations together.
  Check contracted fees, circuit inclusion, and renewal.
- Confirm both systems, the smart meter, continuous internet, compatible
  equipment, and export capacity for full discharge (at least 5 kW).
  The feed's 5–10 kW solar inverter range conflicts with 6–10 kW.
  Check battery units against the 10 kWh minimum. Panel capacity alone
  proves neither. VPP participation and remote control are required.
  ENGIE can charge, pause, and discharge to the grid. The average
  cycle limit and its exceptions cannot predict dispatch or backup.
  The feed lists zero feed-in credit. Do not assume independent sales.

## Inventory

Run `mise exec -- node audit/market/subscriptions.mjs market-jan01`
into a fresh private file. The [reader](subscriptions.mjs) verifies
original responses and keeps overlapping signals separate. Reconcile
with the [mapper](../../src/ingest/market.ts) and the
[earlier count](counts.md#outstanding-terms). Review new fee types,
names, and text hits manually. No text screen proves completeness.

Of 11,667 details, 829 had ended. The only all-zero general schedules
were 31 current ENGIE Extra revisions, four SA from 16 December and
27 NSW from 8 December 2026. They account for 55 network rows with
repeated Essential Energy coverage. The 10,838 current revisions also
include 240 access memberships dependent on wholesale prices.

| Retailer | Annual field | Fixed field | Amount in feed |
| --- | ---: | ---: | ---: |
| Amber | 165 | 25 | $300 |
| GloBird | 20 | 20 | $264 |
| Ezi Market (silver-asset) | 10 | 0 | $264 |

Preserve fixed versus annual units. Verify membership discounts,
billing frequency, GST, network charges, and actual interval imports
and exports before comparing. A membership buys access to variable
prices. It establishes no included kWh or excess rate. Ezi Market
needs this check even with a generic unresolved purchase reason.
Keep these listings unpriced. The other 54 Amber standing offers
have no membership field. Do not transfer the market fee. Other
hits include partner memberships, wholesale adjustments, price spike
benefits, and export allowances. None establishes a subscription
allowance. The manual rates and WA and NT routines are separate
from the residential feed.

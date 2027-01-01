# Interpreting an archived offer

Use [inspection](inspect.ts) for private evidence review. A detected benefit is
a lead. Only
[reviewed catalogue terms](../../ARCHITECTURE.md#from-evidence-to-catalogue)
can enter the national comparison.

An owner who accepts a daily timer might decline market exposure or retailer
dispatch. Show which action earns each benefit, which pricing risks remain, and
which questions need a human answer. Operating effort is a list of trade-offs.
It has no invented dollar value or overall score.

See [five archived examples](#five-examples-from-the-december-2026-archive) for
the difference between a published price and a usable action.

## Try it

From the repository root, use a [cached snapshot](../../review/collector.md#cache-and-replay) and a
plan ID from that snapshot. The profile argument is optional. Only operating
preferences and priorities are read at this stage.

```sh
mise exec -- node src/ingest/cli.ts inspect globird 'GLO1127666MRE2@EME' examples/home.json
```

The output is local research data. It can include source text. Read
`source.freshness`, `source.error`, `fetchedAt`, and `lastSuccess` before using
a cached result. A stale retailer keeps its previous facts but cannot supply
approved notes.

## Interpretation contract

### What can be priced?

Check imports and exports independently. A published rate still needs
usable units, eligibility, and a check for extraction issues. Withhold
numerical bands for adjusted, wholesale, or unresolved prices.

- **Rate wording.** Inspect terms and variation text for estimated or
  spot-linked electricity rates. Hold affected purchases and keep the
  source path. An independent feed-in price may survive. An annual
  consumption estimate alone says nothing about the price per kWh.
- **Bands.** Preserve decimal strings, volume, source period, scheme,
  payer, and raw time boundaries. JSON pointers start at the detail’s
  data object. Check the EME or VEC end-minute convention. Never stack
  separate credits without evidence, treat missing volume as unlimited,
  or round a small positive price to free.
- **Demand.** Check every tariff period, even with a single energy
  rate. An absent or empty supplementary array adds no demand hold.
  A declared demand block, nonempty list, or malformed value holds
  imports and the total. Retain each affected pointer. Independent
  supply, export evidence, and timed zero tiers remain inspectable.

### What should the household check?

Keep timed exports and exact zero import tiers visible for verification.
Free household use grants no battery charging or resale permission.

Treat text as a lead. One clause can mention dispatch events and export
credits. Keep its wording and path for both. The hourly cap, inclusive
evening reward, and low-import patterns populate `unverifiedTerms`.
These patterns are incomplete. Review the whole contract before relying
on an exception. Valid human notes stay separate and cannot change prices.

Use `simplerOperation` to flag monitoring, demand, events, and market
complexity. Declining market exposure conflicts with adjusted imports.
Declining battery exports still leaves direct solar exports to consider.

### Must the household join a virtual power plant?

Apply [the participation rule](vpp.ts) to every mention. With no mention
or review, participation is `not-indicated`. A bare VPP label implies
`assumed-required`. Explicitly voluntary participation or an available
add-on can establish a choice. An optional reward alone cannot.

For standard ZEROHERO, match the residential market revision and title
to the [owner-confirmed finding](participation-reviews.ts). Recheck changed
listings. Other products need their own evidence.

A duty to join, stay enrolled, connect the battery, or forgo opting out
can [contradict an optional finding](vpp.test.ts). Flag the conflict for
a household that refuses participation. Unrelated equipment and billing
duties do not establish membership. Keep
[original clauses](../../review/prompt.md)
and check reward eligibility and dispatch rights independently.
Unknown answers never confer consent.

[Eligibility](../../audit/eligibility.md) checks restrictions, units,
controlled loads, and export grouping. [Billing](../billing/README.md)
compiles supported synthetic schedules. Interpretation alone cannot
establish hardware feasibility, profit, service quality, or future prices.

### From a lead to a historical price

[Interpretation](rules.ts) checks imports and exports independently. A zero
window with an unknown clock remains a verification lead. Duplicate weekdays, a
24:00 start, or a null list are malformed. A 24:00 end still requires the
correct convention. [Discovery](../../audit/discovery/population.ts) recognises
the source shape before a separate clock hold. Wording checks are limited to
recognised patterns and cannot replace review of a changed clause.

For Free 4 and Anytime, [projection](../ingest/catalogue.ts) requires published
rates and checks extraction issues. The historical Anytime example still labels
a missing unit as assumed kWh. Unsupported prices stay out. The
[fixed standing exception](../ingest/daily.ts) needs the exact reviewed bytes
and its separate zero-credit checks.

[Credits](../ingest/credits.ts) keep each original observation private. Missing
prices remain null, literal zero stays zero, and malformed prices or one-sided,
invalid, or inverted dates yield an unresolved entry. A government entry still
triggers scheme checks. An active market correction covers only its uniquely
identified retailer target.

The operator must check changed dependencies and any conflicts. Reordering
seasons or weekday lists preserves a regional finding when the same price
follows the same band. Moving a reviewed price to another band conflicts. Tier
order still matters.

## Source evidence

The
[AER product reference guide](https://www.aer.gov.au/energy-product-reference-data)
describes public access, per-retailer pagination, current offers, and coverage
(ACT, NSW, Qld, SA, Tas, and Vic). Use the
[CDR Energy APIs](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis)
for wire schemas. Keep endpoint versions independent.

A historical probe of the AGL list (x-v 1) and detail (x-v 3) for
AGL1067312MRE5@EME returned a July–June period, LOCAL clock, a 09:59 end
followed by a 10:00 start, and separate retailer and government feed-in
entries. Verify inclusive minute conventions against descriptions before
converting to half-open windows. This sample establishes a parsing case only.
It says nothing about a particular household's entitlement.

## Five examples from the December 2026 archive

The [example household](../../examples/home.json) accepts scheduled charging
and export, prefers simpler operation, and declines market exposure, VPP
participation, and retailer control. The examples cover different networks to
exercise the rules. They are not a shortlist for one address.

**Alinta HomeDeal Extra · ALI1164926MRE1** — One import block. No timing action
detected. Solar payment group and network eligibility.

**AGL Three for Free · AGL1175228MRE2** — Two schedules for free imports and
evening exports. The import tier has a 24 kWh allowance.
[The original sample](../../audit/sample.md) found conflicting advertised
hours. [AGL's SA guidance](../../audit/market/estimates.md#agl-three-for-free)
confirms the published noon–3 pm window. Battery export rights are
a separate check.

**GloBird ZEROHERO · GLO1127666MRE2** — The standard export schedule, evening
incentive, and low-import reward are separate pieces of evidence. Monitor short
bursts of grid demand. GloBird confirms that
[VPP participation is optional](../../audit/sapn/README.md#zerohero) across
standard ZEROHERO. Check events before relying on a reward.

**Flow Happy Hour · FP11199050MRE2** — The adjusted import price conflicts with
the example preference. Keep the evening export schedule visible. Two entries
share the same export window. Confirm tier order before combining them.

**Flow 4Free · FLO806147MR** — The timed export schedule remains visible. The
zero import tier has a 32 kWh volume, alongside an 8 kWh/hour text condition.
Verify both constraints and how the monthly adjustment applies before using the
window.

Run `mise exec -- node audit/interpret.mjs` with the local P0 and discovery
archives to print the examples and counts. The original run included 981
discovery details, including pilot downloads beyond P1a's selected 920. Of 15
records with explicit price adjustments, 10 also showed timed exports. These
counts check extraction only.

# P1c · Interpreting an offer

An owner who accepts a daily timer might decline market exposure or retailer dispatch. Show which action earns each benefit, which pricing risks remain and which questions need a human answer. Operating effort is a list of trade-offs. It has no invented dollar value or overall score.

## Try it

From the repository root, use a [cached snapshot](../../review/README.md) and a plan ID from that snapshot. The profile argument is optional. Only operating preferences and priorities are read at this stage.

```sh
mise exec -- node src/ingest/cli.ts inspect globird 'GLO1127666MRE2@EME' examples/home.json
```

The output is local research data. It can include source text. Read source.freshness, source.error, fetchedAt and lastSuccess before using a cached result. A stale retailer keeps its previous facts but cannot supply approved notes.

## Source evidence

The [AER product reference guide](https://www.aer.gov.au/energy-product-reference-data) describes public access, per-retailer pagination, current offers and coverage (ACT, NSW, Qld, SA, Tas and Vic). Use the [CDR Energy APIs](https://consumerdatastandardsaustralia.github.io/standards/index.html#energy-apis) for wire schemas. Keep endpoint versions independent.

A historical probe of the AGL list (x-v 1) and detail (x-v 3) for AGL1067312MRE5@EME returned a July–June period, LOCAL clock, a 09:59 end followed by a 10:00 start, and separate retailer and government feed-in entries. Verify inclusive minute conventions against descriptions before converting to half-open windows. This sample establishes a parsing case only. It says nothing about a particular household's entitlement.

## Five examples from the December 2026 archive

The [example household](../../examples/home.json) accepts scheduled charging and export, prefers simpler operation and declines market exposure, VPP participation and retailer control. The examples cover different networks to exercise the rules. They are not a shortlist for one address.

| Revision | What the household can investigate | What still needs checking |
| --- | --- | --- |
| Alinta HomeDeal Extra · ALI1164926MRE1 | One import block. No timing action detected. | Solar payment group and network eligibility. |
| AGL Three for Free · AGL1175228MRE2 | Two schedules for free imports and evening exports. The import tier has a 24 kWh allowance. | [P0](../../audit/sample.md) found conflicting advertised hours. Confirm the local window and battery rights. |
| GloBird ZEROHERO · GLO1127666MRE2 | The standard export schedule, evening incentive and low-import reward are separate pieces of evidence. | Monitor short bursts of grid demand. GloBird confirms that [VPP participation is optional](../../audit/sapn/README.md#zerohero) across standard ZEROHERO. Check events before relying on a reward. |
| Flow Happy Hour · FP11199050MRE2 | The adjusted import price conflicts with the example preference. Keep the evening export schedule visible. | Two entries share the same export window. Confirm tier order before combining them. |
| Flow 4Free · FLO806147MR | The timed export schedule remains visible. The zero import tier has a 32 kWh volume, alongside an 8 kWh/hour text condition. | Verify both constraints and how the monthly adjustment applies before using the window. |

Run `mise exec -- node audit/interpret.mjs` with the local P0 and discovery archives to print the examples and counts. The original run included 981 discovery details, including pilot downloads beyond P1a's selected 920. Of 15 records with explicit price adjustments, 10 also showed timed exports. This is an extraction check, not a measure of market prevalence.

## Interpretation contract

* **Pricing** uses a separate basis for each direction. Published means a structured rate is present. Check issues and source eligibility before use. Adjusted, wholesale, and unresolved directions withhold numerical bands. In terms and variation text, check general electricity rates as purchase prices. An estimate or spot link can withhold imports while leaving an independent feed-in price visible. Keep the source path for review. An annual consumption estimate alone says nothing about the rate. Text matches and narrow provider exceptions are conservative and incomplete. Energy rates alone cannot determine a bill.
* **Bands** preserve decimal strings, volume, source period, scheme, payer and raw time boundaries. Paths are JSON pointers relative to the detail's data object. Never assume that separate feed-in entries stack, that an absent volume is unlimited or that a tiny positive price is free. Confirm the EME or VEC end-minute convention during schedule compilation.
* **Demand** is checked in each tariff period, even beside a single energy rate. Absent or empty supplementary arrays add no demand hold. A declared demand block, nonempty list or malformed value holds imports and the total, with a pointer to each affected field. Independent supply, export evidence and timed zero tiers remain available for inspection.
* **Opportunities** include timed export paths and exact zero import tiers. A zero tier can remain visible for verification even when the import estimate is withheld. Free grid consumption does not imply permission to charge or re-export battery energy.
* **Text** yields review leads. A single clause can flag both dispatch events and export credits. Preserve the path and wording for both. Narrow patterns for an hourly cap, an inclusive evening reward and a low-import threshold populate unverifiedTerms. These are neither additional rates nor guaranteed benefits. Expiring, validated human review notes appear separately. Notes cannot execute or mutate the tariff. Check exceptions against the full current contract.
* **Preferences** use simplerOperation to highlight monitoring, demand, events and market complexity. Declining market exposure flags an adjusted import as a conflict. Declining battery export skips that action, while ordinary solar exports can still matter. VPP participation defaults to assumed-required. A bare add-on label or an optional reward cannot establish a choice about joining. Look for explicit optional participation, an available add-on or a [manual exception](vpp.ts). The owner-confirmed standard ZEROHERO finding is applied through [scoped reviews](participation-reviews.ts). Match the residential market revision and title. A requirement to join, stay enrolled, connect the battery to the VPP, or forgo opting out can [contradict a scoped review](vpp.test.ts). Flag the conflict for a household that refuses participation. Unrelated equipment and billing requirements do not establish membership. Recheck a changed listing before applying the finding. A different product needs its own evidence. An optional bonus cannot clear a separate membership requirement in the same field. Without a review, unrecognised VPP references default to assumed participation. Keep the [original clauses for review](../../review/prompt.md). Check reward eligibility and dispatch rights independently. Unknown answers never confer consent.

[P2](../../audit/eligibility.md) checks eligibility and flags unresolved conditions, units, controlled loads and export grouping. [P3](../billing/README.md) compiles schedules for supported synthetic contracts. This stage does not validate hardware feasibility, calculate profit, assess service quality or forecast wholesale prices.

### From a lead to a historical price

[Interpretation](rules.ts) checks imports and exports independently. A zero window with an unknown clock remains a verification lead. Duplicate weekdays, a 24:00 start or a null list are malformed. A 24:00 end still requires the correct convention. [Discovery](../../audit/discovery/population.ts) recognises the source shape before a separate clock hold. Wording checks are limited to recognised patterns and cannot replace review of a changed clause.

For Free 4 and Anytime, [projection](../ingest/catalogue.ts) requires published rates and checks extraction issues. The historical Anytime example still labels a missing unit as assumed kWh. Unsupported prices stay out. The [fixed standing exception](../ingest/daily.ts) needs the exact reviewed bytes and its separate zero-credit checks.

[Credits](../ingest/credits.ts) keep each original observation private. Missing prices remain null, literal zero stays zero and malformed prices or one-sided, invalid or inverted dates yield an unresolved entry. A government entry still triggers scheme checks. An active market correction covers only its uniquely identified retailer target. The operator must check changed dependencies and any conflicts. Reordering seasons or weekday lists preserves a regional finding when the same price follows the same band. Moving a reviewed price to another band conflicts. Tier order still matters.

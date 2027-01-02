# Enket decisions

These are accepted choices. The [handover](PROGRESS.md) records what
works today. The [roadmap](ROADMAP.md) defines what still needs proving.
Seek owner approval before changing a commitment. Mark alternatives
**proposed**. Mark replaced choices **superseded** and link to the
replacement, its rationale, trade-offs, and affected tests.

| Household question | Decision |
| --- | --- |
| What leaves my device? | [Privacy, bookmarks, and offer links](#privacy-and-transparency) |
| What do I need to enter? | [First comparison](#first-comparison) |
| Can I switch and keep control? | [Access and consent](#uncertain-offers-and-control) |
| Can I rely on the saving? | [Annual estimates](#approximate-yearly-costs) and [charges](#which-charges-count) |
| Would another routine change the pick? | [Modelling scope](#modelling-scope) and [tariff schedules](#tariff-schedules) |
| How do I compare specific versions? | [Results and shortlists](#comparison-layout-and-sorting) |
| Who checked these terms? | [Corrections](#evidence-and-corrections) and [owner offers](#owner-offers-and-scoped-estimates) |
| Which offers are included? | [National coverage](#regional-evidence-and-rollout) |
| How current is the comparison? | [Maintenance](#catalogue-maintenance) and [publication](#manual-static-publication) |

## Privacy and transparency

**Keep Enket open source, static, and account-free.** Resolve postcodes
and calculate in the browser. After loading the relevant files, a home
can change settings and recalculate offline. Keep household inputs out of
Enket paths, queries, requests, analytics, logs, and error reports.

Collect and publish independently of visits. Explain that the host sees
ordinary requests, including the network file. Any proposed service
must be optional and explain the benefit, exposure, and running cost.
Publish collection and calculation code, assumptions, and portable examples.
Keep credentials, raw responses, household data, and private review history
out of Git and releases.

### Bookmark a home

**Keep household details out of the address.** The three-field fragment
for sharing a starting point is **superseded** by [automatic local
resume](#frontend-and-identity). Copying the address now shares only
the site. A bookmark on another device cannot recreate the home.

Accept [existing links](site/home-link.ts) with only a postcode, solar kW,
and usable battery kWh. Zero means absent. Clear the fragment immediately.
Start fresh with current offers and any supply questions. Do not load or
replace local choices for that link. Invalid links leave the form blank
and request no plans. Check [old links](test/site/home-link.spec.ts)
and [request privacy](test/site/privacy.spec.ts).

### Check an offer on Energy Made Easy

An ID alone led to another postcode prompt. Only when the household
follows a [plan link](site/ui/PlanLink.svelte) may the external site
receive the four-digit postcode and public ID without its catalogue
suffix. The address can enter browser history. Never prefetch, send on
expansion, or include a referrer, fragment, usage, or equipment.

Keep the link and icon in details and the shortlist. The owner removed
repeated postcode reminders. Keep the postcode in the header and explain
sharing in [How Enket works](site/ui/HowItWorks.svelte). Check the
[destination](test/site/plan-link.test.ts) and [new tab](test/site/catalogue-copy.spec.ts).

## First comparison

Use one action, **Compare plans**, with a postcode and two ownership
answers. Sizes stay editable. Bills, meter details, and readings are
optional. Keep fictional scenarios in Storybook. Show the year and both
seasons together. Keep local buy, charge, and sell times, limits, and
conditions useful even when the year cannot be priced.

**Controlled load starts at No.** The former Unsure option mixed
different meters under one plan name. Offer Yes or No in settings.
A separate circuit requires Yes. Compare both cases privately. The
default cannot identify a meter or establish eligibility.

Start battery homes on Balanced. Offer Set and forget and Maximise
earnings without re-entry. Explain timers, automation, winter reserve,
stability, and income. Honour refusals. Avoid universal winners, scores,
and predictions of actual bills.

| What happened? | What the household can do |
| --- | --- |
| [Supply needs confirmation](site/ui/SupplyChoice.svelte) | Choose from all candidates or correct the postcode without re-entering equipment. Leave choices blank. Even a single distributor can require town confirmation. |
| [No coverage](site/ui/CoveragePanel.svelte) | Use **Change home**. Check the postcode for an unsupported area or the distributor for a listed network with no reviewed plans. |
| Missing price unit | Inspect the offer and check the rate. Keep it visible. |
| [Download failed](test/showcase/recovery.spec.ts) | Keep editing offline if this session can still calculate for the submitted supply. Show the catalogue age. Otherwise preserve the answers for retry. A failure cannot establish a coverage gap. |

## Uncertain offers and control

**Recommend an ordinary switch first.** On 1 January 2027 the owner
moved restricted offers out of default picks, suggestions, and switching
savings. In [2113 and 2321](audit/market/counts.md#which-picks-need-an-eligibility-check)
a warning beside the cheapest offer still left a household relying on
unconfirmed access. Explain when this leaves few or no choices.

**Offer tabs · 2 January 2027.** The [current comparison](site/ComparisonView.svelte)
separates Matches and Restricted. The owner chose a third tab
for [P13e.7](ROADMAP.md#separate-unpriced-plans) so homes can find plans
with a missing price. After matching supply and circuit, apply these
rules in order.

| First condition that applies | Where the offer belongs |
| --- | --- |
| A switching barrier applies | Restricted, even if a price is also missing |
| No known barrier, but no annual estimate | Unpriced |
| Comparable annual estimate and no known barrier | Matches, with remaining checks visible |

Keep one local search. Preserve stars, exact references, and inspection
through settings edits. A current customer may have different access.
Offer opt-ins only for common conditions a household can answer. Keep
them beside payment discounts, off for a new home, and outside entry
questions and bookmarks. [Remember the household’s answers](#frontend-and-identity)
and check every applicable term. An opt-in proves neither eligibility
nor consent.

**Direct switching · 2 January 2027.** Treating every new-customer or
channel clause as a barrier hid [ordinary offers](audit/market/switching.md).
Include reviewed direct online, phone, and in-person channels. Show how
to join. An existing account cannot prove a new benefit. Keep partner,
move-in, bespoke purchase, and membership barriers separate. Preserve a
verified ordinary rate when only a special rate is restricted.

### Who controls the battery?

Check physical limits, willingness, permission, retailer control, reward
access, and export rights independently. Assume a VPP-labelled offer
requires participation unless clearly optional or specifically reviewed.
Flag conflicting compulsory wording. Disputed or refused enrolment
blocks switching. A preset cannot enrol anyone. A grid veto can remove
a refill while preserving household use.

**ZEROHERO · 2 January 2027.** The [earlier example](audit/sapn/README.md#zerohero)
cannot establish replacement terms. GloBird reserved dispatch rights,
but its FAQ distinguished consent from connecting an inverter. For the
[two reviewed SA offers](audit/market/incentives.md#self-managed-sa-estimate)
only, assume self-scheduling for homes with both systems. Show the consent
check, exclude event payments, and retain the estimate with No required
VPP. Refusing sign-up consent still blocks switching. [Scope tests](src/ingest/sa-battery.test.ts)
exclude changed bytes, later IDs, and unrelated restrictions.

Explain included rewards. Test frequency or an optional premium one plan
at a time in the study. Keep extra controls out of the comparison.

## Approximate yearly costs

**Estimate 365 days at active listed rates · 1 January 2027.** The
previous rule withheld a year if an offer or credit ended during it.
That hid Diamond Everyday - Daylight in 5024 because of a July end.
Project the current schedule, including active export credits and a
single current circuit rate ending with the offer. Preserve seasons,
limits, and actual sign-up dates. Show the end date and assumption.
A price change can erase the saving.

Never reopen an ended offer or assume a successor price. A scoped
[correction](audit/market/ovo-ev.md) can establish current terms.
Preserve [strict date coverage](src/national/recurring.test.ts) and
shorter studies. A [review date](#catalogue-maintenance) cannot by
itself remove an estimate. Even an unchanged ID can have [new dates](audit/national/20261231-sources.md#live-feed).

### What does $50 a year mean?

Keep exact arithmetic in the engine and round only for display.
Two separate decisions use the same number.

| Question | Rule | At exactly $50 |
| --- | --- | --- |
| Does the simplified estimate agree with a detailed calculation? | Aim for ±$50 against an independent calculation with the same tariff, household, and period. Report the error and any changed choice. | Within the modelling target |
| Are two estimates financially close? | Compare the absolute [unrounded difference](src/national/difference.ts) with a configurable threshold. The default is strictly below $50. | Outside the default close range |

[Boundary tests](src/national/difference.test.ts) check both signs before rounding.
The modelling target cannot predict a real bill from ownership and
postcode. A larger gap gives no confidence guarantee. Keep missing
amounts held. Preserve exact ties, order, and crossover calculations.
In the [Battery Rewards and SolarMax example](test/historical-comparisons.md#p9-household-api-mapping),
a $1.89 gap is close. The summer export crossover and winter advantage
still help the household choose a routine.

### Which charges count?

**2 January 2027.** Withholding every absent circuit fee protected
against hidden costs but hid a potentially cheaper [Victorian plan](audit/market/sheets.md).
Keep the offer and all supported components visible in every case.

| Evidence | Treatment |
| --- | --- |
| Verified term | Apply the exact charge or bundle within scope. |
| Reviewed primary evidence supports an estimate | Record source, dates, decision, and uncertainty. Flag affected picks, explain what to check, and test an alternative at fixed demand. |
| Unknown | Withhold dependent totals and savings. Missing evidence alone never means zero. |

**Missing feed-in tariffs · 2 January 2027.** The owner approved a
website estimate of 0¢/kWh when the retailer lists no feed-in tariff.
Previously we withheld the net to avoid inventing a price. That hid
[otherwise comparable standing offers](audit/market/remaining.md#what-if-no-feed-in-tariff-is-listed).
A positive tariff could lower the bill and change the ranking. Keep the
published rate unknown and explain the assumption in plan details.
Preserve explicit rates, reviewed benefits, unresolved or expired terms,
and strict comparisons. See the [pricing tests](src/national/recurring.test.ts)
and [website check](test/site/scheduled.spec.ts).

**Specific exceptions.** Keep fees, eligibility, and permission independent.
Check the [January review](audit/market/remaining.md) before applying any
of these assumptions to a similar offer.

| Case | What the estimate includes | What could change the bill |
| --- | --- | --- |
| Controlled load | One daily charge for one priced circuit where only one supply charge is listed. Flag the estimate. This extends the [fact-sheet rule](src/ingest/circuit-sheets.ts). | Explicit fees and verified bundles take precedence. Preserve multiple or ambiguous charges. |
| [Metering](audit/market/estimates.md#metering-notices) | Omit unspecified metering fees across retailers and explain the omission. Contact-only notices previously hid ordinary prices. | Confirm installation costs. An [explicit range](src/ingest/conditions.test.ts) still needs the applicable amount. |
| Tango | Exclude the conditional Type 3–4 communications charge. | Show the possible annual cost. |
| January Sumo flat zero offers reviewed here | Assume no export income on the website only. | Preserve expired dates, the unknown current rate, and the strict study hold. Never extend positive credits. |
| ENGIE GreenPower | Count matching $1/week bundles once at 14.28¢/day. The owner accepts the two-cent annual rounding difference. | Missing tiers stay unresolved. |
| Memberships | Count recurring fees once. Separate ongoing discounts from welcome credits. | Check whether the winner changes after expiry. |

### Conditional prices and partial costs

Separate imports, exports, and rewards. A timed rate alone establishes
no premium. Label conditional estimates and explain what could change
them. A [circuit or EV rate](audit/market/nation.md#revised-comparisons)
can reverse a choice. Keep consumption and storage fixed. Show supported
metered costs separately when supply remains unknown. Exclude partial
totals from annual picks, gaps, and savings.

### Reading a free allowance beside the rate card

[Matching product evidence](audit/market/nation.md#additional-product-evidence)
can supply an omitted first tranche. For an annual card period with a
daily quantity, require the exact free block, hours, local clock, and
separate excess price. Generic daily availability proves no reset.
Keep the raw period and [exception tests](src/ingest/tracks.test.ts).

Price household use first. A missing allowance leaves the split unknown.
A fair use warning supplies no marginal price. Check excess, separate
registers, automated charging, and export instructions independently.

## Modelling scope

**Would one plausible change alter the plan or timer?** Give every offer
the same household needs and flexibility. Vary one assumption at a time.
Explain uncertainty when only dollars change. Add detail when it changes
a meaningful decision. Keep ordinary appliance timing fixed until a
realistic amount and time to move can be explained.

**Demand and expiry · 1 January 2027.** Preserve known components and
withhold ambiguous amounts. Seek an owner decision with evidence of
widespread impact before adding complex rules. Retailer-specific
[settlement](review/exports.md) stays paused until a choice depends on it.

**Daily use · 1 January 2027.** Editing three windows left twelve hours
fixed and could hide a winter shortfall. Use [four regional profiles](audit/market/whole-day.md)
for mapped homes with or without panels. Scale each half-year’s hours
together from daily consumption and generation in kWh/day. Retain three
windows for unassigned and historical examples. Daily edits cannot
isolate unusual hours. Keep estimates conditional.

**Discharge · 2 January 2027.** Proportional use could buy at 8 pm while
saving energy for 11 pm and [lose a reward](audit/market/evening-use.md#the-8-pm-boundary).
Serve intervals in order up to the inverter limit until available
charge runs out. Later purchases may cost more. Flag cheaper alternatives
under the [three-day mix](audit/market/evening-use.md) without changing
rankings or predicting frequency. Keep [overnight sensitivity](audit/market/overnight.md)
in the study. Show prices and conditions without confidence or risk labels.
Count heating and cooling once in daily demand.

Older NEM12 flows cannot reveal gross use, generation, and behaviour
under another controller. Keep [trace simulation](src/comparison/README.md)
optional. Compare ending charge as well as cash flows. No new appliance
settings, weather forecasts, or meter history inputs.

### Tariff schedules

- **Use local sunlight.** The coarse summer shift missed evening use.
  Use [city and month](audit/national/solar.md#hourly-solar-guide), keeping
  daily totals and the 4 pm to 8 pm load. Meet demand within each hour. Reserve
  solar for later household use, then eligible sales within capacity.
  Export the balance within limits. Give no credit for unused stored
  energy. Retain coarse bands for unmapped yields and fixed examples.
- **Refill fairly.** Apply the 16:00 cut-off only to grid top-ups. Balanced
  and Maximise earnings use the cheapest supported opportunities after
  demand, solar, shared limits, and losses. Set and forget skips paid
  charging. Apply losses only to energy moved.
- **Protect backup.** A fixed 2 kWh affected small batteries differently.
  Protect 10% of usable capacity by default, even overnight. Recalculate
  kWh from the chosen percentage on resize, including 0%. Allow for later
  household demand before selling. A second reserve would double-count it.
- **Share grid limits.** The old 6 kW import example could force dearer
  charging. Leave the whole-home cap blank unless known. Blank removes
  that constraint alone. Use an editable 10 kW export example for solar.
  Explicit zero stops the relevant flow. Keep imports shared by appliances
  and battery. Defer variable limits and network-specific defaults.
- **Share export tiers.** Reserve direct exports against the verified
  evening cap first. Sell stored solar from earlier hours only where
  profitable. The remaining premium can justify sales even if the excess
  rate falls below the forgone direct credit. Keep the [profitable-tail
  rule](src/national/dispatch.test.ts) elsewhere. Budget daily for timers.
  Use the [bill average](src/national/recurring.test.ts) across direct and
  stored exports on the same meter when specified. Bill dates can matter.
- **Match the bill.** Flat rates need no timer. Blank Sell means unknown.
  Zero prices that period. Enter ordinary, timed, and excess rates in
  cents/kWh and daily supply in dollars. Keep [six decimal places in cents](test/showcase/bill-input.test.ts)
  and eight in worker dollars. Cap displayed figures at two decimals,
  retaining precision for editing and calculation. Distinguish tiny
  positive credits from zero even when displayed rates look alike.

## Shared engine and production frontend

Use one TypeScript engine in Node and the browser. Keep raw evidence
out of the public catalogue. Keep the [pilot](#adelaide-compatibility) separate.

### Frontend and identity

**Remember one home in this browser.** On 2 January 2027 the owner
approved [automatic saving](ROADMAP.md#remember-preferences-on-this-device).
The footer opt-in protected people sharing a browser but was easy to miss,
leaving households to rebuild a shortlist. It is **superseded**. Other
users of the browser can now see the comparison. Explain this in the guide.
Place **Forget this home** beside **Change home** to erase it and start
with a blank form.

After a successful comparison, versioned local storage retains the home,
network, circuit, usage, system limits, battery routine, payment assumptions,
filters, order, hidden retailers, bill rates or exact reference, and exact
stars. Recheck supply where required. Recalculate locally using current
offers. Never store results or consent.

**Household answers · 2 January 2027.** The owner approved remembering
Seniors Card and EV charging answers for the saved home. The previous
visit-only rule reduced the risk of stale answers but dropped matching
offers on reload. It is **superseded** for these two answers. Both start
unchecked if missing. Ask households to check terms before switching.
See the [storage rules](test/site/remember.test.ts) and [return, replacement,
and removal checks](test/site/remember.spec.ts).

The owner retired the first TypeScript page (`6d7708f`) to avoid two
interfaces, accepting a temporary end-to-end coverage gap. Preserve
[worker checks](TESTING.md#national-comparison-and-validation) and
[four journeys](test/plan-comparison.md#four-household-acceptance-cases).
Build with Svelte, strict TypeScript, and the [reviewed controls](showcase/Comparison.stories.ts),
including sliders and validation. Keep Storybook and the prototype out
of production.

Use green and gold Eucalyptus, local Nunito Sans, and the Balanced
[Day shift](design/eucalyptus.md#day-shift) stepped sun and lowercase
lettering for every routine. The steps echo changing prices. Enket
combines *en* from energy and *ket* from market, inspired by Japanese
shortenings.

### Comparison layout and sorting

- **Show three equal choices.** Summer and winter can favour different
  plans. The annual price assumes one plan. Two seasonal picks cannot
  establish the right or saving from switching twice. Use one full-width
  [seasonal chart](design/comparison.md#cost-by-season) below the table.
  Crossover curves were harder to read and duplicated the sale control.
  Preserve engine results and tests.
- **Use one Sell row.** Overlaps looked like two payments. For battery
  homes show the battery rate during overlap and direct solar in details.
  Keep terms, quantities, eligibility, and billing distinct. Check
  [overlaps](test/showcase/clock.test.ts) and [row heights](test/showcase/comparison.spec.ts).
- **Sort by cheapest year first.** Heading controls replace retailer-first
  order and a separate menu. Keep quick filters above visible timelines
  so changes are apparent. One matching set drives picks, savings, timers,
  and rows. Keep the current plan in normal order and retain its selector,
  manual rates, and supported differences outside filters.
- **Browse ten at a time.** Curated suggestions hid cheaper versions.
  Use one local search across tabs, ten more rows at a time, and a return
  to ten. Calculate across all matches. Browsing grants no access.
- **Keep stars uncapped.** Enable [comparison](design/comparison.md#compare-shortlisted-plans)
  from two matching stars. Compare two to four exact versions. Give a pair
  precise differences and larger sets a lowest estimate for each period.
  Preserve stars, reference, and settings when choosing a subset.

### Expanded plan summaries

Repeated warnings in [2040](audit/market/prices.md#evening-exports-in-2040)
asked households to confirm a published credit. Use one availability note,
visible row restrictions, and specific checks in details. Separate checks
from calculation assumptions. Derive Main offer and Key condition from
[structured terms](site/offers.ts) for the exact version. Use consistent
priority, name the action, and omit unsupported claims. Keep unresolved
terms visible. Test [zero exports](test/site/offers.test.ts). Fictional
descriptions belong only in Storybook.

## Evidence and corrections

**Resolve one fact at a time.** Check the exact offer class, revision,
network, dates, and postcode against primary evidence. A name, standing
status, or similar hours cannot establish regulatory coverage. Preserve
[verified benefits](audit/sapn/daily.md#origin-standing-excess-rate) above
minimum requirements. A [daily allowance](audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence)
establishes neither excess prices nor battery access.

An approved override takes precedence within scope across filters, prices,
and explanations. Retain original observations and decisions privately.
Use the full opaque [AER ID](https://www.aer.gov.au/energy-product-reference-data)
as the primary revision signal. Check endpoint, update, network, and
postcode too. New targets need fresh approval.

| Refresh finding | Treatment of a manual correction |
| --- | --- |
| Same target and relevant evidence, including formatting, reordering, or unrelated price changes | Retain automatically after identifying the same field and checking its dependencies. Record the new source digest. |
| The source contradicts the corrected value within unchanged scope | Keep the correction and flag the discrepancy for inspection. |
| Material eligibility, unit, or structural change, or a missing or ambiguous target | Hold affected calculations for review. A correction may supply a missing value it explicitly covers only when the target entry remains uniquely identifiable. |
| Withdrawal or expiry of a correction | Recompute from current evidence. Retain the history. |
| Complete listing confirms the plan disappeared | Remove it from current offers. Preserve the historical reference and explain its unavailability. |

Prefer deterministic extraction. AI may suggest cited interpretations
privately. Even an approved [wording review](review/collector.md#what-survives-a-rate-change)
grants no pricing or dispatch authority. Check [participation and purchases](audit/findings.md#before-relying-on-newly-interpreted-offers)
even without automated conflicts. Keep household edits separate from the
[correction journal](review/collector.md#when-a-credit-changes).

### Owner offers and scoped estimates

**1 January 2027.** These choices widen comparisons while keeping the
source, identity, and limits of each estimate visible.

| Offer | Accepted scope |
| --- | --- |
| [Private owner offer](review/owner-plans.md) | Authoritative for the missing plan within its declared scope. Keep its identity distinct from regulatory revisions. |
| [Flow](audit/market/estimates.md) | Use listed usage estimates for annual and seasonal general market comparisons. The unknown monthly adjustment previously held the bill. Explain assumptions and meter costs. This neither predicts wholesale settlement nor grants battery control. |
| [Battery Rewards](audit/market/battery-rewards.md) | Preserve the 5000 quote. Label assumptions beyond the quoted address. Share terms only with explicitly listed postcodes. Keep evidence private and honour changed or withdrawn scopes. |
| [Legacy solar credits](audit/market/eligibility.md#legacy-feed-in-schemes) | Assume no legacy government payment. Retain the condition and separate meter requirements in details. Never waive another qualification. |

## Regional evidence and rollout

**Every applicable residential plan · 1 January 2027.** A sample spread
prices widely but could miss a better ordinary offer. In the [January
replay](audit/market/breadth.md), homes with both systems could compare
retailers on 2,559 supplies, yet only 41 revisions reached any annual
comparison. This supersedes partial coverage as a beta goal.

Account for every revision on each supply for each home at [every refresh](ROADMAP.md#compare-every-applicable-plan).
Prioritise by household impact. Record each narrow exclusion with reason,
source, scope, and date. An ended offer can leave switching. A verified
solar requirement excludes homes without panels. Missing terms, uncertain
meters, failed collection, and unsupported calculations remain gaps.
Withhold misleading results while verified comparisons proceed. No
percentage target, retailer count, or list of names establishes coverage.

- Give Adelaide no special weight. Check seasonal variation and use
  [national samples](test/national.md#representative-household-samples).
  Freeze earlier populations and report expanded results separately.
  Track human review effort separately from engineering.
- In WA and the NT, use [supplementary sources](audit/regional/tariffs.md).
  Useful tariff or routine comparisons can suffice where switching is
  limited. Identify unsupported areas and measure usefulness separately
  from annual coverage.
- Include [subscriptions](audit/market/subscriptions.md), allowances,
  excess, fees, and control. Wholesale pricing needs a price series and
  period. Defer it, count it separately, and keep listings visible.
  Cheaper options may exist outside the ranking.
- Keep beta, private, and fictional editions distinct. In [P13e.7](ROADMAP.md#catalogue-wording-and-access)
  replace selected-plan and blanket partial labels with actual limits by
  home, offer, and supply. Listing a plan guarantees neither price nor access.

**One public beta · 31 December 2026.** Anyone with a forwarded link can
use it. All release checks apply from day one. Keep the private sample
local. Informal sharing with private groups, friends, and coworkers
supersedes organised sessions. Use [local and accessibility checks](audit/market/experience.md)
and retest fixes. Unaided shortlist time remains unknown. No recruitment,
participant timing, or quota. Keep voluntary feedback separate from visits.

### Independent plan comparisons

**1 January 2027 · Owner direction.** A household should recognise
the plan on its bill and understand that Enket made the estimate.
Use plain-text names and IDs to identify offers. Compare factual rates,
hours, dates, and conditions in Enket’s own format and words. Keep
retailer logos, artwork, advertising, and copied document text out of
the comparison. Avoid any suggestion of endorsement or affiliation.

The [AER](https://www.aer.gov.au/energy-product-reference-data)
provides public plan data for applications. The
[Attorney-General’s Department](https://www.ag.gov.au/rights-and-protections/copyright/copyright-basics)
distinguishes information from its original expression. Review common
factual fields together. Do not seek individual retailer approval by
default. Check specific restrictions, other sources, and credits
[separately](review/release-readiness.md#independence-and-reuse).
The [manual release decision](#manual-static-publication) still applies.

### Automatic private comparison

The owner wants all matching terms processed automatically. Individual
plan and postcode approvals protected against extrapolating a correction
but held back ordinary source facts on millions of matches. Apply the
same [general calculation](src/national/calculation.md#automatic-household-examples)
to each exact scope. Require evidence for exceptions and the existing
manual approval for publication. Keep estimates conditional, including
circuit use and tariff access. The private scenarios do not establish
enrolment, actual consumption, or permission.

### One website

**1 January 2027 · Supersedes separate launch commands.** Different
servers kept real data separate from portable examples, but a household
could open a small, dated selection after the full comparison was ready.
The owner chose [one website](README.md#start-enket). Load the latest
completed local assessment automatically. Keep examples for checkouts
without data, preserve the [frontend prototype](design/prototype.md)
separately, and keep the [release checks](test/site/release.mjs).
[Selection tests](test/site/local.test.ts) cover unfinished work,
older replays, and damaged files. Local access grants no right to
distribute offers.

## Catalogue maintenance

**Manual collection and release · 31 December 2026.** Expect regular
updates, possibly monthly. The owner chooses when. Automatic deadlines
could hide all 9,455 [private price entries](audit/market/prices.md#household-results)
on one missed review or block rollback. The [tested manual path](audit/regional/publication.md)
accepts longer discovery gaps while national review effort is unknown.
Retain validation, applicable expiry, failure handling, and rollback checks
if scheduling follows. Report the earliest listed end for planning.

| Evidence | Consequence |
| --- | --- |
| Age, source observation, or review date | Show it with the last verified comparison. Warn that prices may have changed. Age alone cannot block activation. |
| Failed collection | Show the failure. Keep the verified edition and hold the replacement. |
| Offer end, credit dates, withdrawal, or regulatory limit | Apply the actual boundary to that revision or benefit. Recheck the exact terms on refresh. |
| Time limit on a signed permission or individual correction | Respect its explicit scope and dates. |

**Price reset · 2 January 2027.** The owner accepted the
[two-retailer practice test](audit/market/refresh.md#two-retailer-practice-test)
for now. The earlier requirement for substantial real repricing guarded
against missing new terms and underestimating review effort. The practice
test changed the cheaper plan for all four homes, while two real
downloads checked unchanged prices. This lets private acceptance proceed
without waiting for the market. Revisit at the next real price change.
Report actual changes, scheduled ends, and timed human work separately.
The practice test cannot measure the work of checking new terms.

### Showing alternatives without a price

**1 January 2027.** Excluding inspection material blocked every network
in the January rehearsal and would hide possible alternatives. Review
names and gap text in the exact [edition](review/editions.md#national-edition-pass).
Keep raw evidence private. Listing approval grants no price, eligibility,
or permission. Preserve [withdrawals](src/ingest/edition.test.ts) even
when the same revision returns unpriced.

### Manual static publication

A [code-reviewed snapshot](review/README.md#catalogue-checks) fixes the
projection, routes, and attribution. A human signs the transition from
the observed pointer with private reuse evidence. Maintain private key
custody, update pins when coverage changes, and require fresh approval
even on rollback. Collection, a digest, or a test decision alone cannot
activate files. Trust the controlled static origin for the pointer.
The browser verifies compatibility and integrity without signing keys.
Hosting and production require separate decisions.

## Regional sample compatibility

Use one [current format](review/editions.md#catalogue-compatibility).
Rebuild examples and review changed projections. Verify candidate sets
and original rates independently. In [2250](src/home/regions.test.ts),
show Endeavour even if only Ausgrid has examples. A digest cannot prove
completeness. Reject incompatible replacements and retain the last
compatible pair with its own age. See [format history](src/home/regional.md#historical-format-changes).

### Adelaide compatibility

The two-argument [pilot](src/home/README.md#compatibility) lacks independent
membership input. Keep frozen `home-39` guards so new revisions cannot
borrow approval. Keep scenario and historical releases separate.

### One national household comparison

One file type per network [hid useful comparisons](audit/national/draw.md#household-discrepancies-at-p11f).
Mixed terms require fresh review. No price, quote, enrolment, or approval
transfers automatically. Names and IDs preserve provenance and saved
choices. Select calculations by terms. Rank days separately from years.

## Static checks

Use [Oxlint](.oxlintrc.json) for fast TypeScript feedback. Keep ordinary
lint, compiler checks, and Svelte diagnostics in CI. A discarded refresh
promise can escape them. Keep [type-aware checks](TESTING.md#type-aware-lint-review)
advisory until the mapper works and wider rules handle intentional cases.

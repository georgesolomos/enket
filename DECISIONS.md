# Enket decisions

The choices below are **accepted**. Some constrain future work. See the [checkpoint](PROGRESS.md) for implementation and the [roadmap](ROADMAP.md) for release criteria. Mark alternatives under consideration **proposed**. When a decision changes, mark the old choice **superseded** and link to the replacement and its rationale.

[Household privacy](#privacy-and-transparency) · [Yearly estimates](#approximate-yearly-costs) · [Evidence](#evidence-and-corrections) · [Rollout](#regional-evidence-and-rollout) · [Publication](#manual-static-publication) · [Format history](#regional-sample-compatibility)

## Privacy and transparency

**Keep the core comparison open source, static, and account-free.** Resolve postcodes and calculate in the browser. Once the app and relevant public catalogue load, households must be able to change assumptions and recalculate offline. Keep bills, readings, preferences, and results on the device.

**Bookmark the starting home.** The owner approved a narrow exception to keeping all household data out of URLs. The old rule limited exposure through browser history but required re-entry even to share a starting comparison. Allow only the submitted postcode, solar kW, and usable battery kWh in the website’s [URL fragment](#bookmark-a-home). Browsers omit the [fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) from HTTP requests. Anyone with the link can read these values, and browsers can retain or sync them. Explain this to households. Keep household inputs out of Enket paths, query strings, network requests, analytics, logs, and error reports. The only external exception is the [explicit offer link](#check-an-offer-on-energy-made-easy).

Collect and publish independently of visits. A retailer outage should leave the last good catalogue usable with its age visible. Explain that the host still sees ordinary requests, including the regional file downloaded. Any proposed service must describe its household benefit, data exposure, and running cost, and remain optional.

Publish the collection and calculation code. Make assumptions inspectable through explanations and portable examples. Keep credentials, raw retailer responses, household data, and private review history out of Git and public releases.

### Bookmark a home

After **Compare plans**, [Enket](README.md#start-enket)
can open [5000 with both systems](http://127.0.0.1:4177/#postcode=5000&solar=10&battery=32).
A blank installed size becomes the example size, 10 kW of solar or 32 kWh
of usable storage. Zero means absent. **Change home** clears the fragment
until the next submission.

A bookmark starts a fresh comparison using the current catalogue.
Confirm the network or town again if asked. No bill, reference plan,
filters, shortlist, or other preferences travel with it. An invalid
[fragment](site/home-link.ts) leaves the form blank without requesting
plans. The local address works only while the server runs on that device.

### Check an offer on Energy Made Easy

The owner approved a direct [plan link](site/ui/PlanLink.svelte).
The earlier rule kept every household input out of all query strings.
Testing Origin Battery Earner confirmed the ID alone leads to a postcode
prompt. Adding the submitted postcode opens the detailed offer. The
trade-off is that Energy Made Easy receives the postcode and offer ID
and the address can appear in browser history.

We originally repeated the postcode beside each link so households
could see what they would share. At the owner’s request, keep the
link and external-link icon alone in details and the shortlist. This
removes the reminder at the point of use. The postcode stays in the
header and [How it works](site/ui/HowItWorks.svelte) explains sharing.

Only follow the link when the household
chooses to leave Enket. Use the public ID without the catalogue suffix
and the four-digit postcode. Omit the referrer, home fragment, usage,
and equipment. Never prefetch the page or send data on expansion.
Check the [destination](test/site/plan-link.test.ts) and
[new tab](test/site/catalogue-copy.spec.ts) independently.

## First comparison

**Show what the household can do.** Compare the year and both seasons
together. Keep local buy, charge, and sell times visible with their
limits and conditions, even when a yearly estimate is unavailable.
See the [comparison layout](design/comparison.md#comparison-layout).

Use one entry action, **Compare plans**. A second example button would
add a choice before the household sees a result. Keep fictional
scenarios in Storybook. Ask for [postcode and two ownership answers](design/comparison.md#first-visit).
Sizes stay editable. A current plan, meter details, and historical
readings are optional.

**Controlled load starts at No.** Offer only **Yes** and **No** in
[Household settings](site/ui/ControlledLoad.svelte). The owner chose a
simple first comparison. Adding separate circuit examples had introduced
**Unsure** to show both cases together. That mixed offers for different
meters under the same plan name. A home with a separate circuit must
choose **Yes**. Keep comparisons across both cases for private analysis.
The starting answer says nothing about the actual meter or eligibility.

The owner approved different responses to uncertainty.

| What happened? | What the household can do |
| --- | --- |
| [Supply needs confirmation](site/ui/SupplyChoice.svelte) | Choose from all candidates or correct the postcode without re-entering equipment. Leave choices blank. Even a single distributor can require town confirmation. |
| [No coverage](site/ui/CoveragePanel.svelte) | Use **Change home**. Check the postcode for an unsupported area or the distributor for a listed network with no reviewed plans. |
| Missing price unit | Inspect the offer and check the rate. Keep it visible. |
| [Download failed](test/showcase/recovery.spec.ts) | Keep editing offline if this session can still calculate for the submitted supply. Show the catalogue age. Otherwise preserve the answers for retry. A failure cannot establish a coverage gap. |

Start battery homes on Balanced. Offer Set and forget and Maximise
earnings without re-entry. Explain the effort and trade-offs in timers,
automation, winter reserve, stability, and income. Respect vetoes.
Households with identical equipment can prefer different routines.
Avoid universal winners, scores, and predictions of actual bills.

## Approximate yearly costs

**2 January 2027 UTC · Two scoped assumptions.** The owner chose
to compare [Tango and Sumo](audit/market/remaining.md) despite
installation or expiry uncertainty. Previously both blocked the
annual price. Exclude Tango’s conditional Type 3–4 communications
fee and show its potential annual cost. On the reviewed January
Sumo flat zero offers only, model no export income on the website.
Keep the expired dates, current rate unknown, and strict study hold.
No permission to roll over a positive export credit.

**2 January 2027 UTC · Only include explicit metering charges.**
An unspecified installation fee used to prevent an annual comparison
except on selected Flow offers. This protected against an understated
bill but also hid ordinary prices when a retailer supplied only a
contact number and a zero minimum. The owner chose to omit unspecified
metering fees across retailers. Explain the omission in plan details.
An explicit range still needs the applicable price. Keep separate
circuit fees and meter eligibility independent. See the
[Brisbane comparison](audit/market/estimates.md#metering-notices)
and [reader tests](src/ingest/conditions.test.ts).

**1 January 2027 UTC · Estimate 365 days at current rates.** The
31 December decision withheld the year if a listed offer or a credit
ended before the comparison did. That avoided assuming a renewal but
hid useful choices. For a battery-only home in 5024 it kept Diamond
Everyday - Daylight out of the picks because of a July end.

The owner chose to [compare active offers](src/national/compare.ts)
using their current schedules for a full year. Show the listed end and
the assumption in plan details. Include an active export credit and a
single current circuit rate ending with the offer. Preserve seasonal
bands and limits. An estimated saving can disappear if rates change.

Keep real sign-up dates. Never reopen an ended offer or assume a new
price for an expired credit. A [verified data correction](audit/market/ovo-ev.md)
can establish current terms for an exact revision. Missing prices,
charges, and permissions remain unresolved. Preserve the original
[date coverage tests](src/national/recurring.test.ts) for strict studies.

The [maintenance decision](#catalogue-maintenance) supersedes the former
requirement that a review cover the whole year. That safeguard aimed to
avoid expired evidence. It also hid a $113.09 advantage because a review
was due in January. In the [same example](src/national/compare.test.ts),
zero export makes switching cost $40.15 more. Both outcomes help the
household decide.

The [AEMC](https://www.aemc.gov.au/energy-system/electricity/electricity-market/spot-and-contract-markets)
describes annual changes as typical for stable retail prices. Treat that
as a working assumption. Follow [revision evidence](#evidence-and-corrections)
throughout the year. The [December check](audit/national/20261231-sources.md#live-feed)
found twelve existing IDs with new end dates.

### What does $50 a year mean?

Keep exact arithmetic in the engine and round only for display.
Two separate decisions use the same number.

| Question | Rule | At exactly $50 |
| --- | --- | --- |
| Does the simplified estimate agree with a detailed calculation? | Aim for ±$50 against an independent calculation with the same tariff, household, and period. Report the error and any changed choice. | Within the modelling target |
| Are two estimates financially close? | Compare the absolute [unrounded difference](src/national/difference.ts) with a configurable threshold. The default is strictly below $50. | Outside the default close range |

The modelling target cannot predict a real bill from ownership and
postcode. A larger gap gives no confidence guarantee. Keep missing
amounts held. Preserve exact ties, order, and crossover calculations.
In the [Battery Rewards and SolarMax example](test/plan-comparison.md#p9-household-api-mapping),
a $1.89 gap is close. The summer export crossover and winter advantage
still help the household choose a routine.

## Uncertain offers and control

**2 January 2027 · Evidence for estimated charges.** Prioritise
missing offers that could change a household's choice. Previously
we withheld the total whenever an additional circuit fee was absent,
except for verified bundled tariffs. This protected against a hidden
fee but left a battery plan with a substantial advantage out of the
[Victorian comparison](audit/market/sheets.md).

The owner approved three treatments for charges.

- **Verified.** Use the exact term within its documented scope.
- **Estimated.** A reviewed primary source can support a specific
  assumption. Include it in comparisons, flag affected picks, show
  what the household should check, and test a plausible alternative
  at fixed demand. Keep the source, dates, decision, and uncertainty.
- **Unknown.** Keep the offer and supported components visible.
  Withhold the whole bill and savings when the evidence cannot
  support a defensible amount.

An omitted field alone never establishes zero. The [first application](src/ingest/circuit-sheets.ts)
requires a matching residential fact sheet with one daily supply
price and separately priced controlled consumption. Confirm any
installation charge. At 3000 a small difference can reverse the pick.
Keep [eligibility](#evidence-and-corrections), permissions, explicit
charges, and unrelated holds independent of any estimate.

**2 January 2027 · One listed supply charge.** Individual fact
sheets established the first estimates but left many similar tariffs
held. The owner now accepts a clearly flagged estimate where the
tariff lists one daily fee and prices a single controlled circuit.
Keep explicit fees and verified bundles first. Preserve multiple
or ambiguous charges. The [replay](audit/market/remaining.md) also
uses the stated 14.28¢ daily GreenPower charge once on matching
$1 weekly bundles. The owner accepts the two-cent annual rounding
difference. Missing tiers remain unresolved.

**1 January 2027 · Recommend an ordinary switch first.** Previously a
condition on a row let the household check eligibility after comparing
prices. In
[2113 and 2321](audit/market/counts.md#which-picks-need-an-eligibility-check)
the opening pick itself could rely on an unanswered question. The owner
chose to keep restricted offers out of default annual and seasonal picks,
suggestions, and switching savings. This can leave fewer choices or none.
Explain the gap and keep the exact offer available for inspection and
bill lookup. A current customer may have access that a new customer lacks.

**2 January 2027 · Separate missing prices from switching restrictions.**
The two tabs kept special sign-up conditions out of Matches, but a
household still had to scan offers without annual prices. The owner
chose [three tabs for P13e.7](ROADMAP.md#separate-unpriced-plans).
Keep Matches for comparable offers. Put offers with an access barrier
in Restricted even if the price is missing. Use Unpriced for the
remaining offers without annual estimates. This adds a tab to search
and makes pricing gaps easier to review. Keep one shared search and
all exact offers. No change to the wholesale pricing deferral.

**1 January 2027 · Separate restricted offers from Matches.**
Showing every plan together preserved inspection, but switching on
a card or EV comparison left the same list count. The owner expects
the unchecked offers outside Matches. Keep them searchable under
**Restricted**. A saved star and a bill lookup survive a settings edit
without granting access. See the [offline check](test/site/conditions.spec.ts).

For [P13e.1](ROADMAP.md#p13e1-eligibility-and-restricted-offers), review
which conditions recur and which a household can answer. Offer those
opt-ins alongside payment discounts, initially off. No extra entry
questions. Keep answers in memory and out of bookmarks. Check all
applicable terms before including a restricted offer. An opt-in cannot
prove eligibility or grant consent. Keep bespoke purchase and membership
restrictions out of ordinary picks. If only one rate is restricted,
preserve any verified ordinary alternative on that plan.

**2 January 2027 · Direct switching.** Treating every new customer
or channel clause as a restriction hid cheaper [ordinary switches](audit/market/switching.md).
Include reviewed direct offers in Matches. The owner includes phone
and in-person channels too. Show how to join and what to confirm.
An existing account or bill cannot prove eligibility for a new offer
or a one-off credit. Keep separate access barriers in Restricted.

**Preserve each useful part of a comparison.** A free refill can matter without a bill. An export schedule can matter with algorithmic purchase prices. Separate imports, exports and rewards. A timed rate alone establishes no premium. Label conditional estimates, state what would change them and hold only amounts that depend on unsupported terms.

Keep advertised terms, eligibility, physical limits, owner willingness, contractual permissions and calculated results distinct. A grid veto may remove the battery refill while retaining the house share. A missing allowance leaves the split unknown. See [FREELUNCH](src/home/dated.md#freelunch-hours).

Treat participation as required on VPP-labelled offers unless clearly optional or specifically reviewed. [Standard ZEROHERO](audit/sapn/README.md#zerohero) allows self-scheduling. Check retailer control, reward access and battery export rights separately. A strategy cannot enrol the owner.

**2 January 2027 · SA self-management estimate.** The January review
held ZEROHERO because GloBird reserves dispatch rights. Its FAQ separates
sign-up consent from connecting an inverter. The owner chose to compare
the [two exact offers](audit/market/incentives.md#self-managed-sa-estimate)
for homes with solar and a battery. Assume self-scheduling, show the
consent check, and exclude event payments. A choice of equipment cannot
grant permission. Keep the estimate visible with No required VPP.
A refusal of sign-up consent still blocks switching. The [scope tests](src/ingest/sa-battery.test.ts)
keep later IDs, changed bytes, and unrelated restrictions outside this
decision.

**1 January 2027 · Explain rewards without more controls.** Test a
change in reward frequency or an optional export premium for one plan
at a time in the [national engine](src/national/request.ts). Show which
benefits enter the estimate and the conditions behind them. Recheck
[replacement offers](audit/market/refresh.md#what-changed-overnight)
individually. The earlier ZEROHERO example cannot establish their terms.

## Evidence and corrections

**Resolve discrepancies one fact at a time.** A matching name, standing status or similar hours cannot establish regulatory coverage. Apply verified requirements within their exact scope and effective dates. Preserve independently verified retailer benefits above the minimum. A daily allowance establishes neither an excess price nor battery access. See [Solar Sharer](audit/sapn/solar-sharer.md#regulated-solar-sharer-evidence) and [Origin’s named rate](audit/sapn/daily.md#origin-standing-excess-rate).

**A valid manual catalogue override is authoritative within its scope.** Apply the resolved fact consistently in filters, prices, and explanations. A refresh must never silently undo it or extend it to changed evidence. Retain original observations and correction history privately. The [Free 4 experiment](audit/p8b.md#reproduce-the-experiment) shows how correcting applicability can change a household's choice. It grants no live approval.

The [AER plan data guide](https://www.aer.gov.au/energy-product-reference-data) describes a changed version number within the plan ID or a new ID for a new iteration. Use the full opaque ID as the primary revision signal. Check endpoint, update, network and postcode as well. Reuse research for a new target and require fresh approval before applying an override.

| Refresh finding | Treatment of a manual correction |
| --- | --- |
| Same target and relevant evidence, including formatting, reordering or unrelated price changes | Retain automatically after identifying the same field and checking its dependencies. Record the new source digest. |
| The source contradicts the corrected value within unchanged scope | Keep the correction and flag the discrepancy for inspection. |
| Material eligibility, unit or structural change, or a missing or ambiguous target | Hold affected calculations for review. A correction may supply a missing value it explicitly covers only when the target entry remains uniquely identifiable. |
| Withdrawal or expiry of a correction | Recompute from current evidence. Retain the history. |
| Complete listing confirms the plan disappeared | Remove it from current offers. Preserve the historical reference and explain its unavailability. |

Prefer deterministic extraction. AI may suggest cited interpretations privately. A [wording review](review/collector.md#what-survives-a-rate-change) can cover several IDs and prices, so even human approval of that note grants no pricing or dispatch authority. Keep household rate edits local and separate from catalogue corrections.

See [the changed credit procedure](review/collector.md#when-a-credit-changes) for the journal. Check [participation and purchase terms](audit/findings.md#before-relying-on-newly-interpreted-offers) against the exact revision even when automated checks find no conflict.

## Shared engine and production frontend

**Own calculations in the shared TypeScript engine.** Node can verify the same rules used in the browser. A narrow catalogue projection keeps raw terms private. The [regional contract](#regional-sample-compatibility) separates release authority from worker rules. The direct Adelaide pilot stays frozen for compatibility.

### Frontend and identity

**Retire the first production page.** The TypeScript page proved the four household journeys, but building it before settling the layout left two interfaces to maintain. The owner chose to retire it now, accepting a gap in end-to-end website coverage. This supersedes keeping that page as a working baseline. The former implementation and page tests are in Git at `6d7708f`. Preserve the [worker checks](TESTING.md#national-comparison-and-validation) and [household acceptance cases](test/plan-comparison.md#four-household-acceptance-cases).

**Keep detailed household choices in memory for this visit.** The [bookmark exception](#privacy-and-transparency) supersedes the original memory-only choice for postcode and equipment. Revisit this choice if households struggle to re-enter detailed settings.

**Build from reviewed components.** The owner approved the [Storybook experience](showcase/Comparison.stories.ts) for [P12 production integration](ROADMAP.md#p12-build-the-website). The built site passed local checks for [fictional examples](audit/findings.md#frontend) and [real plans](audit/national/private.md#private-acceptance). Use the [local journey checks](ROADMAP.md#household-observation) for P13d. Use Svelte, strict TypeScript, the green and gold Eucalyptus identity, and locally bundled Nunito Sans. Preserve the sliders and validation from reviewed controls. Use Storybook for development and the [Adelaide prototype](design/prototype.md#try-the-historical-prototype) for interaction comparisons. Neither ships with the website.

**Use the Balanced version of [Day shift](design/eucalyptus.md#day-shift).** Enket takes **en** from *energy* and **ket** from *market*, inspired by Japanese shortenings. The owner chose the stepped sun and custom lowercase lettering. The steps echo changes in electricity prices through the day. Keep the same mark from first visit through comparison, whatever battery routine the household chooses.

### Comparison layout and sorting

**Keep three equally visible choices.** A household may switch seasonally. Summer export credits and winter purchases can favour different plans. The annual estimate assumes one plan all year. Two seasonal picks cannot establish that switching twice is possible or what it would save.

**Keep one full-width [seasonal chart](design/comparison.md#cost-by-season) below the table.** The owner preferred the Adelaide daily bars and a short switching comparison. Reading the export crossover curves required interpreting both the price scale and the amount of spare solar offered. A second sale control duplicated Battery preferences. Leave the curves out of the interface and preserve the engine’s crossover results and tests.

**Keep one [Sell row](design/eucalyptus.md#price-bands).** Separate
rows originally made overlapping rates legible. In the eight distinct
export schedules with battery rates in the 31 December sample, matching
credits looked like two payments. We combined those matches. The owner
confirmed that the comparison should also keep one Sell row when
rates differ. For a battery household, show the battery rate during
the overlap so it can assess the next export. Read the direct solar
rate for those hours in details. Keep the full terms, quantities,
eligibility checks, and billing separate. Test both [overlapping
schedules](test/showcase/clock.test.ts) and [comparison row
heights](test/showcase/comparison.spec.ts).

**Put quick filters beside the results.** In the owner’s recording, Free charging took nine rows to six with all three picks unchanged. The rows were out of view. Keep filters directly above the timelines. One matching set drives picks, savings, timers and rows. A filtered current plan remains the reference. Filtering grants no consent.

**Browse ten plans at a time.** Suggested limited rows per retailer
to surface different choices. In the 5024 solar and battery example,
eleven of the twelve suggestions were already among the cheapest
twelve. Curation hid some cheaper versions and introduced a third
view alongside the picks. The owner chose [Matches and Restricted](design/comparison.md#browsing-plans)
with one search, ten more rows at a time, and a way back to ten.
Keep all filtered matches in the calculation. Explain eligibility in
the row and separate checks from calculation assumptions in details.

**Compare from the [shortlist](design/comparison.md#compare-shortlisted-plans).** The owner chose to keep the main comparison compact. Reserve the action for at least two matching stars. Keep the shortlist uncapped and compare two to four exact versions at a time. Give two plans precise differences and larger selections a lowest estimate for each period. Choosing a subset must preserve the stars, reference, and household settings.

**Start with the cheapest annual cost.** This supersedes retailer-first ordering and the separate sort menu. Sort directly from the headings so a household can compare seasons quickly. Search all tabs locally. Show the current plan in its normal sorted position. Keep its selector and supported differences available outside the filters. Retain exact [current-plan lookup](site/ui/PlanLookup.svelte) and manual rates for comparison with a bill.

### Expanded plan summaries

**Separate plan prices from household eligibility.** The previous per-row label reminded everyone that Enket cannot verify an address. A second warning appeared whenever the model sold stored solar. In [2040](audit/market/prices.md#evening-exports-in-2040), this asked the household to confirm a published battery credit. A similar question could appear in the savings summary. The owner chose one availability note for the comparison. Give the action behind the estimate, show specific conditions when the plan opens, and reserve warnings for a gap that could affect the choice. Keep restrictions visible on the row. Removing the label grants no eligibility, permission, or consent. The [worker](src/national/access.ts) still treats these as separate questions.

**Pair the benefit with the condition that could change the choice.** During production integration, derive **Main offer** and **Key condition** from reviewed, structured terms for the exact plan version. Use a consistent priority to select the benefit most relevant to the household and the condition that affects it. Omit either field if the evidence does not support it. Keep eligibility warnings and unresolved terms visible separately.

See [mainOffer](site/offers.ts) for the priority and the [zero-export case](test/site/offers.test.ts) for how the headline changes. The [Storybook descriptions](showcase/plan-guide.ts) apply only to fictional examples.

## Tariff schedules

**Help a household choose a shortlist.** The owner wants a guide using explainable example days. Give each plan the same underlying household needs, solar and flexibility. A plan can change when electricity is bought, stored or sold. Charging already responds to prices. Keep ordinary appliance timing fixed in annual estimates until we can explain how much a household can reasonably move and when. A flat bill needs no timer. A blank Sell default means unknown, while an explicit zero prices that use.

**Match the units on the clock.** The owner chose cents per kWh in the [Svelte bill editor](site/ui/HouseholdRateEditor.svelte) for ordinary, timed, and excess rates. Daily supply stays in dollars. Keep the worker’s rates in AUD. The [conversion tests](test/showcase/bill-input.test.ts) protect six decimal places in cents, equivalent to eight in dollars.

**Cap displayed figures at two decimal places.** The owner wants shorter labels. Earlier details showed every digit to help match a bill. Keep that precision in editable fields, source prices, and calculations. Two displayed rates can now look alike while their annual estimates differ. The [rate labels](design/eucalyptus.md#price-bands) distinguish a tiny positive credit from zero and an unknown credit.

**Use one development catalogue.** There are no live plans to migrate. Rebuild examples in [one format](ARCHITECTURE.md#scheduled-regional-terms-and-household-rates), preserving independent checks and the historical research. Changes to projected terms require their own review.

**Give every plan the same charging rule.** Use the same hourly generation and household needs on all plans. Balanced and Maximise earnings use the cheapest supported refill opportunities with room before the evening, after household demand, solar, shared limits and losses. Set and forget skips paid charging. Keep the [worked comparison](design/tariff-schedules.md) separate from forecasts of any household’s bill.

**Use [city and month](audit/national/solar.md#hourly-solar-guide) to estimate when panels produce.** The earlier decision to move one summer hour to 08–09 avoided double counting in a coarse example. It also missed evening self-use. Use the original local hourly sunlight where a city is assigned, keeping the daily totals and the 16–20 load. Meet demand within the hour before costing the residual. The original 16:00 solar cut-off prevented earlier sales from using future sunshine but also discarded useful charging opportunities. Keep the 16:00 cut-off for grid top-ups only. Reserve surplus solar whenever it can meet later evening or overnight demand. Use any further surplus for eligible later sales within the chosen routine and available space. Export what remains within the connection limit. A repeating example gives no extra credit for filling a battery without a later use. Unmapped sites with a supplied yield and fixed synthetic examples retain the coarse bands.

**Keep grid limits simple.** Leave whole-home import blank unless known. The prototype's 6 kW assumption could force charging into dearer hours and overstate bills. Keep an optional, editable connection cap shared by appliances and battery. Explicit zero prevents imports. A blank field removes that constraint only. It cannot establish a free allowance, authorise charging or change equipment limits. Use 10 kW as an editable export example for solar homes. Zero stops exports. The owner chose fixed inputs for comparison. Leave network-specific defaults and varying grid limits out of scope.

**Protect the minimum battery charge at all times.** The comparison leaves this energy untouched even when the house needs power overnight. Protect 10% of usable capacity by default. A fixed 2 kWh treated small batteries very differently from large ones. Apply losses only to energy actually moved.

**Keep the chosen minimum percentage when resizing.** The owner chose a [percentage slider](site/ui/SystemSettings.svelte). Keep that percentage, including 0%, and show the corresponding kWh for each battery size. A smaller battery will protect fewer kWh. Recalculate from the chosen percentage on each resize to avoid rounding drift.

## Modelling scope

**1 January 2027 · Bound demand and expiry work.** Prioritise clear
rules that change a choice. Preserve supported components when a peak
charge is unclear. Keep shorter examples when rates expire. Never
assume a successor rate. Seek an owner decision before adding complex
demand or expiry rules, with evidence of a widespread effect on choices.
These [unresolved terms](audit/market/nation.md#remaining-decisions)
still need a traceable outcome.

**Test whether the choice holds up.** A household may adapt its use to a plan or battery size. Compare the same needs and flexibility across offers and let prices and equipment change the routine. Vary one plausible assumption at a time. Explain which plan or timer still suits the home, what could change the answer and which terms remain uncertain. Add detail only when it changes a meaningful decision, such as whether an evening sale is worth the effort. Keep [exact comparisons and evidence checks](#approximate-yearly-costs) even when the advice is approximate.

**1 January 2027 · Start with a whole day of regional use.** The [midday example](audit/market/household-use.md)
kept a common evening and overnight allowance because three literal
four-hour windows would omit half the day. The [timing review](audit/market/flexible-use.md)
found that this could change plan choices and hide a winter shortfall.
Use [four seasonal profiles](audit/market/whole-day.md) for mapped supplies
with or without panels. Keep the three-window example for historical
checks and unassigned supplies.

**1 January 2027 · Edit daily averages.** The original sliders isolated
midday heating, evening use, and one overnight allowance. Once the
[whole day](audit/market/whole-day.md) mattered, those controls left
twelve hours fixed and made the totals difficult to reconcile. The owner
chose [seasonal consumption and generation](design/comparison.md#household-settings)
in kWh/day. Scale each half-year's underlying hours together. Users can
enter totals from an energy app. They lose the ability to isolate an
unusual time of use. Keep estimates conditional and compare identical
demand across plans. No new appliance scheduling or meter history input.

**2 January 2027 · Use available charge in clock order.** The earlier
proportional allocation kept each period independent of tariff splits.
It could buy at 8 pm while saving energy for 11 pm. In the
[SA study](audit/market/evening-use.md#the-8-pm-boundary) that lost a
daily reward. Serve each interval up to its inverter limit until the
available charge runs out. This can leave dearer purchases later.
Keep the same reserve, refill, and sale rules on every plan. No forecast
of when an individual controller decides to discharge.

**2 January 2027 · Check close battery choices.** A single average
can hide an expensive evening. In [5024](audit/market/evening-use.md),
changing only the heating and cooling pattern reversed a close choice.
Keep the daily controls, estimates, and rankings. Flag a cheaper
alternative under the three-day mix without asserting how frequently
such days occur. Do not add appliance settings or weather forecasts.

**Count overnight needs once.** The daily total includes typical overnight
heating and cooling. Protect the minimum charge, then allow for later
household demand before selling stored solar. Keep the charge floor
separate from consumption in [battery preferences](design/comparison.md#battery-preferences).
A second overnight reserve could count the same demand twice.

**Start with editable monthly examples.** Historical NEM12 flows reflect the old controller. They cannot uniquely recover gross demand, solar production and battery behaviour under a different plan. Keep [trace simulation](src/comparison/README.md) optional. Compare ending charge as well as cash flows. In the [winter example](src/dispatch/blocks.md), selling 6 kWh earns 90¢ but saves only about 8¢ on net energy and leaves 3.6 kWh less stored.

The owner paused retailer-specific settlement after the [P7g exercise](review/exports.md). Resume only when a concrete household choice depends on it. Keep [supported recurring discounts](site/ui/HouseholdSettings.svelte) separate from one-off credits. See [feature backlog](BACKLOG.md).

## Regional evidence and rollout

**1 January 2027 · Design for households across Australia.** Adelaide is the original worked example. Give its plans, climate, and household routine no special weight in the national comparison or in deciding which gaps to tackle. Compare [what households can do on each supply](audit/market/national-scope.md), including places where changing a routine is the practical choice. Check how different seasonal use affects the result before treating an example as representative. Keep the same household needs across competing plans.

**1 January 2027 · Limited supply is an acceptable outcome.** The owner accepts the narrower product in WA and the NT. Give households the supported tariff or routine comparisons there. Improve other areas where the evidence permits, and show gaps honestly wherever coverage remains limited.

**1 January 2027 · Compare every applicable residential electricity plan.**
The owner wants all plans compared, with specific exclusions. The
31 December approach prioritised giving more households an early choice
and allowed partial coverage at beta. It spread a few prices across many
postcodes. In the [January replay](audit/market/breadth.md), a home with
solar and a battery could compare different retailers on 2,559 supplies,
yet only 41 revisions reached any annual comparison. A small selection
can miss the best ordinary offer. It is insufficient for beta.

Start with the whole residential inventory. Account for every revision
on each supply for each home. Apply exclusions as narrowly as the evidence
allows. Record the reason, source, scope, and decision date. For example,
an ended offer is outside today's switching comparison. A verified
solar requirement rules out a home without panels. A plan closed to new
customers can still be a bill reference. Keep uncertain offers visible.
An unanswered meter question, missing data, a failed collection, or an
unsupported calculation leaves work open. A list of names, a second
retailer, or a sample passing price tests cannot close that work.

Prioritise by household impact within the full inventory. This costs more
in interpretation, review, and delivery. Check [coverage](ROADMAP.md#compare-every-applicable-plan)
at each refresh. Keep limited comparisons and supply gaps explicit,
including WA and the NT. No percentage target applies.

**1 January 2027 · Describe the actual limits.** The selected-plan
label protected readers of an earlier sample. With every applicable
offer in scope, the owner chose to retire that label and the blanket
partial-coverage warning in
[P13e.7](ROADMAP.md#p13e7-comparison-clarity-and-usability).
Keep the beta identifiable. Explain gaps by supply, offer, and home.
Accounting for every offer cannot establish a price or eligibility for
each one. Preserve the private and fictional labels.

**1 January 2027 · Beta scope.** The owner deferred wholesale pricing
and retained [subscriptions](ROADMAP.md#p13e4-subscription-plans).
A wholesale estimate would depend on an agreed interval price series
and period. Keep these offers visible and count the pricing exclusion
separately. A household may have cheaper options outside the ranking.
Keep subscription allowances, excess, fees, and control in scope.
Test that unsupported amounts stay out of recommendations.
[Other deferred features](BACKLOG.md) stay outside the launch sequence.

Keep the [four journeys](test/plan-comparison.md#four-household-acceptance-cases), [supply checks](test/site/supply.spec.ts), and independent price checks. An unsupported supply needs an honest gap message. Withhold a misleading result or exclude the affected scope while other verified comparisons proceed. The [release checks](review/release-readiness.md#household-acceptance) and separate production approval still apply.

**31 December 2026 UTC · Informal feedback at beta.** The owner will test this hobby project by sharing the link in private groups and with friends and coworkers. This supersedes the separate pre-release household sessions. Those sessions were intended to measure time to a useful shortlist and find misunderstandings before launch. Use [local comparisons and accessibility checks](audit/market/experience.md) to catch errors and retest fixes. How quickly a person can choose and explain a plan unaided remains unknown. There is no recruitment, participant timing, or feedback quota. Keep any voluntary comments separate from site visits.

**One public beta.** Anyone with the [national beta](ROADMAP.md#p13-harden-and-run-a-public-beta) link can use it, including people who receive a forwarded copy. All public release checks apply from day one. The private sample stays local.

**One production engine for Australia.** Select [cases](ROADMAP.md#p11f-representative-australian-tests) by household decision, tariff structure, and supply conditions. Apply geographic restrictions from evidence. Keep names and IDs for provenance and saved choices. A name alone cannot select a calculation.

**Superseded for new work.** The SA pilot let us examine complex choices on one network. On [16 other routes](audit/regional/comparison.md#2-make-every-result-discoverable), useful examples disappeared from rankings. Accept extra regional review work and move the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) to independent national tests. Freeze earlier study populations to expose regressions. Report expanded outcomes alongside them and separate review time from engineering.

Include WA and NT through [supplementary tariff sources](ROADMAP.md#p11c-nationwide-tariff-coverage). A region with limited switching can qualify through useful comparisons of available tariffs or battery strategies on the existing tariff. Identify unsupported service areas explicitly. Measure household usefulness separately from retailer counts and annual price coverage.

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

**1 January 2027 · Price-reset evidence remains open.** At the start of
[P13e.8](ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance),
show the owner what changed between real captures, what a multi-retailer
rehearsal tested, and how much human review each required. Decide then
whether the evidence is sufficient. Keep the real substantial price
change requirement until the owner approves a replacement.

**31 December 2026 UTC · Show age and let the owner choose when to refresh.**
The owner expects regular updates, possibly monthly. No interval is
compulsory. Collection and publication remain manual.

| Evidence | Consequence |
| --- | --- |
| Age, source observation, or review date | Show it with the last verified comparison. Warn that prices may have changed. Age alone cannot block activation. |
| Failed collection | Show the failure. Keep the verified edition and hold the replacement. |
| Offer end, credit dates, withdrawal, or regulatory limit | Apply the actual boundary to that revision or benefit. Recheck the exact terms on refresh. |
| Time limit on a signed permission or individual correction | Respect its explicit scope and dates. |

The [operator](src/ingest/update.ts) reports the earliest listed offer end
for planning. Manual activation still requires approval.

**Why automatic cutoffs were retired.** Weekly checks, monthly deadlines,
and automatic review expiry aimed to limit reliance on stale prices.
All 9,455 entries in the [private price comparison](audit/market/prices.md#household-results)
shared an internal 1 February date. One missed review could hide every
estimate, including unchanged tariffs. One old listing could also block
an otherwise approved update or rollback.

**Why scheduling can wait.** P11 originally required a scheduled build
to demonstrate repeatable delivery. The [regional review](audit/discovery/regional.md#local-performance)
measured local comparisons but left national review effort unknown.
The owner accepted the [tested manual path](ROADMAP.md#p11d-static-publication)
despite potentially longer gaps between discoveries. Retain validation,
applicable expiry checks, failed refresh handling, and rollback checks
if automation follows.

### Showing alternatives without a price

**1 January 2027 · Keep gaps visible in approved editions.** A household
may find a cheaper plan among the listings Enket cannot yet price.
The original restriction kept private inspection material out of
releases. Every network file in the January rehearsal triggered that
restriction. Even a signed and independently reviewed edition would
have failed. Dropping the warnings would have made the remaining
estimates look more complete than they were.

Review names and gap text for public display as part of the exact
[edition](review/editions.md#national-edition-pass). Keep raw material
private. Approval to display a listing grants no price, eligibility,
or permission to switch. The [operator tests](src/ingest/update.test.ts)
exercise this distinction with disposable authority. The
[removal check](src/ingest/edition.test.ts) protects an exact withdrawn
revision even if it comes back without a price.

### Manual static publication

Use [two separate checks](review/README.md#catalogue-checks) for local releases. A code-reviewed snapshot fixes the exact public projection, including routes and attribution. A human signs the change from the observed pointer with references to private reuse evidence. This prevents a new digest, test decision, or collection run alone from changing the catalogue. The cost is key custody, a fresh decision even on rollback, and an explicit update of the reviewed pins when coverage changes.

Trust the controlled static origin for the pointer. The browser checks
compatibility and integrity, with no signing key or private approval in
the worker. Apply the [independent comparison decision](#independent-plan-comparisons)
to the reviewed output. Local tests do not establish a hosting provider,
public key infrastructure, schedule, or public launch.

## Static checks

We chose [Oxlint](.oxlintrc.json) for fast local feedback, built-in TypeScript rules, and a small configuration. No ESLint-specific plugins are required. Its current parser and scope checks can miss a discarded refresh promise that strict TypeScript also accepts.

**Keep [type-aware linting](TESTING.md#type-aware-lint-review) advisory.** In the trial based on `87852c3`, Oxlint 1.99.0 with `oxlint-tsgolint` 7.1.2000 caught a deliberately unawaited catalogue refresh. The promise rule was clean on 145 non-test files in `src/`. Median wall time over five local runs was 299 ms for this rule alone and 51 ms for ordinary lint on the same files.

The wider trial flagged 1,450 Node test registrations. The companion could not load the Svelte content mapper. Across non-test `src/` files the switch rule flagged six switches with default branches, and strict boolean checks produced 207 findings. Some checks deliberately group zero and absent flows when deciding whether a [routine needs an action](src/national/recurring.ts). Keep normal lint, compiler checks, and Svelte diagnostics in CI. Revisit broader enforcement when the mapper works and the rules distinguish these cases.

## Regional sample compatibility

**Current path.** Use [`regional-8`](ARCHITECTURE.md#national-household-contract) for new comparisons. Trust reviewed membership and routing. In the [historical 2250 case](src/home/regions.test.ts) a household must see Endeavour even when only Ausgrid has examples. A worker can verify structure, scope, dates and file integrity. It cannot prove all neighbours were included or a rate was transcribed correctly. Check exact projections and candidate sets against original evidence. A supplied manifest and recomputed digest cannot authorise a tariff.

**Superseded regional formats.** Only matching loaders and files can work together. Reject mixed generations and incompatible replacements. Keep the last compatible pair and its own age on failure.

| Change | Why the previous approach fell short | Replacement and cost |
| --- | --- | --- |
| P9 embedded tables → `regional-2` | At `77b5572` even a synthetic new standing revision failed `reviewedKeys` after rebinding its digest. Each addition needed a new worker. | Move completeness checks to [release review](audit/discovery/regional.md) with `timers-1+adelaide-39`. Keep [loader checks](src/home/regions.test.ts) for the data boundary. |
| P11a → `regional-3` | Adelaide needed source bindings and daily reviews. | Bind reviewed terms including holds separately from transport bytes. [Review both inputs](src/home/regional.md#adelaide-evidence) and preserve the inner result. |
| P11b → `regional-4` | A file date hid older details and could outlive a correction. | Store per-key observations, credit bounds and fallbacks with `timers-2` and unchanged `adelaide-39`. Extra bytes let [offline edits](test/integration/ingest/managed.test.ts) warn on age, enforce cutoff and retain a pin until removal. |
| P11c → `regional-5` | [Broome and Darwin](audit/regional/tariffs.md#household-choices) needed town confirmation and manual schedules. | A new loader supports [small timing comparisons](src/home/regional.md#national-strategy-examples) under their own evidence and deadlines. Missing units permit energy differences only. Annual coverage stayed unchanged. |

### Adelaide compatibility

The two-argument `compareHome` has no independent membership input. Removing frozen `home-39` guards would let new revisions borrow the pilot review. Keep the [direct pilot](src/home/README.md#compatibility), scenario API and historical signed releases separate from the national worker.

### One national household comparison

The [P11f failures](audit/national/draw.md#household-discrepancies-at-p11f) superseded `regional-5` for new comparisons. One file type per network tied recurring offers to a postcode and hid other useful examples. Mixed terms require fresh projection and review. No prices, enrolment, quotes or approvals transfer automatically.

Keep [scoped VPP evidence](#uncertain-offers-and-control) and flag contradictory compulsory wording. Refusal or disputed enrolment blocks switching while preserving inspection. Rank examples for one day separately from years. [Validation](audit/national/validation.md#acceptance-review) retains historical differences.

### Conditional prices and partial costs

A comparison can change when a home has a separate hot-water circuit
or qualifies for an EV rate. The [January replay](audit/market/nation.md#revised-comparisons)
found reversals under both conditions. Preserve the same consumption
and available storage. Treat the overnight split as a sensitivity,
withhold the whole bill when its supply price is unknown, and show
known metered purchases separately. Exclude those amounts from picks,
savings, and annual gaps. No scenario confirms a tariff or permission.

An annual card period can conflict with an explicit daily quantity.
Previously the reader withheld every such tier to avoid inventing daily
free energy. Require the quantity to match the free block, the stated
hours, the local clock, and a separate excess price. Generic daily
availability cannot prove a reset. Keep the raw period, the exception,
and its [boundary tests](src/ingest/tracks.test.ts).

The [stored sale calculation](src/national/dispatch.test.ts) previously
required even the excess price to beat the forgone direct credit.
A shared premium may be worthwhile even when the excess fails that
test. In the verified evening window, reserve direct exports against
the cap first. Offer only profitable remaining storage from earlier
solar. Preserve the existing profitable-tail rule for other offers.
Keep exact corrections scoped to the reviewed source and network.

### Reading a free allowance beside the rate card

An unknown free allowance can prevent the household from estimating even
ordinary daytime use. [Current product evidence](audit/market/nation.md#additional-product-evidence)
can establish a first tranche on a matching version when the rate array
omits the quantity. Price household use first. Withhold a required excess
price unless the terms identify it. Never use a fair use warning alone
as a marginal rate. A separate register, an automated charge, and an
export instruction each need their own checks.

An evening export allowance expressed as a daily average over a bill
includes direct and stored exports on the same meter. Previously a
rate block lacking a numeric volume could hide that limit. Use the
matching description and excess rate. Budget the timer daily and
[calculate the bill](src/national/recurring.test.ts) with the shared
average. Different actual bill dates may change the result.

## Owner offers

**1 January 2027.** The owner wants the widest useful comparison.
[Private owner offers](review/owner-plans.md) supply authoritative
terms for a missing plan within its declared scope. The catalogue
keeps its identity separate from regulatory revisions.

## Flow and evening pricing

**1 January 2027.** General
market plans with [Flow's listed usage estimates](audit/market/estimates.md)
can enter annual and seasonal comparisons. Previously the unknown
monthly adjustment held the entire bill. Explain the assumptions and
possible meter costs in the details. The example cannot predict
wholesale settlement or establish permission to control a battery.

## Statewide estimates and legacy solar credits

**1 January 2027.** The owner wants [Battery Rewards](audit/market/battery-rewards.md)
included beyond the quoted address. Previously the quote was held
to 5000 because other addresses lack a verified price. Preserve the
quote and identify the assumptions in each estimated owner offer.
Only explicitly listed postcodes share terms. Unlisted areas remain
outside the comparison. Keep evidence private and honour changed
or withdrawn scopes.

Assume no [legacy government feed-in tariff](audit/market/eligibility.md#legacy-feed-in-schemes)
in standard results. Retain the condition in details, alongside separate
meter requirements. Never count a legacy payment or waive another
qualification.

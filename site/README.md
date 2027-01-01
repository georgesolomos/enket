# Enket interface

[Open the comparison in Storybook](../design/eucalyptus.md#component-showcase) · [UI plan](../design/eucalyptus.md#comparison-layout) · [Household journeys](../test/plan-comparison.md#four-household-acceptance-cases)

The reusable [Svelte components](ui/) are the active interface. [Comparison.svelte](../showcase/Comparison.svelte) combines them for review with fictional plans. The [website](main.js) mounts the same entry form. The [shared configuration](../vite.config.ts) bundles local artwork, Nunito Sans, and the national module worker. See [local commands](../README.md#working-on-the-interface).

[Start with a blank home](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit). Use **5000** and either answer for each ownership question. [Change home](../design/eucalyptus.md#first-visit) lets you revise the same comparison. Try **2113** or **6725** for [network and town confirmation](../design/eucalyptus.md#network-and-town-confirmation). Compare **0872** and **2648** for [coverage gaps](../design/eucalyptus.md#coverage-panel).

[Compare without a current plan](http://127.0.0.1:6006/?path=/story/plan-comparison--without-current-plan) or [start with Base](http://127.0.0.1:6006/?path=/story/plan-comparison--quick-filters). Change a heading to reorder matching rows. Open a pick to inspect the exact plan and check the timer before changing a routine.

## What stays local

- [Model types](model.ts) follow the national worker response. [Formatting](format.ts) preserves the difference between a missing price, zero, and a sub-cent amount.
- [Editable examples](../showcase/savings.ts) compare the same household against an in-memory catalogue. [The worker](../src/national/worker.ts) remains the production calculation boundary. The website receives results through [worker messages](session.ts). It includes no Storybook code or example data.
- [Recovery](../design/eucalyptus.md#update-recovery) uses one [in-memory session](../showcase/visits.ts) per landing story. The [notice](ui/CatalogueNotice.svelte) and the editable comparison use the same verified edition at a fixed example time. Only a matching result allows offline comparison.
- The website keeps detailed settings, rates, and the shortlist in memory for this visit. [Current plan lookup](../design/eucalyptus.md#current-plan) keeps the exact reference independent of table filters.

## Local private preview

After [setup](../README.md#setup-and-checks), run `mise exec -- npm run preview:site`. Open [the local site](http://127.0.0.1:4174/) and stop with Ctrl+C. The command rebuilds the site. The [loopback harness](../test/site/server.ts) serves a [fictional national catalogue](../test/fixtures/australia.ts) separately. Normal `preview` serves only the site, so without catalogue files a comparison reaches recovery. No real data or approval is involved.

The site uses the device clock. Examples generated on 28 December 2026 show their age. Only applicable offers remain visible. The [browser tests](../test/site/fixture.ts) fix 29 December 2026 at 04:00 UTC for reproducible prices. Try **2113** for two different networks, **6725** for town confirmation, **0872** for unsupported supply, and **2648** for two coverage gaps and an offer with a missing unit. **0800** works beyond the landing story’s list.

### Catalogue wording

[Static HTML](catalogue.js) selects the wording. The normal build, an unknown marker, and Storybook use fictional examples. The loopback server marks the private sample with `data-catalogue="private"`. Only an explicitly marked `data-catalogue="beta"` document says **Enket beta · Selected plans only**. This label changes no file, permission, or calculation. Bookmarks cannot select it. The [built test](../test/site/catalogue-copy.spec.ts) supplies the marker to an isolated browser with fictional data. No live beta is enabled. Check the label against the actual cleared files in the [release review](../review/release-readiness.md#household-acceptance).

The [catalogue notice](ui/CatalogueNotice.svelte) explains once that plan availability depends on the address, meter, and network tariff. It stays above the shortlist and limited comparisons. **Plan conditions** shows the offer’s specific terms when expanded and in the shortlist. **Plan info** lists applicable battery and export permissions. A reviewed price alone cannot establish whether an individual connection qualifies.

### Compare and revise

Yearly estimates apply the listed rates to a full year of household use. Actual prices can change. See **Calculations** for the dates and **Plan info** for the review date. An [older review](../DECISIONS.md#catalogue-maintenance) still supports a comparison. A genuine offer end or missing credit can limit the estimate.

Enter **5000** with both systems and leave both sizes blank. Compare Export with Reward, open the winter pick, and inspect Calculations. The two displayed sale quantities belong to different seasons. Change **System settings** to 1 kW grid export and then zero. The [four journeys](../test/helpers/households.ts) check the independent worked expectations in both the site and Storybook.

If an edition leaves only limited examples, the rate menu and all four quick filters disappear together. The comparison ignores those filters while keeping the saved settings, exact reference, stars, and charging choices for that supply.

The [rate menu](../design/eucalyptus.md#usage-rates) beside the plan count starts on **All rates**. The fictional Adelaide example shows nine plans with five yearly estimates. Selecting **Time of use** leaves six plans with the same five estimates. Select **No controlled load** in the home summary to check the assumption. Choosing **Yes** removes whole-home estimates and picks.

To try the [battery routines example](../design/eucalyptus.md#battery-preferences), start with the same home at its default limits. Star Base, Reward, and Discount, then choose **Shortlist · 3**. Switch presets and watch the charging preference, stored solar sale limit, and annual pick change together. Open **Adjust preferences** to vary one setting at a time.

On Base, change only winter solar generation to 0%. **Calculations** compares Balanced ($420.92 per year) with Set and forget ($539.68). Both use free charging. The $118.76 difference depends on setting an extra paid top-up timer. Neither sells stored solar. At 100% winter generation that extra timer drops out.

Use **Add my current plan** to find an exact ID or enter prices including GST. A filtered reference still supports differences. An unsupported reference cannot supply a saving. Star plans and open **Shortlist** to compare two to four. The [built checks](../test/site/choices.spec.ts) cover the sixteen filter combinations, a seasonal winner outside the annual pair, joint leaders, the paid winter timer, and changing supply.

### Bookmark a home

After **Compare plans**, bookmark or copy the address. For example, [a home with both systems](http://127.0.0.1:4174/#postcode=5000&solar=10&battery=32) uses 10 kW solar and a 32 kWh usable battery. Zero means absent. Leaving an installed size blank writes its example size. **Change home** clears the fragment while you edit. Submit again to update it.

Anyone with the link can read the three numbers. Your browser may save them in history or sync them between devices. Enket keeps them out of network requests. The local preview address works only where the preview server is running.

Opening a link starts a new comparison using the current catalogue and default settings. Prices can change. Confirm the network or town again when asked. The link carries no bill, reference plan, filters, shortlist, or other preferences. An invalid link returns to a blank form without requesting plans.

### Updates and privacy

The [worker session](session.ts) refreshes when you submit a home, confirm a supply, or retry. It sends no settings to the host. The host sees ordinary requests for the site, the latest catalogue pointer, a snapshot, and the selected regional file. The file can reveal the region. After a successful comparison you can change the home’s settings offline. Keep the page open. Reloading starts again from the link and needs a fresh download.

If an edit fails, the previous figures still describe the last successful settings. Restoring those settings clears the warning without a download. **Try again** checks for a new edition and applies the draft. Losing the worker also loses its offline catalogue.

If the update fails, the device can reuse only a compatible verified supply. Check **Catalogue details** for the edition, generation time, and source ages. Your device clock affects the age. An offline comparison cannot reveal a new withdrawal. After a verified withdrawal a missing reference stays unavailable until you choose another one. If no compatible supply has loaded, retry from the saved answers.

### Limited offers

The [example day](LimitedOffer.svelte) checks the usual routine and moving appliances separately. At a 1 kW grid import limit, an 8 kWh evening exceeds six hours of capacity. Moving 3 kWh to midday leaves 5 kWh in the evening. At 20¢ for midday and overnight use, 40¢ in the evening, and $1 supply, the day costs $4.80. At 0 kW neither routine fits. An hourly comparison with missing units can only indicate which listed rate would be lower if both were per kWh. Neither example establishes a yearly cost.

## Main offer and Key condition

In **Catalogue details**, duplicate plan names include the retailer, exact plan ID, and version date. Equipment requirements are separate from choices you declined. A stored sale requirement alone does not specify the source of the energy. Check any payment conditions even if only the direct debit discount applies.

[The offer guide](offers.ts) describes the exact row. It ignores names, retailer identities, and neighbouring versions. Its priority is the action the household may need to arrange. It does not estimate which feature is worth the most.

1. Start with a stored sale used on a priced day, with its daily tier, local hours, and subsequent rate. Otherwise show a positive direct credit used by this home and the hours it covers. Both need solar, export capacity, and reviewed credit dates.
2. Next show a reward reflected in the day’s estimate, with the evening purchase condition, then a payment discount reflected in that estimate, with the payment terms.
3. Otherwise show reviewed free hours with their shared allowance and excess rate. State which limit or rate is unknown. Leave unsupported summaries out. A blocked or inactive version gets no promoted benefit. Keep restrictions, eligibility checks, and unresolved prices separate.

In the [fictional examples](../test/site/offers.test.ts), the Reward tier pays 15¢ for the first 2 kWh daily and Discount pays 30¢. Limiting export to 1 kW leaves Reward’s stored sale useful. At zero, its daily reward for avoiding evening purchases becomes the relevant condition. Export falls back to its free window. A single repeating local tier can support the same explanation. Variable schedules need dated examples.

[Clock bands](ui/household.ts) retain both sources for the shortlist. The [timeline](ui/clock.ts) shows matching export rates once. In the [shared limit example](../test/site/scheduled.spec.ts), direct and stored solar together earn 27¢/kWh for the first 5 kWh from 17:00 to 21:00, then 6¢/kWh. The battery has no second allowance. Check the window beside each allowance. A household-only window cannot establish a battery refill.

In the [scheduled example](../test/site/scheduled.test.ts), both offers pay 12¢ for direct solar at 09:00–15:00 and 4¢ otherwise. At 25% winter generation, only the uncapped 11:00–15:00 window supports a yearly estimate. The second plan’s allowance is unknown. No household preference establishes permission. [Dated examples](LimitedOffer.svelte) distinguish listed hours from conditional ones on the comparison date and the January and June examples. Each date outside the revision stays unavailable. The disputed 3062 opening has 13.3 kWh of room in June with storage alone, without a usable tariff or instruction to charge.

### Evening exports in 2040

Try [2040 on Ausgrid](http://127.0.0.1:4177/#postcode=2040&solar=10&battery=32) with the [private preview](#real-plans-on-this-mac). In the 31 December sample, [Origin Battery Earner](https://www.originenergy.com.au/solar/battery-plans/) lists 29¢/kWh from 17:00 to 21:00 and 3¢/kWh otherwise. The [Ausgrid offer](https://cdr.energymadeeasy.gov.au/origin/cds-au/v1/energy/plans/ORI1206296MRE1@EME) covers the postcode. Its network tariff, metering, feed-in scheme, and system limits still matter.

With 10 kW of solar, 32 kWh usable, and the NSW midday example of 2.8 kWh in each season, Balanced estimates a $511.91 credit for the year. Under **Adjust preferences**, move **Spare stored solar to sell** from 50% to zero. The estimate becomes a $222.90 cost. The instruction disappears while the listed credit remains visible. The $734.81 difference is the effect of changing this routine in the example. Actual spare energy and export permission depend on the home.

The [advice](routines.ts) uses the priced sale and a single [daily window](offers.ts) in local time. A tiered sale shows seasonal quantities beside the first rate, allowance, and subsequent rate. Shared limits count direct and stored exports together. Withhold a fixed export instruction for variable windows, unknown terms, blocked choices, and held years. The [savings summary](ui/savings.ts) explains sales in the alternative and the reference independently.

## Real plans on this Mac

With the [ignored evidence and additional price checks](../audit/market/prices.md#new-price-evidence) on this Mac, run `mise exec -- npm run preview:private` and open [the private site](http://127.0.0.1:4177/). Stop with Ctrl+C. The [local preview](../audit/market/preview.mjs) rebuilds the files before listening. Only the built site and reduced catalogue objects reach the browser. Missing captures, inconsistent scopes, or changed commitments stop startup. Nothing goes into the fictional catalogue or a signed release.

Start with [4000 on Energex](../audit/market/household-use.md#try-the-winter-choice). The private preview includes regional midday examples for the ACT, NSW, Queensland, SA, Tasmania, and Victoria. In **Household settings**, check the region, edit either season, or choose **Reset usage**. Evening and overnight amounts are common examples. The historical checks below used 4 kWh for summer midday use and 18.8 kWh for winter. Set both explicitly to reproduce them.

Try [2311 on Essential Energy Standard](../audit/market/prices.md#choices-to-try) with both systems. Compare keeping stored solar with selling it, then try a zero export limit. In Victoria try 3000 with solar alone. Try **5006** with solar and a battery. Compare [the same two Adelaide offers](../audit/national/private.md#adelaide) with stored sales enabled and then declined. At **2113**, confirm Ausgrid or Endeavour. Check **2109** on Ausgrid for possible offers with no reviewed comparison. In the unpriced list, search by retailer, name, or ID. Page through the results offline. These listings have no reviewed rates or switching advice. They stay visible independently of the reviewed plan filters. Use rates from a bill for an unreviewed reference where manual entry is available.

For a close result try [3105 on United Energy](../audit/market/experience.md#choosing-between-two-close-estimates) with solar alone. Change winter midday use from 18.8 to 19 kWh. For a long list try [2321 on Essential Energy Standard](../audit/market/experience.md#finding-the-right-version). The listing search accepts spaces in a hyphenated retailer name. Only a reviewed version can supply a catalogue reference.

The [31 December capture](../audit/market/README.md) does not establish address eligibility. Some network labels overlap. Check independent and embedded sellers, local solar conditions, and whether the meter permits the routine. Use **6000**, **6725** with town confirmation, or **0800** for limited-supply examples and other tariffs to check. A town comparison cannot price a remote service. The device clock controls expiry and may differ from the replay instant.

### Limited-supply routines

On a [limited supply](../audit/market/experience.md#changing-routine-on-limited-supply), compare each change with the same day. The [worker](../src/national/strategy.ts) supplies the local hours, energy after losses, and each separate price or hold. The [page](LimitedOffer.svelte) omits unavailable refills, explains missing units and import limits, and keeps a lost solar credit outside the example. A separate restriction can prevent a comparison altogether. Check tariff access before acting.

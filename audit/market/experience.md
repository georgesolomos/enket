# Can I explain my shortlist? · P13d

## Choosing between two close estimates

On **3105, United Energy**, choose solar alone. Leave the size blank. At the [P13c instant](prices.md#new-price-evidence), the Melbourne example gives the following results for 10 kW. Hold all other choices fixed.

| Winter use from 11 am to 3 pm | Nectr GreenPower flat | GloBird FOUR4FREE | Lower estimate for one year |
| --- | ---: | ---: | --- |
| 18.8 kWh | $1,483.99 | $1,491.73 | Nectr by $7.74 |
| 19 kWh | $1,493.96 | $1,491.73 | GloBird by $2.23 |

One step on the slider matters. On the flat rate the home pays for extra winter imports. The free window can absorb them within the shared allowance. At 18.8 kWh the [seasonal totals](prices.md#which-shortlist-changed) favour Nectr by $96.38 in summer and GloBird by $88.64 in winter. Ask which network tariff the meter permits, whether the payment conditions fit, and how much heating runs at midday. The comparison assumes one plan all year. It cannot establish eligibility, switching costs, or a bill saving.

At `a71bcd9` a first visit showed the $7.74 difference only below the chart. The [picks](../../site/routines.ts) now use the worker’s unrounded close flag for the first pair independently of any savings against a bill. [Head to head](../../site/ui/ShortlistComparison.svelte) uses its own pair. The cheaper plan can change over the seasons even when the annual difference is small. A tie, an unpriced option, or a lone estimate cannot produce this close-pair message.

On **2311, Essential Energy Standard**, start with both systems. Keeping stored solar instead of offering half changes the lead from Origin to Alinta. Power House comes within $30.70. Starting again with zero export favours Power House. With just a battery the winter timer can use 11.2 kWh between 11 am and 3 pm after the house uses 18.8 of the shared 30 kWh. Refusing grid charging changes the annual lead from GloBird to Alinta. See the [assumptions and costs](prices.md#choices-to-try). Confirm battery access before setting a timer. On **4000, Energex**, the annual $17.14 credit depends on export terms. Check how excess credit is handled before relying on a cash refund.

## Finding the right version

- **2321 on Essential Energy Standard** had the largest unpriced list. Check all 1,576 entries over 64 pages, including the last ID and update. Search for Red Energy, a missing seller, and a blank query. A space or hyphen in a seller’s name no longer prevents a match. [Exact bill lookup](../../site/ui/lookup.ts) still requires the retailer and the complete, case-sensitive ID. An unreviewed listing cannot supply a price. Empty the shortlist and restore the four reviewed rows without clearing other choices.
- **2109 on Ausgrid** has 30 listings without reviewed terms. On the baseline the focused heading started 4,019 px down the phone page and 3,369 px down the desktop page. Tab skipped search. Now the heading comes before the list. Tab through Catalogue details, the open disclosure, search, and Next. Check the [focus at each end](../../test/site/listings.spec.ts). With reviewed offers the initial catalogue focus also keeps the unpriced disclosure in the forward tab order.
- In the [two-name test](../../test/site/conditions.spec.ts), the sources used to distinguish the versions while both stars had the same accessible name. Compare the two, open the second by ID, and check the focused row. The same ID with two updates uses [version dates](../../test/showcase/lookup.test.ts). The launch button now keeps focus on return even while the [worker is updating](../../test/site/choices.spec.ts).
- For the Victorian home, pin `NEC802179MR@VEC` after rejecting the incomplete ID. Filter to Free window. The $7.74 extra cost still compares with the hidden reference. Clear, sort by winter and then yearly cost, and star that version and `GLO820248MR@VEC`. In Head to head increase winter use one step. Returning to the shortlist keeps the reference, stars, and $2.23 difference.

## Changing routine on limited supply

A household may have only one seller. Compare changes to its day separately. On the baseline, [the worker](../../src/national/strategy.ts) returned a refill and its losses, but the page stopped after moving appliances. The [limited page](../../site/LimitedOffer.svelte) now shows each available example with its own amount or hold. Here are the five [local schedules](prices.md#independent-checks) with both systems.

| Supply and tariff | Usual day | Move appliances | Grid refill | Otherwise unused solar |
| --- | ---: | ---: | ---: | ---: |
| Perth A1 | $5.85 | $5.85 | $6.04 | $4.05 |
| Perth Midday Saver | $6.90 | $4.12 | $4.44 | $3.91 |
| Broome town A2 | $5.85 | $5.85 | $6.04 | $4.05 |
| Darwin standard | $5.06 | $5.06 | $5.24 | $3.34 |
| Darwin timed | $5.13 | $4.68 | $4.88 | $3.33 |

The usual day buys 2 kWh at midday, 8 kWh in the evening, and 4 kWh overnight. Moving 6 kWh from evening to midday avoids storage losses. A 6 kWh battery refill replaces just 5.415 kWh of evening purchases. On a flat rate this increases the cost of using grid power. Only use the solar column if that production would otherwise go unused. The example excludes any lost export credit. Check battery access, the meter, and conversion costs. The prices include supply and GST for one day. Keep remote supply separate.

At **4810 on Ergon**, with neither system, the summer days cost $6.56 on 12D and $6.65 on 12E. In winter the order reverses at $9.30 and $7.68. The offers end during the year. At **7004 on TasNetworks** only one year is priced. Neither supply supports a comparison of two annual prices.

## Local review

Started from clean `a71bcd9`. Used the [private price snapshot](prices.md#reproduction), separate from the default fictional examples. Compared 1434 × 844 and 390 × 844 Chromium views before and after the changes. The shorter unpriced notice keeps the limits visible and moves the detailed retailer checks into the disclosure. On 2311 the winter cost now fits in the initial phone viewport. Long offer names still need more space than fictional ones. Check names against the full ID before choosing a reference.

The [first credit message](../../site/ui/RoutineSummary.svelte) initially pushed the first yearly result off screen after filtering with a reference. Putting the reminder in the first expanded panel then made that panel 877 px high on an 844 px phone. Keep the first-visit reminder, and use Calculations for the plan-specific refund check. Retest both [filter geometry](../../test/showcase/order.spec.ts) and [expanded heights](../../test/showcase/details.spec.ts). The list, details, and shortlist use the same reviewed versions and worker amounts.

The private walkthrough in ignored `.enket/p13d/experience.mjs` needs the [P13c files](prices.md#reproduction) and built site. For the historical revision, run `mise exec -- node .enket/p13d/experience.mjs` from the root. For a current run, [update the launcher import in a copy](../../test/replays.md#older-local-drivers). It fixes the comparison time, starts with postcode and both ownership answers alone, and switches offline after loading. It compares the largest list against every matching group in the projection. Checked both widths on 22 confirmed cases each, plus unsupported 0872. These include all four homes at 2321, 6000, 6725, and 0800. The other cases are the two battery homes at 2311, solar alone at 3105, both systems at 4000, and neither at 4810 and 2109. Selected states also went through axe and 320 px checks with normal and doubled text, including fallback fonts. See the [portable checks](../../TESTING.md#built-website) for touch, keyboard, navigation, and recovery.

The first audit driver read only one of several postcode groups and compared 766 listings with a complete page count of 1,576. Read all groups, preserving order. Check $30.70 from the exact difference between $869.971007356053 and $839.272012019728. The driver initially expected $30.71. Use the correct per-day or yearly heading on desktop, and wait for the shortlist action to be enabled before pressing Enter. These corrections changed no prices.

## Catalogue and recovery checks

On `ce4e34d` the beta wording check still read **Fictional plans only**. The [shared label](../../site/catalogue.ts) now identifies the beta as a selection. The [built cases](../../test/site/catalogue-copy.spec.ts) vary only the HTML marker on a loopback test origin. All use fictional files. Check these paths at both widths.

| Screen | Evidence to look for |
| --- | --- |
| Entry | The private sample and beta identify limited scope and ask for eligibility and rate checks. The default and unknown cases identify fictional plans. The URL warning names the three submitted fields. |
| Recovery | A missing pointer identifies the same catalogue, keeps the answers, and offers a retry. A failed download cannot establish coverage. |
| Coverage | An unsupported postcode keeps the catalogue label and explains that retailers may still have offers. |
| Limited supply | A day’s cost stays separate from a year, with meter and tariff checks beside it. |
| Results | Eligibility stays unconfirmed. A year at listed rates can change. Keep the unpriced list separate from matching filters. |
| Shortlist | The same catalogue, exact versions, one-year basis, and rate warning accompany the selected pair. |

The private walkthrough also opens a bookmarked 2311 home with a failed first download, retries, confirms the network, and stars Origin. A failed refresh keeps the star and permits an offline change to retaining stored solar. Retry preserves that change. Reloading the link asks for the network again, clears the star, and restores the starting routine. At 3105 the device-clock comparison also reproduced both sides of the $7.74 to $2.23 reversal offline on each layout.

For the independent check, run `mise exec -- node .enket/p13d/vary.mjs > .enket/p13d/vary.txt` and `python3 .enket/p13d/slider.py` in the same private workspace. The latter uses the [P13c hourly ledger](prices.md#independent-checks), varying only average winter use from 4.70 to 4.75 kW over four hours. All four yearly costs and winter daily estimates at both settings agreed within $0.0000001. The summer advantage stayed $96.38. GloBird’s winter advantage grew to $98.62. Round the exact differences independently.

**Scope of acceptance.** Local Chromium checks can establish which actions and caveats appear. The [owner chose informal beta feedback](../../DECISIONS.md#regional-evidence-and-rollout). The time a person needs to choose and their understanding of the examples remain unknown. No household sessions, screen-reader listening, or physical device measurements. Keep the [hosted and device checks](../../review/release-readiness.md#hosted-verification) for the release candidate. The wording test supplies no clearance or public files.

## Switching and missing prices

Replayed the 1 January capture on 2 January 2027 with the network files
from `8dc38cc5` and the [website defaults](../../site/comparison.ts).
For 10 kW solar and 32 kWh storage, the circuit changes which plans
can supply the house. Counts are exact versions before display grouping.

| Supply | Separate circuit | Matches | Restricted | Unpriced | Annual lead |
| --- | --- | ---: | ---: | ---: | --- |
| 5024 SA Power Networks | No | 163 | 148 | 29 | FP11215332MRE1@EME |
| 5024 SA Power Networks | Yes | 110 | 125 | 51 | ORI1206310MRE1@EME |
| 2113 Ausgrid | No | 192 | 267 | 70 | ORI1206296MRE1@EME |
| 2113 Ausgrid | Yes | 295 | 530 | 196 | ORI1206295MRE1@EME |

Across all four homes on both circuits and supplies, the Matches keys
agreed with the annual ranking. Hiding the first brand kept the exact
bill reference. Restoring it returned the same price, star, and order.
A price alone never clears a joining condition. See the [dated ledger
limits](counts.md#review-missing-prices-by-supply) and [GreenPower charge](remaining.md#what-does-greenpower-add).

Chromium 161.0.8219.4 on local loopback, fresh contexts, 844 px high,
from submitting the network to visible picks on Ausgrid, took 2,528
and 2,451 ms at 1,434 px wide, and 2,470 and 2,453 ms at 390 px.
After moving the opt-in controls, the repeat took 2,474 and 2,435 ms
on desktop, and 2,431 and 2,454 ms on the phone viewport. These local
measurements cannot predict performance on a physical phone.
The largest decoded object was 2,814,517 bytes. The scratch walkthrough
used the original network bytes with a test index and no published pointer.
Browser checks opened the exact three ENGIE versions offline, checked
their Energy Made Easy destinations without following them, and starred
all three. The counter fee depends on how the bill is paid.

The historical 3105 example above changes midday demand alone. The
current control scales the full day. On the P13c files, raising total
winter consumption from 30.8 to 30.9 kWh/day kept Nectr ahead of
GloBird by $5.41. The extra evening and overnight purchases matter.

For a current replay of the historical selection, use a scratch copy of
the driver. Keep the original price and ID checks. Match the displayed
retailer names, select each star by exact ID, and toggle Free window
again to clear that filter. Check 30.8 to 30.9 kWh on Winter consumption
separately from the historical midday change. Expect the 5.415 kWh
refill to display as 5.42 kWh. At 2321, homes without solar see three
Matches and one Restricted offer requiring solar. The 1,576 other
listings remain searchable. At 4810 retain the dated hold above and
check the separate website projection at listed prices. Tariff 12E
shows $2,616.09 for a year and $7.68 for a winter day. Its end date
still matters.

# Private website · P13b

**[Household results](#what-changed-for-households) · [Network coverage](#network-results) · [Private replay](#replay)**

## Ausgrid first

At **2113**, choose the distributor on the bill. The first packaging check retained all 1,549 Ausgrid revisions, including 1,546 without reviewed prices. With solar, the household can compare three yearly estimates. Without it, two. The first file includes no Endeavour terms, so choosing that neighbour leads to a coverage gap. The [inventory](inventory.md) is a snapshot at **31 December 2026 12:32:13.454 UTC**. Addresses, equipment, and switching rights remain conditional.

The original six reviewed Ausgrid rows at 2113 and 2000 stayed exact. A separate Python reader took raw v3 details and capture times, subtracted excluded postcodes and those six exact scopes, grouped identical remaining postcode sets, and committed the ordered projection independently. The [builder input](selection.mjs) uses the listing replay and [original review](../national/private.md), with separate capture, review, and [route commitments](results.md#reproduction). No fabricated failed reviews from the load test. Reviewed rows retain their own keys and explicit terms for each scope. This deliberately spends more space on the small reviewed set to preserve its independent checks.

| Measure | [P13a diagnostic](results.md#dense-comparisons) | First complete Ausgrid file |
| --- | ---: | ---: |
| Supplies in one usable file | 1 | 228 |
| Supply and revision combinations | 1,549 | 350,134 |
| Network bytes / gzip | 1,366,948 / 155,273 | 581,793 / 94,272 |
| First worker reply at 2113, JSON bytes | 39,590,985 | 645,642 |
| First local worker reply, ms | 2,159 | 172 |

The expanded 228-supply stress estimate was 294.24 MiB. The new file groups unreviewed listings once by shared postcode set and runs no dispatch on them. Reopening took 23 ms. The snapshot adds 10,965 bytes. Single unthrottled local runs, with other checks running during P13b. Reply size approximates structured cloning. No hosted or device claim.

All 912 confirmed home visits matched independent identity sets in Node and the built Chromium worker. The replay separately compared reviewed results, sources, assumptions, and holds. An incompatible prior format, a missing network, and an oversized response all left the last compatible comparison usable offline. Retry succeeded. Two independent stores and the loopback files gave the same snapshot. The first UI pass exposed a closing disclosure while paging. Keeping its open state fixed access to the last result. Checked every listing at 2113 on both widths, offline search and stars, neighbouring supply, and unsupported 0872.

## What changed for households

At **5006** the solar and battery example can compare three yearly costs. Origin leads at $272.81, ahead of GloBird at $409.87. Decline stored sales alone and GloBird leads at $621.54 against $795.97. Nectr is third at $880.51. It also gives a home without solar a second option. The [Adelaide conditions](../national/private.md#adelaide) still matter. These are indicative listed rates with Adelaide solar, 10 kW of panels, and 32 kWh usable storage when installed. Check the network tariff, meter, payment terms, export rights, and address before switching. Other offers could change the order.

At **4005** the directional comparison survives, alongside three annual amounts with solar. The leading estimate is a $17.14 net credit. Keeping stored energy turns it into a $462.84 cost. No guarantee of a credit. At **2113** the choice of distributor changes both the list and the result. With both systems the leading estimate is $27.33 on Ausgrid and $61.08 on Endeavour. At **2109** and **2314** only 30 unreviewed Ausgrid listings apply. None of those three reviewed offers covers either postcode. The browser keeps those lists searchable and makes no pick.

### Gains against P13a

Count each **postcode and distributor** separately, including three overlapping Essential labels. The same 2,981 feed supplies and [comparison instant](inventory.md#feed-reconciliation) as [P13a](results.md#household-answers). These are supply combinations, not population shares or confirmed addresses. A pair needs at least two comparable annual amounts. Different retailers means different endpoints. The columns overlap.

| Home | Pairs before → now | Different retailers before → now | One year only | No annual price | No useful answer before → now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Solar and battery | 27 → 958 | 16 → 947 | 112 | 1,911 | 2,949 → 1,672 |
| Battery only | 22 → 953 | 11 → 942 | 117 | 1,911 | 2,949 → 1,672 |
| Solar only | 27 → 958 | 16 → 947 | 112 | 1,911 | 2,949 → 1,672 |
| Neither | 22 → 953 | 11 → 942 | 117 | 1,911 | 2,949 → 1,672 |

All four gain **931** cross-retailer pairs. The gains are SA Power Networks 331, Ausgrid 224, Energex 199, Endeavour 153, and Evoenergy 24. Energex already had a limited answer at 4005. Another 110 TasNetworks supplies get a single market year and a seasonal alternative. Ergon adds 237 useful comparisons short of a year. These changes reduce the number with no useful answer by **1,277**. No previous supply lost an annual, distinct-retailer, seasonal, limited, or access count.

### Network results

Slash order is both systems / battery only / solar only / neither. One value means all four. Seasons needs at least one reviewed offer with both seasonal prices. Limited counts another usable component, directional shift, or day without a year. Neither measure implies a second retailer or permission. The three manual supplies are additional to the feed. Bytes are UTF-8 and local gzip measurements for each complete network.

| Network | Supplies | Bytes | Gzip | Pairs | Different retailers | One year only | Seasons | Limited | No answer |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AusNet Services (electricity) | 262 | 276,627 | 44,040 | 2 | 0 | 0 | 2 | 2 | 260 |
| Ausgrid | 228 | 1,588,467 | 130,178 | 226 | 226 | 0 | 226 | 0 | 2 |
| Citipower | 47 | 263,065 | 42,889 | 3 | 0 | 0 | 3 | 3 | 44 |
| Endeavour | 155 | 1,297,469 | 112,802 | 155 | 155 | 0 | 155 | 1 | 0 |
| Energex | 201 | 1,416,062 | 118,262 | 201 | 201 | 0 | 201 | 1 | 0 |
| Ergon | 242 | 714,501 | 31,358 | 0 | 0 | 0 | 0/239/0/239 | 239 | 3 |
| Essential Energy | 300 | 535,468 | 86,045 | 2/0/2/0 | 2/0/2/0 | 0/2/0/2 | 2 | 0 | 298 |
| Essential Energy Far West | 300 | 530,931 | 85,546 | 2/0/2/0 | 2/0/2/0 | 0/2/0/2 | 2 | 0 | 298 |
| Essential Energy Standard | 300 | 615,807 | 99,722 | 2/1/2/1 | 2/1/2/1 | 0/1/0/1 | 2 | 0 | 298 |
| Evoenergy | 26 | 320,553 | 39,309 | 26 | 26 | 0 | 26 | 0 | 0 |
| Horizon Power | 1 | 1,581 | 906 | 0 | 0 | 0 | 0 | 1 | 0 |
| Jemena | 62 | 257,168 | 42,313 | 2 | 0 | 0 | 2 | 2 | 60 |
| Power and Water | 1 | 2,557 | 1,011 | 0 | 0 | 0 | 0 | 1 | 0 |
| Powercor | 314 | 282,404 | 44,467 | 2 | 0 | 0 | 2 | 2 | 312 |
| SA Power Networks | 333 | 1,756,079 | 97,068 | 333 | 333 | 0 | 333 | 1/0/0/0 | 0 |
| TasNetworks | 112 | 342,451 | 19,028 | 0 | 0 | 112 | 112 | 112 | 0 |
| United Energy | 99 | 263,703 | 42,964 | 2 | 0 | 0 | 2 | 2 | 97 |
| Western Power | 1 | 2,478 | 1,084 | 0 | 0 | 0 | 0 | 1 | 0 |
| Feed total | 2,981 | | | 958/953/958/953 | 947/942/947/942 | 112/117/112/117 | 1070/1309/1070/1309 | 365/364/364/364 | 1,672 |

### Which terms were used

All 10,835 in-date feed revisions from the [complete pass](inventory.md#feed-reconciliation) appear. None of the 829 ended revisions was admitted. The 2,851,437 supply matches contain 3,582 reviewed rows and 2,847,855 unreviewed listings. Just 46 feed revisions have scoped review anywhere, including the disputes and examples. There are 2,970/2,023/2,970/2,023 comparable annual rows. A battery label or a listed zero never supplies missing access or pricing.

- The [original 44](../national/private.md#private-acceptance) and [reserved twelve](../national/validation.md#reserved-answers) remain separate tests. Checked the original 93 rows and seven additional feed rows byte for byte as canonical facts. Count the five overlapping manual examples once. Both Flow offers remain disputed. No historical pilot override, approval, or diagnostic placeholder entered the new file.
- Independently reconstructed the additional 3,487 postcode rows on this capture. Checked 19 exact recurring schedules on seven single-distributor networks against the retained detail hashes, class, dates, clocks, general circuit, and actual included postcodes after exclusions. Checked the [original independent billing](../national/private.md#reproduction) to the cent on worker flows, with separate portable energy examples. Each new location has its own key, the same reviewed terms, a named city solar example, and a separately checked projection commitment. No extension of review or tariff dates. The [scope check](expand.ts) rejects a different distributor, update, or detail. The independent commitment limits which exact cases may be rebuilt.
- Hold wider Victorian use of the fact sheet corrections pending climate area, unit, and eligibility checks. Eleven routes already compare two tariffs from one retailer. Hold wider Essential use pending tariff area and clock checks. Standard adds GloBird at 2830 but omits it at 2648. Missing ordinary offers could beat the battery option, especially without solar. Check the [timed, controlled-load, demand, and unit queues](results.md#independent-checks-and-priorities) before narrowing the comparison.
- TasNetworks retains Aurora’s regulated end. Ergon has no supported year and loses solar net amounts when export credits expire. At 4801, 4803, and 4813 neither reviewed Ergon tariff is listed. Keep the other 52 candidates at each. No borrowing from nearby networks.

### Limited supply and boundaries

With 2, 8, and 4 kWh at midday, evening, and night, flat leads in Perth ($5.85 against $6.90) and Darwin ($5.06 against $5.13) until the household moves 6 kWh to midday. Timed then costs $4.12 and $4.68 respectively. Confirmed Broome town supply stays at $5.85 either way. Declining grid charging leaves the appliance comparison intact. Check opt-in, meter work, and the NT billing average. No yearly claim.

The [supplementary evidence](inventory.md#other-supply) supports five priced daily routines across three localities. Other tariffs are named with their limits beside the examples. Perth includes the EV and invitation-only Community Battery gaps. [MyPower](https://www.horizonpower.com.au/utilities/pricing/) remains closed to new sign-ups. [Jacana prepayment](https://jacanaenergy.com.au/residential/pricing) needs a separate meter and tax check. Rimfire Standard Anytime could change the result. The [promotion](https://rimfireenergy.com.au/switch-to-save/) still says to sign up before 31 December 2026. No new entitlement, promotional price, or general timed access. Check again at the January pass. Unmapped remote, island, embedded, and private sellers remain outside verified address coverage. No town rates at 0872.

### Verification

Two temporary stores and the separate loopback server agreed on snapshot `241b00ca69b4b6774ab59a334d62dffbc066325466bb12c6cc6b05b0b56fb953`. The snapshot is 130,795 bytes. All network files together are 10,467,371 bytes. A visit loads only the confirmed file, at most 1,756,079 bytes, plus the snapshot and pointer. Checked the actual private server’s label, all 18 file digests, and rejection of an archive path. The original 25-postcode selection was tested separately. [Enket now has one address](../../README.md#start-enket).

Checked all 2,984 supported supplies and 11,936 default website queries separately through Node and the built Chromium worker. No extrapolated results. The first confirmed home on each network downloaded the files. The rest ran offline. Compared exact annual key sets with the independent input, all candidate identities with the raw inventory, and reviewed outputs between runtimes. Checked default filters against the complete local set of reviewed keys. Checked prompts separately against the route map. The actual page exercised all four homes on 14 supplies at each of 1434 and 390 px, plus unsupported 0872. Checked private labels, coverage messages, limited costs, unpriced paging and search, offline stars, and the Adelaide reversal. In a separate offline check at 5006, an incomplete Origin ID gave no match. Pinning the full ID showed GloBird at $137.06 more before declining stored sales and $174.43 less afterwards, at both widths. No physical phone or observed household.

Exercised the scheduled ends of twelve GloBird listings at the exclusive UTC boundary using the captured file. This cannot discover a successor. The [live check](../../ROADMAP.md#source-checks-throughout-p13) is due at or after 1 January 2027 00:00 UTC, including the ten absences, same-ID changes, and replacement IDs. The private edition signals review at that time. Keep the 5 January evidence deadline and subsequent checks. No distribution approval.

I estimate two minutes of agent effort inspecting and reconciling source evidence and sixteen minutes on engineering, verification, and reporting. Checks overlapped. No human review time measured.

## Replay

On this Mac, preserve the original [captures](inventory.md#private-replay), ignored `.enket/p13a/routes.json`, and [private selection](../national/private.md#reproduction). Keep output private. From the root run the following with local Chromium.

```sh
mise exec -- npm run build
mise exec -- node audit/market/website.mjs
mise exec -- node audit/market/website.mjs --all
```

The [replay](website.mjs) uses two fresh temporary stores and only loopback or intercepted assets. It checks each exact distributor, postcode, and ownership combination against the independent set digest. It hashes the result separately after removing the unpriced list, which is checked by revision identity. No device observation, public rights, or review renewal.

The default replay isolates the original dense proof. Use `--all` for the complete private build. Append `--worker` or `--page` to run those portions separately. Require both to finish on the same snapshot. Each network result includes the four answers per postcode in [ownership order](classify.ts). Keep output in ignored storage.

The full run also needs the [original twelve](../national/reviewed.mjs) and ignored `.enket/p13b/` evidence. The separate raw-detail reader in `independent.py` and `all.py` used the saved reserved inputs, original private selection, and reviewed locality notes. Preserve `notes.json` (supplementary gaps), `pins.json` (ordered projection digests), and `counts.json` (expected sorted annual keys with and without solar). The [selection](selection.mjs) checks the route and terms commitments before comparison. Reconstruct expectations independently before changing these pins. A fresh checkout supports only the portable tests and fictional examples.

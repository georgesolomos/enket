# Regional decisions · 28 December 2026

These are exact dated examples from [discovery](national.md), separate from both Adelaide studies. [Review pins](../../src/ingest/regional-reviews.ts) preserve the full update, source SHA-256, bounds and location keys. Run `mise exec -- node audit/discovery/regional.mjs` with the ignored archive to reconcile listing, detail, geography, keys and terms. The current Energy Made Easy electricity v1 lists matched after removing the replay's endpoint annotation. The v3 responses matched the archived bytes. No live responses were saved to Git.

## Ausgrid

**Start at 11 am even in summer.** At 4.7 kW of load a battery-only home has 1.3 kW left on a 6 kW connection. Three hours give 3.9 kWh. Starting at Adelaide noon gives 2.6 kWh inside the window. The house still takes 14.1 kWh first. A 10 kW array and 32 kWh usable battery in the [Sydney example](../../design/solar-kwh-per-kw-day.csv) give 20.8 kWh in June, 4.16 into storage before midday, 1.62 of midday grid use in the window and 9.1364 of useful refill. Keep the same illustrative load, solar shape, limits and losses. No site forecast.

Reviewed 2000 and 2250, general residential time of use. Both **standing** records repeat 11:00–13:59 inclusive daily in Nov–Mar, Apr–May, Jun–Aug and Sep–Oct. The next band starts at 14:00. One active season gives one P1D 24 KWH zero tier. No carry or stacking. [Regulated evidence](../sapn/study.md#regulated-solar-sharer-evidence) and the [AER daylight saving explanation](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3) support 11:00–14:00 local through 30 June 2027. Require the complete day within the exact revision.

- **COV1117995SRE2@EME** starts 9 September 2026 00:00 UTC, no listed end. Type 4/4a. Fixed AEST would move the January timer to noon. Apply the regulated local window to this standing tier only. [CovaU terms §§1 and 3](https://www.covau.com.au/wp-content/uploads/2026/10/CovaU_NonFixed_PricePlan_Onboarding_SSO26-NSWQLDSA.pdf) give the same NSW window and a local default. Confirm the discrepancy before programming. Listed excess 0.25. Retailer zero export rate dated July 2026 to June 2030.
- **GLO1136645SRE2@EME** runs from 3 July 2026 00:00 UTC until 30 June 2027 00:00 UTC exclusive. Type 4. Listed LOCAL agrees. Excess 0.250543. Undated zero retailer feed-in rate.

All prices above are source decimals. Neither zero credit confirms the solar agreement, network costs or permission to sell. Confirm residential status, tariff, smart meter, opt-in and battery rights independently. No annual amount. The adjoining paid bands establish the boundary only. The 2250 listings also name Endeavour elsewhere. Ask the household which distributor serves it.

**Review effort** · Two details, two live joins and a shared regulatory and retailer check, about two minutes of evidence inspection and retrieval excluding engineering and test runs. No reusable approval for the next revision.

## AusNet Services (electricity)

**Use 11:00–14:00 local for the reviewed standing benefit. Ask before relying on an extra hour.** At 3075 both residential revisions start 30 September 2026 14:00 UTC (1 October local) with no listed end. Both have P1D volume 24 with **no unit**, adjacent bands meeting at 14:00 and no separate circuit. Treat those VEC ends as exclusive for these examples. Keep the original decimal and the absence of units. Neither listing supplies meter codes. Both require a smart meter.

- **ENG799830SR@VEC** · Standing. Each day the AEST source starts at 10:00 in Jan–Apr and Oct–Dec, 11:00 May–Sep. The four-hour January band becomes 11:00–15:00 in Melbourne. On 30 April it is 10:00–14:00. Neither proves four hours free. [Pricing Order 2026, clauses 9–12 and schedules 2–3](https://www.energy.vic.gov.au/__data/assets/pdf_file/0035/802979/Victoria-Government-Gazette_8-September-2026.pdf) specifies the AusNet hours and 24 kWh per connection per free period. See the [local-clock advice](https://www.energy.vic.gov.au/__data/assets/pdf_file/0048/789879/victorian-midday-power-saver-technical-paper.pdf#page=5), [final state guidance](https://www.energy.vic.gov.au/households/save-energy-and-money/victorian-midday-power-saver) and [ENGIE residential terms](https://engie.com.au/help-centre/understanding-the-victorian-midday-power-saver-offer). Apply just this independent daily entitlement from 1 October 2026 through 30 June 2027. Confirm remote metering, applicable offer, consent or transfer, clock and any extension. [Victorian guidance](https://compare.energy.vic.gov.au/energy-advice/midday-power-saver-offer) discusses battery charging. Site and contract rights remain unknown. No inference about the 0.17964 excess or 0.01 export units.
- **GLO803630MR@VEC** · Market. All year 11:00–14:00 LOCAL, positive **0.000001** then 0.179636. The incentive describes the first 24 kWh as free for those three hours, excluding controlled load. The [product explorer](https://www.globirdenergy.com.au/product-explorer/) promotes two hours without establishing this revision. No standing protection follows. Show physical room only. Confirm the price, unit, hours, eligibility, 1% on-time direct debit conditions and variable export agreement. Three export bands each show 0.000001 without units. No supported premium or sale value.

## Energex

**Check winter solar before setting a daily refill.** 4000, **COV1117998SRE2@EME**, residential standing general TOU, Type 4/4a. Starts 9 September 2026 00:00 UTC with no listed end. One all-year 11:00–13:59 inclusive AEST band, next starts 14:00. AEST coincides with Brisbane civil time. The daily P1D 24 KWH zero tier, [regulatory period and CovaU guidance](#ausgrid) agree. Confirm the same access and export conditions. Listed excess 0.0736 and dated zero export, no whole bill. With 10 kW solar, June production of 25.9 kWh gives 5.18 kW against 4.7 kW of load. The model reserves 7.1 kWh of solar input for later demand. No simultaneous grid refill. Without solar the 3.9 kWh example still applies.

**Additional review effort** · Three detail and listing joins, including ENGIE's three pages, state order and retailer cross-checks. About two minutes of inspection and retrieval excluding code and checks. The five exact records together are selected examples, no change to historical counts or estimate of national workload.

## Local performance

Run `mise exec -- node test/region-benchmark.ts` in a fresh process. One Apple M1 Pro run with Node 26.15.1 used the 92 portable Adelaide revisions without a correction or quote. Other rows use the [dated selections](../../src/ingest/regional-reviews.ts). A 941-byte test manifest selects the files. The minified shared engine including its review data measured 613,348 bytes (142,905 gzip).

| File | Bytes / gzip | Result bytes | Parse ms | Open ms | Compare ms | Result echo ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| SA Power Networks | 78,545 / 9,597 | 364,255 | 0.185 | 4.248 | 43.148 | 3.240 |
| Ausgrid | 430 / 306 | 8,413 | 0.001 | 0.050 | 1.301 | 0.116 |
| AusNet | 318 / 249 | 7,126 | 0.001 | 0.030 | 0.910 | 0.102 |
| Energex | 229 / 189 | 4,688 | 0.001 | 0.029 | 0.598 | 0.089 |

Nearest-rank p50 of 30 after five warm-ups. Open includes hashing, parsing and validation. Repeated comparisons alternate 10 and 5 kW solar, 32 kWh usable storage. SA still validates the pilot on each edit. Result bytes are UTF-8 JSON for the first visit. Echo measures the whole object round trip through a Node worker without calculation. A request alone took 0.020 ms. These timings overlap and cannot be summed into page latency.

Keep the verified file resident in the worker. The dated files transfer only keys, so their size says little about a future release containing the reviewed facts. SA spends much more time calculating than parsing. Before optimising, measure cold delivery, memory, large results and message copying on desktop and phone with real release data in P11.

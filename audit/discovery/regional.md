# Regional decisions · 28 December 2026

These are exact dated examples from [discovery](national.md), separate from both Adelaide studies. [Review pins](../../src/home/regional-reviews.ts) preserve the full update, source SHA-256, bounds and location keys. Run `mise exec -- node audit/discovery/regional.mjs` with the ignored archive to reconcile listing, detail, geography, keys and terms. The current Energy Made Easy electricity v1 lists matched after removing the replay's endpoint annotation. The v3 responses matched the archived bytes. No live responses were saved to Git.

## Ausgrid

**Start at 11 am even in summer.** At 4.7 kW of load a battery-only home has 1.3 kW left on a 6 kW connection. Three hours give 3.9 kWh. Starting at Adelaide noon gives 2.6 kWh inside the window. The house still takes 14.1 kWh first. A 10 kW array and 32 kWh usable battery in the [Sydney example](../../design/solar-kwh-per-kw-day.csv) give 20.8 kWh in June, 4.16 into storage before midday, 1.62 of midday grid use in the window and 9.1364 of useful refill. Keep the same illustrative load, solar shape, limits and losses. No site forecast.

Reviewed 2000 and 2250, general residential time of use. Both **standing** records repeat 11:00–13:59 inclusive daily in Nov–Mar, Apr–May, Jun–Aug and Sep–Oct. The next band starts at 14:00. One active season gives one P1D 24 KWH zero tier. No carry or stacking. [Regulated evidence](../sapn/study.md#regulated-solar-sharer-evidence) and the [AER daylight saving explanation](https://www.aer.gov.au/system/files/2026-05/AER%20-%20Solar%20Sharer%20Offer%20fact%20sheet%20-%20DMO%208%20final%20determination.pdf#page=3) support 11:00–14:00 local through 30 June 2027. Require the complete day within the exact revision.

- **COV1117995SRE2@EME** starts 9 September 2026 00:00 UTC, no listed end. Type 4/4a. Fixed AEST would move the January timer to noon. Apply the regulated local window to this standing tier only. [CovaU terms §§1 and 3](https://www.covau.com.au/wp-content/uploads/2026/10/CovaU_NonFixed_PricePlan_Onboarding_SSO26-NSWQLDSA.pdf) give the same NSW window and a local default. Confirm the discrepancy before programming. Listed excess 0.25. Retailer zero export rate dated July 2026 to June 2030.
- **GLO1136645SRE2@EME** runs from 3 July 2026 00:00 UTC until 30 June 2027 00:00 UTC exclusive. Type 4. Listed LOCAL agrees. Excess 0.250543. Undated zero retailer feed-in rate.

All prices above are source decimals. Neither zero credit confirms the solar agreement, network costs or permission to sell. Confirm residential status, tariff, smart meter, opt-in and battery rights independently. No annual amount. The adjoining paid bands establish the boundary only. The 2250 listings also name Endeavour elsewhere. Ask the household which distributor serves it.

**Review effort** · Two details, two live joins and a shared regulatory and retailer check, about two minutes of evidence inspection and retrieval excluding engineering and test runs. No reusable approval for the next revision.

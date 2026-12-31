# Private website · P13b

## Ausgrid first

At **2113**, choose the distributor on the bill. The first packaging check retained all 1,549 Ausgrid revisions, including 1,546 without reviewed prices. With solar, the household can compare three yearly estimates. Without it, two. The first file includes no Endeavour terms, so choosing that neighbour leads to a coverage gap. The [inventory](README.md) is a snapshot at **31 December 2026 12:32:13.454 UTC**. Addresses, equipment, and switching rights remain conditional.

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

## Replay

On this Mac, preserve the original [captures](README.md#private-replay), ignored `.enket/p13a/routes.json`, and [private selection](../national/private.md#reproduction). Keep output private. From the root run the following with local Chromium.

```sh
mise exec -- npm run build
mise exec -- node audit/market/website.mjs
```

The [replay](website.mjs) uses two fresh temporary stores and only loopback or intercepted assets. It checks each exact distributor, postcode, and ownership combination against the independent set digest. It hashes the result separately after removing the unpriced list, which is checked by revision identity. No device observation, public rights, or review renewal.

# Public beta release checklist

**1 January 2027 · Hold public release.** A household can keep comparing an already loaded supply through a failed refresh. It cannot learn of a new withdrawal while offline. The [P13 gates](../ROADMAP.md#p13-harden-and-run-a-public-beta) apply before anyone gets a public link, including friends and coworkers. The [owner’s direction on public tariff facts](../DECISIONS.md#independent-plan-comparisons) applies. Hosting, devices, budgets, and the exact release still need decisions.

[Local evidence](#local-evidence) · [Hosting options](#choose-a-static-origin) · [Hosted checks](#hosted-verification) · [Household acceptance](#household-acceptance) · [Source checks](#independence-and-reuse) · [Owner questions](#questions-for-the-owner)

## Local evidence

With `f4fee91`, the [disposable rehearsal](editions.md#rehearse-a-failed-update) repeated both original snapshot IDs and the same change report in independent stores. The [edition tests](../src/ingest/edition.test.ts) reject ambiguous withdrawals and oversized outputs before writing, and reject collisions on reopen. An interrupted write can still leave private objects. Retain them and verify the active pointer.

- In the [fictional reset](../test/worker/reset.mjs), moving appliances cost $4 on Timed against $5.20 on Flat. After a failed download the household with both systems could decline grid charging offline and still see the $4 example after seven days. After recovery, Timed cost $6.40 and Flat led for all four homes. The old pin was marked replaced and the retired star withdrawn. These are daily purchases. No annual ranking follows.
- The [operator](../src/ingest/update.test.ts) holds failed collections and reversals that would lose a withdrawal. A signed rollback can use an older catalogue. The original comparison still shows its age at 31 days and retains the same daily example across the former review cutoff.
- [Worker parity](../TESTING.md#worker-recovery) and the release check plus 80 [built-site cases](../TESTING.md#built-website) passed in local Chromium, including emulated touch. In a separate disposable probe, load the first reset, change the second manifest to `regional-6` with `household-1`, then try `regional-7` with unknown rules. Recompute each snapshot digest and point sequence 2 at it. Node and the isolated Chromium worker stopped after the snapshot, returned the identical prior result offline, and accepted the intact second edition on retry. This exercises today's reader only.

### Local measurements

One fresh [Node benchmark](../test/national.md#local-benchmarks) on `f4fee91` used Node 26.15.1 on an Apple M1 Pro after local checks finished. Aggregate CPU idle time was 87% over the preceding four seconds and 73% during the command. In-memory refresh took 2.74 ms and the first comparison took 44.68 ms. After five warm-ups, 30 offline edits took 20.00 ms at p50 and 25.32 ms at p95, with no extra catalogue reads. For the solar-only 5000 example, changing only the export limit to zero turned Export from $586.09 cheaper than Base to $40.15 dearer per year.

These advisory timings exclude network, worker messaging, and rendering. The standalone esbuild worker was 524,196 bytes (119,114 gzip). Measure the production bundle separately.

[The Vite build](../test/site/release.mjs) contained 624,977 bytes for HTML, CSS, page script, worker, and font combined (209,938 with Node default gzip applied separately). That includes a 167,014-byte worker (51,000 gzip). The separate 4,393-byte font licence must ship too. The [fictional catalogue](../test/fixtures/australia.ts) added a 128-byte pointer, 4,132-byte snapshot, and at most 10,084 bytes for one network (SA). Actual transfers, catalogue scale, device memory, and hosted timings remain unknown.

## Choose a static origin

**Proposed first trial** · A private S3 bucket behind CloudFront lets an operator restore the site without overwriting the catalogue pointer. Netlify can suit a team that prefers to prepare the complete site for every change. Compare both options using the same staged files, update frequency, expected visits, and traffic spike. Decide on monthly cost and overrun handling, operator access, provider logging and retention, takedown time, and responsibility for outages before provisioning.

| Option | How to keep readers on a complete edition | Cost and operational risk |
| --- | --- | --- |
| S3 and CloudFront | Use a [regular bucket with origin access control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html). Keep the public allowlist separate from private evidence. Use [conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html) with `If-None-Match: *` for new keys and `If-Match` with the observed ETag when updating the pointer. | More cache and access configuration. A [positive minimum TTL](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html) can defeat no-store. Test [cached errors](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/HTTPStatusCodes.html) too. Compare [delivery plans](https://aws.amazon.com/cloudfront/pricing/) and [storage and requests](https://aws.amazon.com/s3/pricing/). |
| Netlify static deploys | Use [manual atomic deploys](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/) with automatic publishing off. Serialise changes. First add authorised objects alongside the unchanged pointer, then publish the complete tree with the new pointer. | Simpler packaging, but every deploy must retain the required older files. Restrict deploy permalinks and check [headers](https://docs.netlify.com/manage/routing/headers/) and [edge caching](https://docs.netlify.com/build/caching/caching-overview/). A whole-deploy rollback can rewind the pointer. Include both deploys, requests, and bandwidth in [credit estimates](https://www.netlify.com/pricing/). |

## Hosted verification

All boxes below remain open. Use synthetic profiles on a separately authorised test origin first. Keep traces private. Record the build revision, expected and observed pointer, object hashes, UTC times, browser, device, network, and pass or failure for each run.

- [ ] **Before any public upload**, check [reuse and attribution](#independence-and-reuse) for all outputs, confirm coverage, and obtain independent review and [signed owner approval](editions.md#review-a-national-candidate) for the exact transition. A digest URL can be fetched even before the pointer changes.
- [ ] **Release only reviewed bytes.** Match the rebuilt [site allowlist](../test/site/release.mjs), then add only `/v1/latest.json` and the digest objects of authorised snapshots. Exclude archives, authority, diagnostics, reports, fixtures, and development servers. Check HTTPS, same origin, module and font media types, and real errors on missing files. Reject redirects and HTML fallbacks for data.
- [ ] **Files first.** Upload hashed assets and immutable objects without replacement. Fetch and hash the decoded bytes through multiple edges before changing the pointer. Retain older assets and objects for in-flight reads and authorised rollback. Cache hashed files as immutable only within approved retention. Revalidate entry HTML on every visit. Require `Cache-Control: no-store` for the pointer and disable edge caching and stale fallback. Inspect actual headers and age at each edge. Check warm, cold, offline, and previously missing paths. Stop on mixed bytes.
- [ ] **Clients next.** Test previous and current page and worker builds against both editions, including an open tab mid-download, a fresh visit, and an old bookmark. Ship a compatible reader before changing data. A fresh incompatible reader must show recovery. A loaded one must retain its last compatible comparison and age. Block incompatible changes until the old client can recover by reloading. Never silently substitute a network.
- [ ] **Pointer last.** Recheck the complete observed pointer against the signed transition and recheck permission scope immediately before switching. Serialise all writers. Stop on drift and review again. Inspect origin and edges for the expected sequence, predecessor, snapshot, and every regional file. Simulate a failed switch and a stale edge. [Session order checks](../src/static.ts) protect returning tabs. A fresh session has no trusted earlier sequence.
- [ ] **Privacy and offline use.** Repeat [request inspection](../test/site/privacy.spec.ts) through the host, including failed refresh, bill entry, bookmarking, and reload. On one unambiguous visit expect only the pointer, snapshot, and selected network after app assets. The host can infer region. Inspect referrers, cookies, storage, provider injection, logs, and errors. No household values or trackers. Only the [three submitted fields](../DECISIONS.md#privacy-and-transparency) may appear in a fragment. Disconnect after loading. Edit each home and require zero additional requests. Reload loses memory. Verify retry, clock warnings, expiry, and removal without pin transfer.

### Proposed budgets and incident drills

Agree or revise these trial thresholds after measuring the smallest, largest, and most complex supported routes. The [encoded limits and refresh timeout](../src/static.ts) already apply. Other numbers below are proposals. Use fixed synthetic trials and operator probes independently of visits. For each injected failure confirm the expected hold, retry, or aged comparison. Collect no household telemetry.

| Question | Proposed acceptance test on the intended host |
| --- | --- |
| Will it load? | Check each release for a pointer ≤4,096 bytes and each decoded object ≤4 MiB. Test one byte over, with and without declared length. Trial ≤1 MiB transferred for the app plus one comparison on a cold visit. Record compressed and decoded bytes separately. |
| How long before I can compare? | Per device and route run 30 fresh and 30 warm visits on Wi-Fi and a recorded slower mobile connection. Report p50, p95, failures, and worst cases separately. Trial p95 ≤5 s from final supply submission to usable results and ≤500 ms from an offline edit to updated picks. Also time navigation to usable form. Keep the 15 s refresh timeout and [15 s human shortlist goal](../ROADMAP.md#household-observation) separate. |
| Will a phone keep working? | Agree minimum OS and browser versions. Include a lower-powered Android phone, an older supported iPhone, and desktop Chrome, Safari, and Firefox. Exercise touch, keyboard, reflow, backgrounding, and screen readers. Sample page and worker heaps through 35 edits and repeated supply changes. Trial ≤128 MiB combined sampled JS heap. Check for sustained growth, crashes, and forced reloads. Record process memory separately and flag unavailable probes. |
| Can I trust this edition? | Require zero wrong results, data leaks, broken links between objects, or failures on normal test runs. Probe the page, worker, pointer, and one rotating network every five minutes. Check all objects after a switch. Alert immediately on integrity, withdrawal, privacy, or sequence failure, and after two consecutive transport failures. Test timeout, corruption, and lost coverage. Verify alert receipt, acknowledgement, escalation, and recovery with the nominated operator. |
| What happens between refreshes? | Check the [earliest listed offer end](../src/ingest/update.ts), source failures, permission limits, and known changes. Miss a refresh and verify age remains visible. A review reminder cannot stop the comparison. Test a fast device clock, a clock behind generation, and the actual offer end independently. Rebuilding cannot reset observation time. |

- [ ] **Site rollback.** Break the test site's worker load. Restore a known compatible page and its exact assets with the current catalogue pointer unchanged. Check a fresh visit and a retained tab. If no compatible page exists, hold new comparisons and repair forward.
- [ ] **Catalogue rollback.** Interrupt a network download and damage a current test object. Verify the active state and retained private original. Rehearse the [signed predecessor procedure](editions.md#review-a-national-candidate) with disposable authority. Reject stale evidence and lost withdrawals. If unsafe, prepare a newly reviewed correction. Otherwise advance the sequence, verify edges and household outcomes, and confirm the alert clears. Never restore an old pointer file. Record time to detect and recover for each drill. Log only probe IDs, release identifiers, timings, and failure categories. No household requests in alerts.

## Household acceptance

- [ ] Repeat the [local journeys](../audit/market/experience.md) on supported devices, including screen-reader checks for routine, filter, and reference edits. Before real activation, check entry, recovery, coverage, limited supply, results, and shortlist text against the actual catalogue. Verify the [beta marker and wording](../site/README.md#catalogue-wording) in the exact reviewed HTML. Reject unmarked, fictional, or private pages for release. Keep the [availability note](../site/ui/CatalogueNotice.svelte) visible once across comparisons. Check the specific conditions in the expanded plan and the shortlist. Check credits offline.
- [ ] Check the [beta scope](../ROADMAP.md#p13-harden-and-run-a-public-beta) against the inventory. Verify the household can see known limits before relying on a ranking. Apply the [all-plan coverage decision](../DECISIONS.md#regional-evidence-and-rollout). Reconcile each revision, supply, and home against the [coverage report](../audit/market/counts.md). Check subscription offers and report deferred wholesale pricing separately from unresolved gaps. A small priced sample cannot pass this check. Correct or withhold any affected result that would mislead. Keep the [private 44](../audit/national/private.md#private-acceptance) and [original twelve](../audit/national/editions.md#regional-measures) as separate regression checks. Recheck exact access, dates, and prices independently for new and changed offers. Report comparable alternatives per competitive supply, feasible routine or tariff changes on limited supply, and unsupported locations separately. Separate lost coverage from genuine lack of choice.
- [ ] Repeat the [four homes](../test/plan-comparison.md#four-household-acceptance-cases) on every advertised route, jurisdiction, and boundary on the final hosted build. Start with postcode and ownership alone. Test shared networks, town confirmation, absent neighbours, seasonal reversals, and withdrawals. Compare against independent expectations.
- [ ] Check [regional assumptions and coverage](../audit/market/national-scope.md) on the remaining selection. Compare the clock, representative solar city, and monthly generation with the reviewed site for each supply. Keep missing profiles unknown. Report annual alternatives, limited comparisons, and gaps by network so gains in one region cannot hide losses elsewhere. Try lower winter use and higher summer use separately. Check whether a household can see and change the assumption behind a different pick.
- [ ] Only after all gates and separate approval, follow the [public rollout](../DECISIONS.md#regional-evidence-and-rollout). The owner will share with private groups, friends, and coworkers. No separate user study is planned. Keep feedback separate from site requests.

## Release sources and attribution

### Independence and reuse

Apply the [owner’s direction](../DECISIONS.md#independent-plan-comparisons)
to each candidate. The inventories below record earlier reviews. Keep
[signed approval](#evidence-and-authority-for-each-transition) separate
from the decision to use public tariff facts.

- Document the common basis for factual API fields once and link it to
  the affected outputs. Include local downloads and retained copies.
  Keep raw responses private. Check unusual names, copied prose, and
  any source-specific restrictions separately. Review supplementary
  tariffs, adapted profiles, and licensed assets on their own terms.
- Check the [overall impression](https://www.accc.gov.au/consumers/advertising-and-promotions/false-or-misleading-claims)
  from entry to shortlist. A reader should recognise Enket’s estimate
  and see which terms still need retailer confirmation. Inspect credits,
  offer names, and warnings offline. Exclude retailer branding and
  endorsements. Keep uncertain plans visible with unsupported costs held.

At `45bfc8e`, the [built site](../test/site/release.mjs) used the
[Enket mark](../site/ui/enket.svg) and [rooftop](../design/rooftop.svg).
A text scan of attribution and all 18 network files in `bc1bb567`
found no image references or obvious endorsement claims. This check
cannot establish rights in every string or assess a future design.

### December inventory

**Historical snapshot.** The December inventory held all proposed outputs. It extends the [rights register](../audit/regional/publication.md#source-and-rights-review). A successful download, a verified number, and a valid test signature each answer a different question. None establishes permission to distribute an adapted tariff or retain old editions.

The [31 December source check](../audit/national/20261231-sources.md) found ten Victorian ZEROHERO listings absent and twelve changed listings ending at 00:00 UTC on 1 January 2027. See the [midnight comparison](../audit/market/refresh.md#did-the-cutoff-change-a-pick). Do not roll forward old exceptions or infer contract cancellation. The 2,221 unchanged feed candidate sets establish neither address eligibility nor reuse permission. Keep the disputed SA Flow offers for inspection only. The [final network report](../audit/national/20261231-networks.md#handoff-to-release-readiness) covers all 18 networks. Its six source categories are covered below. Check retailer fact sheets, regulatory evidence, membership, closure, and disputed access separately from feed terms. Include adapted restrictions and removal notices even for neighbours without offers.

| Held material and intended use | What the reviewer still needs |
| --- | --- |
| Snapshot routes, neighbouring networks without files, town prompts, and service areas | Trace every postcode and label to feed, locality, and distributor evidence separately. Verify the basis for public lookup, downloadable mapping, and offline retention. [Australia Post](https://auspost.com.au/business/services/data-services/address-data/postcode-data) distinguishes business use of its list. The [historical review](../audit/regional/publication.md#source-and-rights-review) recorded individual checks. Resolve those uses separately. Hold the entire snapshot if a route lacks clearance. |
| Energy Made Easy feed in ACT, NSW, QLD, SA, and Tasmania | Check [AER product data](https://www.aer.gov.au/energy-product-reference-data), Commonwealth material, and retailer rights separately for identifiers, names, adapted rates, restrictions, and removal history. The [AER terms](https://www.aer.gov.au/about/policies/disclaimer-copyright) distinguish third-party material and modified content. Verify the exact credit, licence link, and description of changes. Include independent [regulated windows](../audit/sapn/solar-sharer.md), retailer documents, and SA sale evidence. |
| Victorian Energy Compare, all five networks | The [shared interface](https://www.aer.gov.au/energy-product-reference-data) also carries Victorian data. Establish State, retailer, and regulator terms for schedules, meter conditions, and adapted files, including the [disputed timer](../audit/discovery/regional.md#ausnet-services-electricity). Include updated identifiers, absent listings, and any derived warnings. Resolve the Victorian acknowledgement independently. |
| [Western Power and Horizon](../audit/regional/tariffs.md#wa-review) | Verify the exact Synergy brochure and plan page for A1 and Midday Saver, plus network boundaries. Check [WA terms](https://www.wa.gov.au/terms-of-use) for the A2 summary and references and [Horizon terms](https://www.horizonpower.com.au/utilities/website-disclaimer/) for the Broome map, pricing, and closure advice. Personal copying terms do not establish a public reuse basis. The [source check](../audit/national/20261231-sources.md#supplementary-supply) matched the archived Synergy brochure. The separate rights review could not retrieve it. Keep Broome town confirmation and obtain a durable Horizon closure capture after the direct access failures. Check EV and capacity evidence before adding either case. |
| [Power and Water](../audit/regional/tariffs.md#nt-review) | Check the revised NT order, Treasury threshold, service map, and [Jacana permissions](https://www.jacanaenergy.com.au/terms-of-use) separately. Record any applicable exception or prior written consent. After direct access failed, the [catalogue review](../audit/national/20261231-sources.md#supplementary-supply) matched the revised order to the archive in a browser and rechecked the relevant clauses. Reuse remains unresolved. Confirm class 3a, election, metering, upgrade costs, and Darwin City supply. Exclude remote, embedded, and prepayment cases, including the inconsistent prepayment figures. |
| Regional household examples | Check reuse, offline distribution, and attribution for the [adapted Residential Baseline Study projections](../audit/market/whole-day.md#reproduce-the-profiles), including the source workbooks and EnergyConsult credits. The hourly values ship in both the page and worker. Midday-only clients interpret the same assignment differently. Older strict readers reject network files containing `usageRegion`. Check old-tab recovery and install the compatible worker before activating those files. Removing catalogue assignments alone leaves those values in the build. |
| Site and worker | Check [adapted hourly and monthly solar data](../audit/national/solar.md#hourly-solar-guide) against [NASA POWER acknowledgements](https://power.larc.nasa.gov/docs/acknowledgements/). Inspect shipped code, artwork, and font notices separately. The [font licence check](../test/site/release.mjs) verifies bytes only. |

### January distribution review

**1 January 2027 · Historical hold on the private rehearsal.**
The [January rehearsal](../audit/market/refresh.md) counted 2,224 route
entries, 2,984 supplies, and 18 network files. The private inventory
(`.enket/p13e/rights.py` and `rights.ndjson`, digest starting
`8747195b`) ties each route, site, reviewed row, and unpriced listing
to snapshot `bc1bb567` or its exact network file. It includes the
publisher endpoint, class, dates, source digest, and postcode scope
for each offer. All 10,838 current feed revisions, including 58 with
some reviewed terms, and five manual schedules remain held. The
inventory records exclusions from distribution. It confers no approval.

- **Lookup and terms.** The [AER API](https://www.aer.gov.au/energy-product-reference-data)
  allows public access. The [AER copyright notice](https://www.aer.gov.au/about/policies/disclaimer-copyright)
  distinguishes material it owns from third-party content. Neither that
  notice nor [Victoria's general terms](https://www.vic.gov.au/copyright)
  establishes the status of every retailer field or of the derived
  postcode index. Separate factual values from copied labels and
  restrictions. Identify the basis for each use, including adapted
  schedules, downloadable maps, and historical availability. No
  Australia Post database was imported.
- **Local tariffs.** The [WA terms](https://www.wa.gov.au/terms-of-use)
  and [Horizon terms](https://www.horizonpower.com.au/utilities/website-disclaimer/)
  describe limited uses. Keep Synergy's brochure, the localities,
  the revised NT order, and [Jacana material](https://www.jacanaenergy.com.au/terms-of-use)
  separate. No evidence here clears public copies of the combined
  tariffs or boundaries. See the outstanding source questions above.
- **Demand and solar.** Matched both [workbook hashes](../audit/market/household-use.md#reproduce-the-amounts).
  Verify ownership and conditions for the particular workbooks under
  the [Energy Rating notice](https://www.energyrating.gov.au/copyright)
  before relying on its general CC BY 4.0 terms. Check the separate
  [city output figures](https://www.energy.gov.au/copyright).
  The [POWER referencing guide](https://power.larc.nasa.gov/docs/referencing/)
  asks for the project, service, version, and access date. All eight
  local responses identify Hourly API v2.10.6. Their local file dates
  indicate 26 December 2026. Confirm capture provenance before release.
  The [guide](../site/ui/HowItWorks.svelte) includes provisional credits.
  Confirm required modification notices, links, and offline placement.
- **Application.** The [site build](../vite.config.ts) carries Enket
  and Zod notices in both scripts, plus Svelte and esm-env in the page.
  The [release test](../test/site/release.mjs) compares the actual texts
  and font licence with the locked files. The Enket mark and rooftop
  drawing ship in the page. Confirm artwork provenance and permission
  with the owner. The code licence alone cannot clear embedded data.

The original review withheld all routes, leaving no comparison to
retest. For the next selection, apply the [current review](#independence-and-reuse)
across networks. Isolate exceptions, then recheck the four homes and
coverage messages wherever exclusions could change the choice.

All 15 feed files had inspection listings and the other three had
site gaps. The [operator](../src/ingest/update.ts) now accepts these
fields under the [same release checks](#evidence-and-authority-for-each-transition).
Before approval, verify each scope in the report, including removed
listings and edited warnings. Check that an unpriced offer stays out
of the ranking and that warnings survive a visit to the shortlist.
The [fictional tests](../src/ingest/update.test.ts) grant no authority
for this private rehearsal.

### Evidence and authority for each transition

1. Record publisher, source URL, revision, class, network, effective period, capture digest, review date, reviewer, and decision privately. Reference the common basis for public tariff facts. For exceptions, record the applicable terms or specific permission and its scope. Cover adaptation, public downloads, CDN copies, offline use, historical access, rollback, expiry, and revocation. Agree retention and takedown handling, including deploy permalinks and caches. Offline copies cannot be recalled.
2. Compare the [draft credits](../audit/national/editions.mjs) with required wording, links, modification notices, and placement. The [snapshot](../src/national/snapshot.ts) carries text entries of up to 300 characters each. [Catalogue details](../site/ui/CatalogueNotice.svelte) joins them as plain text. Test the exact credits on small screens and offline. Check whether separate network downloads also need credits. If the format or placement cannot meet a condition, hold the output. Rebuild and independently review changed bytes. Inspect names and free text for private material.
3. Follow the [national procedure](editions.md#review-a-national-candidate). An independent reviewer checks the full projection. The trusted operator records the exact reviewed snapshot pin separately from the builder. Bind the snapshot and every advertised file digest to current private evidence in the owner's decision. The [publisher](../src/ingest/release.ts) checks binding, signature, pointer, and time. It cannot assess permission or recall published bytes. Keep the signing key off the build host. Require a new human signature for each activation or rollback and retain the private receipt. Verify the resulting pointer separately.

### Questions for the owner

- At [P13e.8](../ROADMAP.md#p13e8-catalogue-maintenance-and-final-acceptance),
  what did the real market changes and the multi-retailer rehearsal
  each establish? Record the decision on
  [price-reset evidence](../DECISIONS.md#catalogue-maintenance)
  before accepting a substitute for substantial real repricing.
- Which gaps could still change a household’s choice? Which devices and performance budgets should the hosted trial test? Which host, spending cap, and retention window are acceptable, including when an older edition must be taken down?
- Who reviews permissions, checks the independent pins, holds the signing key, operates the release, and handles alerts or emergency takedowns? Agree backup coverage, key loss, and revocation procedures while preserving [manual approval](../DECISIONS.md#manual-static-publication).
- How much human time is available for a quiet pass and a price reset? Measure minutes and item counts for source reconciliation, new structures, variants, disputes, rights, approval, and rollback separately from waiting, collection, and engineering. Human effort remains unmeasured.
- George Solomos [handles failed collections and corrections](editions.md#when-collection-fails). Who covers absences and checks for withdrawals and source changes during the [owner’s regular refreshes](../DECISIONS.md#catalogue-maintenance)? Monthly is an option. There is no required schedule or unattended publication.

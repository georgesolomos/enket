# National household comparison

[Contract](../../ARCHITECTURE.md#national-household-contract) · [Decisions](../../DECISIONS.md#regional-evidence-and-rollout)

## Can I refill or export?

[Start](request.ts) with a postcode and two ownership answers. Balanced, 10 kW of panels and 32 kWh usable apply where installed. The 2 kWh reserve is inside usable capacity. Import, export and shared inverter examples are 6, 10 and 10 kW. These are editable examples. They confer no permission. Missing site yield holds solar-dependent amounts until supplied. An edit in kWh/kW/day replaces all twelve daily means.

The [repeating day](day.ts) assigns 60% of summer production and 80% in April–September to 11–15. Shoulder hours take 10% each. Clip at the inverter before meeting 1 kW of summer demand or winter heating (4.7 kW initially). Store enough for up to 8 kWh from 16–20 and 4 kWh from midnight, subject to inverter, capacity and 95% efficiency each way. Count otherwise curtailed AC input first. Report inverter clipping separately. [Sales](sales.ts) from 18–21 share inverter power with the first two hours of evening use. Balanced offers half the available output. Maximising offers all. Set and forget or a stored sale veto offers none. A zero export connection also stops direct exports. A [crossover](crossover.ts) varies that share across the same days, repricing each monthly volume tier and the start of displaced direct sales.

[Buying](purchases.ts) gives the house priority for the whole window. An unknown allowance holds dependent imports. Use a known excess rate only beyond the tier. Allow two hours after the overnight load for a paid refill when both losses still leave a strict gain against peak purchases. Set and forget suppresses paid refills. Declining free charging alone leaves paid refills available. Declining grid charging stops both. Hold an infeasible import balance. A repeating day is not chronological dispatch. [Seasonal means](recurring.ts) use actual month lengths in a 365-day illustration with fixed prices. Status and reasons travel with held totals.

[Timers](timer.ts) isolate the same heating load in January and June. Use the reviewed contract clock and site zone. The later timer changes only charging room. A standing minimum never erases a verified larger allowance. A disputed price supports physical room alone.

[Strategy examples](strategy.ts) use residual imports of 2, 8 and 4 kWh over 09–15, 15–21 and 21–09. Keep three midday hours for the house and three for shifting appliances or a 2 kW refill. The 6 kWh refill needs 5.70 kWh above reserve and replaces 5.415 kWh in the evening. A smaller load can still move directly. Spare solar assumes six additional kWh otherwise curtailed. These mutually exclusive alternatives are hypothetical. They do not predict available production, authorise a timer or establish a yearly bill.

## Can I inspect this option or switch?

The [worker](worker.ts) receives a local request, a network or exact town confirmation where necessary and a refresh flag. Load through the [session](snapshot.ts). A failed update preserves the last compatible pair and its age. Only refresh makes requests. The [local comparison](compare.ts) returns each active version with its label, source key, checks, action, owner questions, conflicts, review status and held amounts. Use the row's own source age. A marked review expiry preserves identity but removes the example.

- Search name, endpoint and plan ID. Exact lookup, pin, kept and starred keys survive filters. A pin stays at the front. An absent exact key needs an explicit reviewed notice to distinguish withdrawal or replacement. A missing revision alone proves neither.
- Use display order to inspect. [Refusals and access](access.ts) independently block switch suggestions. Conditional switches still need confirmation. A strategy comparison, disputed enrolment or closed offer is for inspection only.
- Annual and seasonal picks use unrounded comparable recurring totals. Seasonal examples on other rows remain inspectable. Positive pin savings favour the alternative. Only the selected comparable pair can supply a crossover. Dated actions and fixed residual days remain outside those rankings.

The daily orders compare identical general-use loads before and after shifting. No ranking crosses the boundary between a recurring bill, an example day and [isolated hours](shift.ts). An hourly comparison moves up to 6 kWh, limited by residual evening demand and the import connection. A missing unit permits only a conditional comparison of listed numbers. A demand charge can reverse an energy saving. Neither the house nor the battery gets an unlimited free allowance.

[Reviewed terms](terms.ts) must state whether an export price covers the revision or has local dates. A null applicability holds a positive sale. Without exports the credit is zero. Known offer and review ends can stop an annual comparison. Use the current timer separately from January and June examples after a regulatory cutoff. Reject an unrecognised release or changed scope and keep the last compatible comparison.

## What happens if an update stalls?

Send `{ staticVisit: { query, refresh, choice? } }` to the [worker](worker.ts). Use a boolean for `refresh` and either a distributor name or an exact `{ distributor, confirmArea }` answer for `choice`. The worker validates the entire message before downloading. Invalid edits fail even on an unavailable route or a clock behind generation. A valid visit can still return a route or clock warning with a null result.

Use one active visit per worker. A newer visit cancels an unfinished refresh, including when an offline edit arrives. Superseded visits have no reply. The only failure reply is `{ failed: true }`. It can indicate invalid input, a download failure or a comparison error. After a failed visit, submit a valid request with `refresh: false` to inspect the last compatible pair. It exists only in that worker's memory. If no compatible file has loaded, show the gap or initial failure. Keep the prompt's exact town condition. A verified loss of coverage cannot borrow an old comparison.

The [static session](../static.ts) allows 15 seconds for the whole refresh, 4 KiB for the pointer and 4 MiB per snapshot or regional file. It checks declared lengths and counts streamed bytes after HTTP decoding, including when a length is absent. These provisional limits allow headroom above [measured samples](../../audit/p11e.md#bytes). They are local safeguards pending hosted tests.

Supply the current instant on each edit. Show the actual snapshot, `freshness.ageMs`, review deadline and each source's own age and failure flag. The catalogue is stale after a week or at an earlier deadline. If the clock is behind generation the age and comparison are null and `clockBehind` is true. Check the device clock. A fast clock can age or expire evidence early. Offline there is no independent wall clock or way to learn of a later withdrawal.

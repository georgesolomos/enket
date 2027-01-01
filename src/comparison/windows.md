# Conditional charging and export windows

[compareWindows](windows.ts) answers a narrower question than a bill. If this
reading of the offer is right, how much of the window could the home use? Run
the [archived example](../../audit/sapn/README.md#conditional-comparisons) or
the [portable tests](../../test/integration/comparison/windows.test.ts). These
are historical examples. No retailer has been cleared for dispatch.

## Calling the engine

```ts
const comparison = compareWindows(
  { at, date: '2026-12-26', profile: home, day: heating },
  candidates,
  studies,
)
```

- `at` is the decision instant for [screening](../opportunities/screen.ts).
  `date` is a civil date in each proposed contract clock. `day` supplies two
  independent starting states and constant AC powers as in
  [one-day bounds](../opportunities/README.md). This comparison assumes
  scheduled operation. The same limits apply to each clock alternative. A
  household whose loads vary by time will need separate inputs for the shifted
  hours.
- Use a [cached candidate](../interpret/inspect.ts) or a verified archive
  adapter. It must bind the normalised offer to the endpoint and SHA-256 of the
  actual bytes. The pure engine only compares identities. It cannot
  authenticate a caller's hash. Supply [studies](../../audit/sapn/windows.ts)
  independently from code, never from a customer file or a review proposal.
  Each names a distributor, exact revision, source paths, clock hypotheses,
  end-minute convention and supporting reference. A missing, changed or
  non-unique match returns the original evidence and screen with no study or
  windows.
- The [resolver](window-evidence.ts) reads structured prices, units, dates, and
  volumes at the selected paths. A daily block needs an explicit hypothesis,
  P1D, KWH, a whole Wh volume, and a matching unbounded tail. A separate tail
  band must be explicitly selected and match the same export dates and windows.
  Matching hours alone cannot imply stacking or tier order. An inclusive
  incentive is a separate interpretation of an already extracted whole clause
  with its own local hours. Its price includes the base credit. Its tail price
  stays unknown.
- The [calendar](../opportunities/window.ts) accepts a single same-day window
  per band. Absolute feed-in dates apply once, through the end date under this
  hypothesis. Annual seasons may wrap. The real elapsed minutes include DST.
  The full proposed contract day must be inside the offer revision. Each
  hypothesis gets a fresh daily volume at its own midnight, with no other use
  of that block. Overnight, disjoint, overlapping or shared multi-window
  allocations require further work. A separately held billing schedule remains
  held.

## Reading a result

Keep the original evidence, holds and screen beside every window. Never add
alternative clocks, charging and export bounds, or independent benefits. A
scheduled action needs an enabled battery function, owner consent and
willingness to schedule. Retailer permission is always unknown.

| Status | Interpretation |
| --- | --- |
| held | The offer or benefit was excluded, the date or window could not be resolved, or a necessary hardware input was unavailable. Read the reason and retain the source facts. |
| hardware-only | Physical ceiling only. The scheduled action, allowance, tail, or exact volume split remains unavailable. A fair-use threshold can still be compared with the total. |
| conditional | Under the stated interpretation, split the maximum flow across the first block and any excess. Eligibility, retailer control, entitlement, tax, energy origin and rates still need confirmation. |

`hardware.wh` is the maximum AC battery flow ignoring commercial limits.
`totalWh` includes existing house imports or PV exports. The split allocates
these existing flows first. This answers how much room is left for the battery
after serving those uses across the window. It cannot establish the order of an
actual meter trace.

[Daily settlement](../billing/blocks.md) shows how the allocation changes with
time-ordered flows and explicit synthetic terms. The two parts of `block` show
the allocation at maximum throughput. A fractional existing Wh withholds that
split. A null block means unknown or withheld. A zero means the model found
none.

For example, in the
[larger synthetic home](../../test/integration/comparison/windows.test.ts), 12
kWh to the house and 60 kWh to the charger would use 38 kWh of the 50 kWh first
block for charging and put 22 kWh into the paid tail. In a separate sale test,
9 kWh of PV exports leave 21 kWh of the 30 kWh premium block for the battery.
The remaining 30 kWh of battery sales take the lower rate. Each Wh enters one
block only.

No money, tariff permissions or dispatch instructions result. The existing
[v1 reports](../report/README.md) retain their original replay semantics. The
local audit JSON is a diagnostic projection outside that file format.

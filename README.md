# Enket

Enket helps Australian households compare electricity plans with or
without solar and a battery. See what each plan could cost over a year,
what changes in winter, and when to charge or sell power.

**Available locally.** The [national comparison](src/national/README.md)
runs in your browser. The public beta hasn’t launched. The
[next milestone](ROADMAP.md#p13e1-eligibility-and-restricted-offers)
checks whether a household can switch to the recommended plan and
use the rates behind its estimate.

## Start Enket

Run `npm start` and open **[Enket](http://127.0.0.1:4177/)**.
Keep that address bookmarked. Stop Enket with Ctrl+C.

Enket uses the latest code and the most recent completed set of plans
on this computer. Reload the page after either changes. Starting Enket
doesn’t contact retailers. Open **Catalogue details** on the results
page to check when the plans were prepared.

## Setup and checks

On first use, install Node.js 26.14.0 or later in the 26.x series and
the locked dependencies. From the project folder with [mise](mise.toml),
run the following commands. With Node 26 already active, just run
`npm ci` once and then `npm start`.

```sh
mise install
mise exec -- npm ci
mise exec -- npm start
```

A fresh checkout uses clearly labelled fictional plans. A computer with
a completed private catalogue can compare real offers locally. See the
[January coverage report](audit/market/counts.md) for the offers that
reached an annual estimate and the remaining gaps.

### First comparison

1. Enter your postcode and say whether you have solar and a battery.
   Blank sizes default to 10 kW of solar and 32 kWh of usable storage.
2. Select **Compare plans**. Confirm the network or town if asked.
3. Compare the year and winter. If you have solar, try setting
   **Grid export** to zero under **System settings**.
   A plan with cheaper imports may beat one with a higher solar credit.
4. Check your bill for a separate circuit, such as off-peak hot water.
   **Controlled load** starts at **No**. Select **Yes** in **Household
   settings** if you have one. Where supported, the list matches your
   circuit. A missing extra daily charge can prevent a whole-home estimate.

The **Matches** and **Restricted** tabs share one search box and
the same filters. Search all results by retailer, name, or plan ID.
Use **Show 10 more** to keep browsing or **Back to 10** to collapse
the list. Open a plan for **What to check** and **Estimate assumptions**.
Star a plan to keep it in your shortlist when your settings change.
Listings awaiting price review are available for inspection only.

For an example, [try 5000 with both systems](http://127.0.0.1:4177/#postcode=5000&solar=10&battery=32).
The [comparison guide](audit/market/preview.md) explains why some plans
have no annual estimate.

## How the comparison works

Enket uses an example of household demand and solar generation, so you
can start without uploading a bill. Every plan gets the same household
demand, equipment, and limits. Adjust usage, battery reserve, or
charging preferences to see what changes the shortlist. Add your current
plan or enter rates from a bill to compare potential savings.

Yearly estimates apply the listed rates and time windows over 365 days.
Actual usage and prices can change. When the evidence supports a charging
window but leaves a price unknown, Enket shows the window and withholds
the cost. Some battery rewards and subscription allowances still need
verification. Wholesale pricing is outside the beta. Check the exact
plan ID, eligibility, metering, and export permissions with the retailer
before switching.

See the [calculation guide](src/national/calculation.md) for model assumptions
and the [price study](audit/market/prices.md) for independent checks
against archived offers.

## Privacy

The browser resolves the postcode and calculates costs locally. The
server can infer the region from the catalogue file requested on refresh.
Bill rates, preferences, and shortlisted plans stay on the device.

Expand a plan and choose **View on Energy Made Easy** where available.
The new tab sends your postcode and the plan ID to Energy Made Easy
so you can check the rates and eligibility for your area.

A [bookmark](DECISIONS.md#bookmark-a-home) stores the postcode, solar
capacity, and usable battery capacity in the URL fragment. Anyone with
the link can read those values. Reopening the link downloads the current
catalogue and starts a new comparison.

## Development

Enket uses TypeScript, Svelte 5, and a browser worker. The static site
and catalogue are built separately. `npm run build` replaces `dist/` with
the site alone. Use `npm start` to compare plans.

### Frontend prototype

The [Adelaide prototype](design/prototype.md#try-the-historical-prototype)
is a separate design reference. Open [household.html](design/household.html)
directly to inspect it. It uses fixed examples and stays out of the
Enket build.

### Working on the interface

Run `mise exec -- npm run check` to verify the installation.
Use `mise exec -- npm run <script>` for the other tasks below.

| Script | Purpose |
| --- | --- |
| `storybook` | Develop [components with fictional plans](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit) |
| `check` | Check formatting, lint, types, and portable tests |
| `check:coverage` | Run the same checks with engine coverage |
| `test:watch` | Rerun affected Node tests as files change |

The [testing guide](TESTING.md#running-the-checks) lists the checks for
each type of change. Install Chromium’s headless shell for browser tests
and both WebKit and Firefox for the built website.

```sh
mise exec -- npx playwright install --only-shell chromium
mise exec -- npx playwright install webkit firefox
```

### Contributing

Start with the [roadmap](ROADMAP.md) and [architecture](ARCHITECTURE.md).
For frontend changes, follow an edit through the [website](site/README.md).
For a change to the calculation, include a worked example showing which
household decision could change. Keep expected results independent of
the implementation. Use fictional household data and keep personal
details and raw retailer responses out of contributions.

[Design guide](design/README.md) · [Evidence and review](audit/README.md) · [Project decisions](DECISIONS.md) · [Current work](PROGRESS.md)

## Licence

[MIT](LICENSE) © George Solomos

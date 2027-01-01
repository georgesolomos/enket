# Enket

Enket helps Australian households compare electricity plans for a home
battery, rooftop solar, or both. It shows how much each plan could cost
over a year, what changes in winter, and when to charge or sell power.

**[Run the local demo](#setup-and-checks)** with fictional plans.
Enket is open source and in active development. The catalogue of real
offers remains [private](audit/market/preview.md#real-plans-on-this-mac) while we
verify the update process and [distribution rights](review/release-readiness.md#distribution-holds)
ahead of a public beta.

## What works today

In this Adelaide example, **Export** pays 10¢/kWh for surplus solar and
costs the least over the year. **Reward** comes out ahead in winter.
It offers a credit for avoiding evening grid purchases.

![The fictional Adelaide comparison shows Export leading for the year and summer, and Reward leading in winter.](design/plan-comparison.png)

## Setup and checks

Use Node.js 26.14.0 or later in the 26.x series. From the repository root,
run these commands with [mise](mise.toml). If you already have a compatible
Node.js and npm, skip `mise install` and omit `mise exec --`.

```sh
mise install
mise exec -- npm ci
mise exec -- npm run preview:site
```

Open [the demo](http://127.0.0.1:4174/) on port 4174. No account, API key,
or private files are needed. Stop the server with Ctrl+C.

### First comparison

1. Enter **5000**, answer **Yes** to both ownership questions, and leave
   the sizes blank for 10 kW of solar and 32 kWh of usable storage.
   Select **Compare plans**.
2. Open **Export** and **Reward** to compare their buying and selling
   hours and the conditions for each credit.
3. Open **System settings** and set **Grid export in kW** to zero.
   With exports disabled, **Reward** now leads for the year too. Try
   this offline once the plans have loaded.

You can also [try the same postcode with solar alone](ARCHITECTURE.md#trace-a-comparison),
choose between networks at **2113**, or compare midday routines at **6000**.

## How the comparison works

Enket uses an example of household demand and solar generation, so you
can start without uploading a bill. Every plan gets the same household
demand, equipment, and limits. Adjust usage, battery reserve, or
charging preferences to see what changes the shortlist. Add your current
plan or enter rates from a bill to compare potential savings.

Yearly estimates apply the listed rates and time windows over 365 days.
Actual usage and prices can change. When the evidence supports a charging
window but leaves a price unknown, Enket shows the window and withholds
the cost. Check eligibility, metering, and export permissions with the
retailer before switching.

See the [calculation guide](src/national/calculation.md) for model assumptions
and the [price study](audit/market/prices.md) for independent checks
against archived offers.

## Privacy

The browser resolves the postcode and calculates costs locally. The
server can infer the region from the catalogue file requested on refresh.
Bill rates, preferences, and shortlisted plans stay on the device.

A [bookmark](DECISIONS.md#bookmark-a-home) stores the postcode, solar
capacity, and usable battery capacity in the URL fragment. Anyone with
the link can read those values. Reopening the link downloads the current
catalogue and starts a new comparison.

## Development

Enket uses TypeScript, Svelte 5, and a browser worker. The static site
and catalogue are built separately. `npm run build` replaces `dist/` with
the site alone. Use `preview:site` for a working comparison.

### Working on the interface

Run `mise exec -- npm run check` to verify the installation.
Use `mise exec -- npm run <script>` for the other tasks below.

| Script | Purpose |
| --- | --- |
| `dev` | Edit the site with live updates |
| `storybook` | Develop [components with fictional plans](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit) |
| `preview:storybook` | Serve a static build of the examples on the same port |
| `check` | Check formatting, lint, types, and portable tests |
| `test:coverage` | Measure engine coverage |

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

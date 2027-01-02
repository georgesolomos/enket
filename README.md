# Enket

Enket helps Australian households compare electricity plans, with or
without solar and a battery. See which plan could cost less over a year,
whether the answer changes in winter, and when to charge or sell power.

**Enket is open source and runs locally.** The public beta hasn’t launched.
A fresh checkout includes fictional plans. Comparing real offers requires
a separate private catalogue.

[Start Enket](#start-enket) · [Try an example](#first-comparison) ·
[Privacy](#privacy) · [Contribute](#contributing)

## Start Enket

Already installed? Run `npm start` and [open Enket](http://127.0.0.1:4177/).

### Setup and checks

From the project folder, use Node.js 26.14.0 or later in the 26.x series
and npm. Install the locked dependencies once, then start the local site.

```sh
npm ci
npm start
```

If you use [mise](mise.toml), run `mise install`, `mise exec -- npm ci`,
and `mise exec -- npm start` instead.

Open [Enket at 127.0.0.1:4177](http://127.0.0.1:4177/) when the address
appears on this computer. Leave the terminal running. Press Ctrl+C to stop.

### First comparison

**Is a high solar credit still worth paying a higher daily charge?**
Try this with the fictional plans.

1. Enter **5000** and answer **Yes** to solar and battery. Leave the
   sizes blank for 10 kW solar and 32 kWh usable storage. Choose
   **Compare plans**, or [open this home directly](http://127.0.0.1:4177/#postcode=5000&solar=10&battery=32).
2. With **Balanced** selected, Export wins the year and Reward wins
   winter. Star both plans. Open **Shortlist**, then choose
   **Compare shortlisted plans**.
3. Under **System settings**, change **Grid export** from 10 kW to 1 kW.
   Reward now costs **$75.04 less over the year**, while Export still
   costs **$23.32 less over summer**.

Export loses more credit under the lower limit. Reward’s lead depends
on avoiding evening imports. [See what happens without the reward](src/national/README.md#reproduce-the-reversal).

![Fictional 5000 comparison showing Export as the annual and summer pick and Reward as the winter pick before changing the export limit.](design/plan-comparison.png)

[Phone view](design/plan-comparison-phone.png) ·
[Try solar only, battery only, or neither](test/plan-comparison.md#four-household-acceptance-cases)

## How the comparison works

Start with a postcode and two ownership answers. Confirm the network or
town if asked. Every plan gets the same household demand, equipment, and
limits. No account or bill upload is required.

- **Check the home.** Replace seasonal averages with your own usage and
  generation. If your bill shows separately metered hot water, change
  **Controlled load** from **No** to **Yes** in **Household settings**.
- **Compare with your bill.** Add your exact current plan or enter your
  rates. Check **Restricted** for joining conditions. A listed offer can
  have useful hours or rates even when Enket can’t estimate the whole bill.
- **Check the assumptions.** The annual estimate applies today’s listed
  rates and time windows over 365 days. Prices can change. Confirm the
  plan ID, eligibility, meter charges, reward conditions, and export
  permissions before switching.

Starting Enket doesn’t contact retailers. With a private catalogue,
Enket loads the latest completed local assessment. Reload after an
update and check **Catalogue details** for its age. Coverage varies by
supply. Wholesale pricing is deferred. See [why a plan may be missing](audit/market/preview.md)
and the [dated coverage report](audit/market/counts.md).

## Privacy

Your browser resolves the postcode and calculates costs locally. The
server can infer your region from the catalogue file it serves. Once
your comparison loads, keep the page open to recalculate offline.
Reloading needs the local server again.

- A [bookmark](DECISIONS.md#bookmark-a-home) includes your postcode,
  solar capacity, and usable battery capacity after the `#`. Anyone
  with the link can read them. A bookmark starts fresh without saved preferences.
- **Remember on this device** is off by default. Anyone using this
  browser could see the [saved choices](DECISIONS.md#frontend-and-identity).
  To return, open Enket without the bookmark and choose **Resume saved home**.
  **Forget this home** erases the record and stops saving.
- Opening plan details stays local. If you choose **View on Energy Made
  Easy**, that site receives your postcode and the public plan ID.

## Development

Enket uses TypeScript, Svelte 5, and a browser worker. The site and
catalogue build separately. `npm run build` replaces `dist/` with the
site alone. Use `npm start` for a working comparison.

### Working on the interface

Run `mise exec -- npm run storybook` for [fictional component examples](http://127.0.0.1:6006/?path=/story/examples-landing-page--first-visit).
Install Chromium’s headless shell for browser checks. The built site
suite also uses WebKit and Firefox.

```sh
mise exec -- npx playwright install --only-shell chromium
mise exec -- npx playwright install webkit firefox
```

Follow the [design guide](design/README.md) and [browser checks](test/browser.md).
The [Adelaide prototype](design/prototype.md#try-the-historical-prototype)
is a historical reference outside the website build.

### Contributing

Start with the [roadmap](ROADMAP.md#phases-and-completion-criteria) and
[architecture](ARCHITECTURE.md). Explain which household decision your
change could affect. Use fictional inputs, derive expected results
independently, and keep personal details and raw retailer responses private.

Run `mise exec -- npm run check` to verify an installation. For source
or test changes, use `mise exec -- npm run check:coverage` instead and
add the [checks for your change](TESTING.md#running-the-checks).

[Website](site/README.md) · [Calculation engine](src/national/README.md) ·
[Evidence](audit/README.md) · [Decisions](DECISIONS.md) · [Current work](PROGRESS.md)

## Licence

[MIT](LICENSE) © George Solomos

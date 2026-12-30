# Enket plan comparison

Run `mise exec -- npm run preview` after [setup](../README.md#setup-and-checks). Open [localhost](http://127.0.0.1:4173). This is a loopback-only server with **synthetic files**. It serves the [same build](build.ts) as the browser checks and adds an example notice. The example reviews are dated. A later clock can remove a price.

## Try a decision

- **Can I refill in winter?** Enter 5000, no solar, battery. Leave the size empty. In FREE1@EME, the 11–15 tier covers 18.8 kWh at home and 5.2 kWh for charging if permitted. In **Edit assumptions** decline grid charging, then apply. The house keeps its share. To keep free top-ups and skip paid ones, leave grid charging available and choose **Free hours only** under **Free grid charging**. This leaves the sale routine unchanged. The [Storybook control](../design/eucalyptus.md#battery-preferences) combines the two questions. Try 3062 and AusNet for a disputed price. A physical 13.3 kWh opening is insufficient evidence for a free refill.
- **How much energy can I spare?** Under **Edit assumptions**, try changing overnight use or summer midday use. Each is a four-hour total in kWh. The winter input remains average kW for the whole home over the midday period. Adjust solar by season if applicable. The percentages scale each local month or the supplied daily yield. Blank fields restore the examples, while zero removes the input. See [recurring purchases](../src/national/README.md#recurring-purchases-and-sales).
- **Is it worth selling?** Enter 5000 and Yes twice. Inspect the summer and winter terms, shortlist two offers and open **Side by side**. Set and forget skips paid top-ups and scheduled sales. A star filters the shortlist, keeping a version preserves it for inspection and a pin supplies a reference. Each acts independently on an exact revision. A managed subscription can still lack a price.
- **Would a limit change my choice?** With solar alone, use BASE1@EME as current. Compare EXPORT1@EME before and after a zero export limit. The extra daily charge now outweighs the credit. With neither system, look for supply and purchases alone. See the [four cases](../test/plan-comparison.md#four-household-acceptance-cases).

- **Does my evening price matter?** Choose **Add my current plan → Enter or edit rates**. Enter your daily supply charge and ordinary price in dollars. Under Buy, add a weekday period from 16:00 to 21:00 at `0.55`. Compare Wednesday and Saturday in the preview. Solar homes can add independent direct Sell rates. For a free period select No cap only if confirmed, or enter the first kWh and the excess rate. The household reference stays outside the list of plans to join.

## What stays local

[The page](app.ts) requests a comparison from the [national worker](../src/national/README.md). It sends a new random ID and decision time on each edit. Only the latest reply counts. Downloads occur on first comparison, change of location or network and explicit refresh. A failed refresh tries the compatible in-memory catalogue. **Start over** discards that worker. Closing the page loses the session. The host can infer the selected network. No household fields enter the request paths.

[Files](files.ts) are UTF-8 JSON up to 1 MiB. Both `enket-home-2` and `enket-result-2` store the query, units and optional network confirmation. Result files also store the snapshot and visible annual estimates or reasons by exact key. Treat these files as personal. Loading one replaces settings and recalculates. A saved number cannot supply a price. With the page and network file open, import and change settings offline. For a different area load the new file explicitly. Version 1 bills restore their optional evening rate as a daily 16–20 period. The editor accepts [scheduled household rates](../src/national/README.md#local-edits-and-household-prices). Bill uploads, traces, extra charges, one-off discounts and unrecognised settings are unsupported.

## Static assets

`mise exec -- npm run build` writes four files into ignored `dist/`. Serve those assets at the origin root over HTTPS or loopback with the separately approved [catalogue layout](../ARCHITECTURE.md#national-edition-transitions). The build includes no example offers or approved data. No real distribution is authorised. See [checks](../TESTING.md#how-the-plan-comparison-check-works).

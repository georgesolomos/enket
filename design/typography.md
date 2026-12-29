# Nunito Sans for Enket

**[Chosen for Eucalyptus](../DECISIONS.md#frontend-and-identity)** · The owner preferred Nunito Sans for its warm, rounded shapes. Use the same family for instructions, controls and numbers. Keep the action and the retailer check easy to read before opening the details.

<img src="nunito-phone.png" width="320" alt="Steady winter example. Charge at midday from 11:00 to 15:00. The home uses 18.8 kWh, leaving 5.2 kWh for the battery. Check retailer permission. Indicative cost $5.13 per winter day.">

On narrow screens let the time move below the action. Keep units with quantities and let the price period wrap if necessary. In a standalone Chromium specimen at 320 and 390 CSS pixels, both Nunito Sans and the system fallback fit without horizontal overflow at 16 and 32 px root sizes. This checks the example only. The [current site](../site/README.md) still uses system fonts.

## How the alternatives compare

![The same midday charging advice in Nunito Sans, Atkinson Hyperlegible Next and Source Sans 3. Each shows 11:00–15:00, 18.8 kWh of household use, 5.2 kWh of charging and $5.13 per winter day.](type-comparison.png)

The example uses [Steady on a synthetic winter day](../test/site/choices.spec.ts). The small credit, cents and character pairs at the right are independent type samples. Compare the zero with capital O, and the digit 1 with capital I and lowercase l.

| Candidate | What to look for | Latin WOFF2 tested |
| --- | --- | ---: |
| A · [Nunito Sans](https://github.com/google/fonts/blob/main/ofl/nunitosans/OFL.txt) | Soft, open shapes suit the household voice. Check similar letters in long plan IDs. | 33,376 bytes |
| B · [Atkinson Hyperlegible Next](https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegiblenext/OFL.txt) | The slashed zero and distinct letter shapes help separate codes. Check how busy the times feel. | 33,260 bytes |
| C · [Source Sans 3](https://github.com/google/fonts/blob/main/ofl/sourcesans3/OFL.txt) | Compact figures leave space for labels. Check body size at phone width. | 29,648 bytes |

## Reading and implementation

- Use sentence case and normal letter spacing for instructions. Keep prices and times easy to find without shrinking permission checks or units.
- Start with a 1 rem body at 1.5 line height, regular 400 for reading, 600 for controls and 700 for emphasis. The phone specimen uses 1.125 rem for the time and 1.4375 rem for the action and price. Review these sizes in the first live component.
- Use `font-variant-numeric: tabular-nums` and right-align comparable amounts. Keep the weight consistent down a column. Keep a number with its unit, distinguish credits from charges, and show missing amounts in words. A zero is meaningful.
- Check the [four household journeys](../test/plan-comparison.md#four-household-acceptance-cases) with the chosen family and the system fallback. Include 320 px width, enlarged text, long IDs, a missing price and a value below one cent.

## Verification and licence

On 29 December 2026, the comparison used unmodified Fontsource Variable Latin upright weight files from `@fontsource-variable/nunito-sans@6.0.1`, `@fontsource-variable/atkinson-hyperlegible-next@6.0.0` and `@fontsource-variable/source-sans-3@6.0.1`. The samples use 16 px body text, 23 px headings and prices, and 18 px times. Captions use the system font.

The Chromium check measured ten repetitions of each digit at 16 px for weights 400, 600 and 700, with and without tabular numerals. The three files above have equal digit widths within each weight with tabular numerals enabled. Atkinson needs the setting. Source Sans 3 changes digit width between weights. The tested `@fontsource-variable/dm-sans@6.0.1` Latin weight file still had unequal widths with the setting enabled. Repeat these checks when the browser or font file changes.

Each linked family licence and the corresponding package notice use the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). It permits bundling with Enket’s [MIT-licensed software](../LICENSE). The font keeps its own licence. This comparison contains rendered text only.

The [showcase](eucalyptus.md#component-showcase) uses the pinned Nunito Sans file above. The CSS family alias `Enket Nunito Sans` keeps Storybook’s own regular and bold faces separate. [Vite bundles the unchanged WOFF2](../site/ui/eucalyptus.css) and [preparation](../showcase/prepare.ts) copies its copyright and complete OFL to `nunito-sans-OFL.txt`. [Browser checks](../test/showcase/comparison.spec.ts) compare both files byte for byte with the locked package, exercise offline interaction and block font loads to test the system fallback. Preserve this arrangement when the site migrates. Respect Reserved Font Names if modifying a font. The current national site still ships no fonts.

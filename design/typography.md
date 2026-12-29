# Choosing an Enket typeface

**Open decision** · Which family feels welcoming while keeping times, prices and plan IDs easy to distinguish? Start with one family across headings, controls and numbers. The [Eucalyptus guide](eucalyptus.md) sets the visual context.

![The same midday charging advice in Nunito Sans, Atkinson Hyperlegible Next and Source Sans 3. Each shows 11:00–15:00, 18.8 kWh of household use, 5.2 kWh of charging and $5.13 per winter day.](type-comparison.png)

The example uses [Steady on a synthetic winter day](../test/site/choices.spec.ts). The small credit, cents and character pairs at the right are independent type samples. Compare the zero with capital O, and the digit 1 with capital I and lowercase l.

| Candidate | What to look for | Latin WOFF2 tested |
| --- | --- | ---: |
| A · [Nunito Sans](https://github.com/google/fonts/blob/main/ofl/nunitosans/OFL.txt) | Soft, open shapes suit the household voice. Check similar letters in long plan IDs. | 33,376 bytes |
| B · [Atkinson Hyperlegible Next](https://github.com/google/fonts/blob/main/ofl/atkinsonhyperlegiblenext/OFL.txt) | The slashed zero and distinct letter shapes help separate codes. Check how busy the times feel. | 33,260 bytes |
| C · [Source Sans 3](https://github.com/google/fonts/blob/main/ofl/sourcesans3/OFL.txt) | Compact figures leave space for labels. Check body size at phone width. | 29,648 bytes |

## Reading and implementation

- Use sentence case and normal letter spacing for instructions. Keep prices and times easy to find without shrinking permission checks or units.
- Test a 1 rem body, regular 400 for reading, 600 for controls and 700 for emphasis. Keep these provisional until the chosen font is shown on a narrow screen.
- Use `font-variant-numeric: tabular-nums` and right-align comparable amounts. Keep the weight consistent down a column. Keep a number with its unit, distinguish credits from charges, and show missing amounts in words. A zero is meaningful.
- Check the [four household journeys](../test/plan-comparison.md#four-household-acceptance-cases) with the chosen family and the system fallback. Include 320 px width, enlarged text, long IDs, a missing price and a value below one cent.

## Verification and licence

On 29 December 2026, the comparison used unmodified Fontsource Variable Latin upright weight files from `@fontsource-variable/nunito-sans@6.0.1`, `@fontsource-variable/atkinson-hyperlegible-next@6.0.0` and `@fontsource-variable/source-sans-3@6.0.1`. The samples use 16 px body text, 23 px headings and prices, and 18 px times. Captions use the system font.

In Chromium, measure ten repetitions of each digit at 16 px for weights 400, 600 and 700, with and without tabular numerals. The three files above have equal digit widths within each weight with tabular numerals enabled. Atkinson needs the setting. Source Sans 3 changes digit width between weights. The tested `@fontsource-variable/dm-sans@6.0.1` Latin weight file still had unequal widths with the setting enabled. These observations apply to those files and browser, not every release or device.

Each linked family licence and the corresponding package notice use the [SIL Open Font License 1.1](https://openfontlicense.org/open-font-license-official-text/). It permits bundling with Enket’s [MIT-licensed software](../LICENSE). The font keeps its own licence. This comparison contains rendered text only.

When implementing, pin the selected release, keep the file unchanged, include its copyright and complete OFL text with distributed copies, and respect any Reserved Font Names if modifying it. Serve the asset locally with a system fallback and no font service requests. Verify the distributed notice, first-load requests and offline rendering. No candidate font ships in the current site.

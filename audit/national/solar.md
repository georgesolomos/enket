# Solar generation by city

The monthly estimate sets how much solar is available. The hourly
shares determine whether it arrives in time for a particular sale.
Use the same profile for every plan in a comparison.

## Monthly solar guide

The [eight capital city estimates](../../design/solar-kwh-per-kw-day.csv) give
average daily generation in kWh per kW of panels for each month. Multiply by
panel capacity once. For Adelaide with 10 kW, that gives roughly 63 kWh/day in
January and 20 in June. Use the same generation for every plan and strategy.
These are illustrative city estimates. They cannot tell us how much solar
arrives during a particular free hour or what a roof will produce on a cloudy
day.

Use
[Energy.gov.au's typical daily output by city](https://www.energy.gov.au/solar/get-know-solar-technology/solar-panels)
as the annual baseline. Scale it by each month's average daily horizontal solar
exposure divided by the full period's daily average. This assumes generation
varies in proportion to available sunlight. Roof direction, shading, inverter
clipping, and local weather can change the result. The old page embedded only
Adelaide. Current files carry local monthly values or an explicit gap.

Solar exposure comes from the
[NASA POWER Project](https://power.larc.nasa.gov/docs/acknowledgements/) at
NASA Langley Research Center. The
[hourly point API](https://power.larc.nasa.gov/docs/services/api/temporal/hourly/)
supplied all-sky horizontal radiation (`ALLSKY_SFC_SW_DWN`, Wh/m², UTC). Group
hour midpoints by local standard month, 2016–2025 inclusive. Average over all
calendar days, including leap days, and round the final factors to two
decimals. The eight points (latitude, longitude) are Adelaide (-34.93, 138.60),
Brisbane (-27.47, 153.03), Canberra (-35.28, 149.13), Darwin (-12.46, 130.84),
Hobart (-42.88, 147.33), Melbourne (-37.81, 144.96), Perth (-31.95, 115.86),
and Sydney (-33.87, 151.21).

## Hourly solar guide

The [offline profiles](../../src/national/sunlight.ts) use the hourly sunlight
from those same eight points. Each of the twelve local months has 24 shares.
Multiply the daily panel estimate by each share divided by 10,000, then apply
the inverter limit. The profile approximates typical timing for a city. It does
not forecast individual weather, panel orientation, or shade.

The [generator](sunlight.mjs) reads NASA POWER UTC hours covering 31 December
2015 through 31 December 2025. The command overwrites
`src/national/sunlight.ts`. Run
`mise exec -- node audit/national/sunlight.mjs DIRECTORY` with the original
Adelaide response as `hourly.json` and the others named by city, e.g.
`Sydney.json`. Check coordinates, units, and continuous coverage. Place each
half of the observed hour in its local clock hour to handle the half-hour
offsets. Use local daylight saving as observed from 2016 through 2025,
including all 3,653 days. Transition months average the two clock settings.
Round cumulative shares so each day sums to one. No raw files or external calls
are needed to run the app.

For 10 kW in Adelaide, January averages 63.1 kWh before clipping. About 2.56
kWh arrives from 18–19. With a 2 kW load, 2 kWh goes to the home and 0.56 kWh
remains for storage or direct export. With room in a battery, it can offset
later demand or fund an eligible later sale. June has about 0.54 kWh from
16–17. Other cities can have quite different shoulders. A
[site](../../src/national/regions.ts) names its representative city explicitly.
Sharing a time zone alone tells us little about local generation.

import { exampleSizes } from '../model.ts'
import type { HomeRequest } from '../../src/national/request.ts'

export type Limit = 'inverterKW' | 'importLimitKW' | 'exportLimitKW'
export type SystemSettings = { minimumPercent: number } & Partial<Record<Limit, number | undefined>>
export const defaultSystem: SystemSettings = { minimumPercent: 10 }

/** Usable capacity in hundredths of a kWh, whole percent. Round up to the
 * worker's next whole Wh so the comparison never dips below the chosen floor. */
export function minimumCharge(usableKWh: number, percent: number) {
  return Math.ceil((Math.round(usableKWh * 100) * percent) / 10) / 1000
}

/** Apply the panel to an example home. Blank power fields use worker defaults.
 * Recompute from the percentage on each edit, never from rounded energy. */
export function withSystem(
  home: HomeRequest['home'],
  settings: SystemSettings,
): HomeRequest['home'] {
  return {
    ...home,
    reserveKWh: home.battery
      ? minimumCharge(home.usableKWh ?? exampleSizes.battery, settings.minimumPercent)
      : undefined,
    inverterKW: home.solar || home.battery ? settings.inverterKW : undefined,
    importLimitKW: settings.importLimitKW,
    exportLimitKW: home.solar ? settings.exportLimitKW : undefined,
  }
}

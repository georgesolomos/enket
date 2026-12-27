// Reduced owner-supplied postcode quote. No address, source response or AER revision.
import type { Quote } from '../../../src/home/catalogue.ts'

export function aglRewards(): Quote {
  return {
    key: 'agl-battery-rewards-5000',
    family: 'agl-rewards',
    source: 'supplementary-quote',
    postcode: '5000',
    distributor: 'SA Power Networks',
    usage: 'TIME_OF_USE',
    requires: ['battery', 'digital-meter'],
    purchaseGST: 'included',
    supplyAUD: '1.74603',
    purchases: {
      unit: 'KWH',
      peak: '0.48004',
      morningPeak: { from: '06:00', until: '10:00' },
      peakWindow: { from: '15:00', until: '01:00' },
      oneTo6: '0.31207',
      midday: '0.22055',
      refillWindow: { from: '10:00', until: '15:00' },
    },
    retailer: {
      basis: 'timed',
      pricing: 'single-per-window',
      outsideAUDPerKWh: '0.01',
      evening: { from: '17:00', until: '21:00', audPerKWh: '0.26' },
    },
    inverterOrExportLimitKVAPerPhase: 10,
    vpp: { enrolment: 'separate', selfScheduling: true },
  }
}

// Emit synthetic fixtures only. Never write a household report to the source tree.
import { candidates } from './comparison.ts'
import { study } from './scenarios.ts'
import { exportReport, importReport, replayReport } from '../src/report/files.ts'
import { summaryCSV } from '../src/report/csv.ts'
import assert from 'node:assert/strict'

const json = exportReport(study, candidates, '2026-12-25T00:00:00Z')
const report = importReport(json)
assert.deepEqual(replayReport(json, candidates), report.comparison)
if (process.argv.includes('--csv')) process.stdout.write(summaryCSV(json))
else console.log(json)

// Shared trace and private v1 file API. Candidates come from trusted caller code.
// Keep archive access, review, and experimental tariff exercises separate.
export { compareScenario, type Candidate, type ComparisonInput } from './comparison/compare.ts'
export { compareScenarios, type ScenarioSet } from './comparison/scenarios.ts'
export {
  exportProfile,
  importProfile,
  exportReport,
  importReport,
  replayReport,
  limits,
  type Report,
} from './report/files.ts'
export { summaryCSV } from './report/csv.ts'

import type { Response } from '../src/national/worker.ts'

export type Result = NonNullable<Response['result']>
export type Model = Result['comparison']
export type Row = Model['versions'][string]
export type Band = Row['timeline'][number]['bands'][number]
export type Day = NonNullable<Row['summer']>
export type Season = 'summer' | 'winter'

class Fragment {
  value: string
  constructor(value: string) {
    this.value = value
  }
}
type Content = string | number | boolean | null | undefined | Fragment | Content[]
function escape(value: Content): string {
  if (value instanceof Fragment) return value.value
  if (Array.isArray(value)) return value.map(escape).join('')
  if (typeof value === 'boolean' || value == null) return ''
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
// Interpolate into text and quoted attributes only. Never trust file or offer text as markup.
export function html(parts: TemplateStringsArray, ...values: Content[]) {
  return new Fragment(parts.reduce((out, part, i) => out + part + escape(values[i]), ''))
}
export const byId = (id: string) => document.getElementById(id)!
export function field(id: string) {
  return byId(id) as HTMLInputElement
}
export function select(
  id: string,
  title: string,
  options: Record<string, string>,
  current: string,
) {
  return html`<label
    >${title}<select id="${id}">
      ${Object.entries(options).map(
        ([value, text]) =>
          html`<option value="${value}" ${current === value ? 'selected' : ''}>${text}</option>`,
      )}
    </select></label
  >`
}
export function toggle(id: string, title: string, checked: boolean) {
  return html`<label class="check"
    ><input type="checkbox" id="${id}" ${checked ? 'checked' : ''} />${title}</label
  >`
}
export function action(id: string, label: string, primary = false) {
  return html`<button type="button" id="${id}" class="${primary ? 'primary' : ''}">
    ${label}
  </button>`
}
export function amount(value: string | null, unit = '') {
  if (value === null) return 'Unknown'
  const v = Number(value)
  if (v !== 0 && Math.abs(v) < 0.01) return (v < 0 ? '−' : '') + '< $0.01' + unit
  return (
    (v < 0 ? '−' : '') +
    '$' +
    Math.abs(v).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
    unit
  )
}
export function energy(value: string | null) {
  if (value === null) return 'Unknown'
  if (Number(value) > 0 && Number(value) < 0.01) return '< 0.01 kWh'
  return Number(value).toLocaleString('en-AU', { maximumFractionDigits: 2 }) + ' kWh'
}

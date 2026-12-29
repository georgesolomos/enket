import type { Page } from '@playwright/test'

export function household(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const answer = async (item: string, yes: boolean) =>
    page
      .getByRole('group', { name: 'Do you have ' + item + '?' })
      .getByLabel(yes ? 'Yes' : 'No', { exact: true })
      .check()
  const visit = async (solar: boolean, battery: boolean, postcode = '5000') => {
    await page.getByLabel('Postcode', { exact: true }).fill(postcode)
    await answer('solar', solar)
    await answer('a battery', battery)
    await button('Compare plans').click()
  }
  const plan = (name: string) => page.getByRole('article', { name, exact: true })
  const edit = async (label: string, value: string) => {
    await page.getByLabel(label, { exact: true }).fill(value)
    await button('Apply changes').click()
  }
  const choose = async (name: string, value: string) =>
    page.getByRole('combobox', { name, exact: true }).selectOption(value)
  const star = async (name: string) => {
    const p = plan(name)
    await p.getByRole('button', { name: '☆ Shortlist' }).press('Enter')
    await p.getByRole('button', { name: '★ Remove star' }).waitFor()
  }
  const pin = async (name: string) => {
    await plan(name).getByRole('button', { name: 'Use as current' }).click()
    await button('Remove current').waitFor()
  }
  const expand = async (name: string) => plan(name).getByText('Hours, rates & conditions').click()
  const save = async (kind: string) => {
    const download = page.waitForEvent('download')
    await button('Save ' + kind).click()
    const file = await download
    const stream = await file.createReadStream()
    return (await stream.toArray()).join('')
  }
  const load = async (text: string) => {
    const choosing = page.waitForEvent('filechooser')
    await button('Open local file').click()
    await (
      await choosing
    ).setFiles({ name: 'profile.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  }
  return { choose, star, pin, expand, save, load, visit, plan, edit, button, answer }
}

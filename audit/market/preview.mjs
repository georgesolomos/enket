import { preview } from '../../test/site/server.ts'
import { edition } from '../../test/helpers/edition.ts'
import { buildRegionalRelease } from '../../src/national/build.ts'
import { objectLimit } from '../../src/static.ts'
import { marketSelection } from './selection.mjs'

// This origin exists only for private local review. Never copy into dist.
const catalogue = edition(await buildRegionalRelease(await marketSelection({ prices: true })))
for (const raw of catalogue.values())
  if (Buffer.byteLength(raw) > objectLimit) throw Error('Oversized catalogue')
const { url } = await preview(4176, catalogue)
console.log('Private residential comparison · ' + url)

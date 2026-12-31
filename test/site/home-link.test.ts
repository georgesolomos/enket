import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { homeFragment, readHome } from '../../site/home-link.ts'

describe('Bookmarked home', () => {
  it('uses only submitted equipment and the postcode, including a leading zero', () => {
    const draft = {
      postcode: '0800',
      solar: true,
      battery: false,
      solarKW: 6.65,
      usableKWh: 13.5,
      bill: 'private',
      network: 'not confirmed',
    }
    assert.equal(homeFragment(draft), '#postcode=0800&solar=6.65&battery=0')
    assert.deepEqual(readHome('#battery=0&postcode=0800&solar=6.65'), {
      postcode: '0800',
      solar: true,
      solarKW: 6.65,
      battery: false,
    })
  })
  it('makes the example sizes explicit and distinguishes absent equipment', () => {
    for (const solar of [false, true])
      for (const battery of [false, true]) {
        const hash = homeFragment({ postcode: '5000', solar, battery })
        assert.equal(
          hash,
          '#postcode=5000&solar=' + (solar ? 10 : 0) + '&battery=' + (battery ? 32 : 0),
        )
        assert.deepEqual(readHome(hash), {
          postcode: '5000',
          solar,
          battery,
          ...(solar && { solarKW: 10 }),
          ...(battery && { usableKWh: 32 }),
        })
      }
    assert.deepEqual(readHome('#postcode=2113&solar=0.01&battery=100'), {
      postcode: '2113',
      solar: true,
      battery: true,
      solarKW: 0.01,
      usableKWh: 100,
    })
  })
  it('rejects incomplete, duplicate, extra, and invalid fields without guessing a household', () => {
    for (const fragment of [
      '',
      '?postcode=5000&solar=10&battery=32',
      '#?postcode=5000&solar=10&battery=32',
      '#postcode=5000&solar=10&battery=32&',
      '#postcode=5000&solar=10',
      '#postcode=800&solar=10&battery=32',
      '#postcode=5000&battery=0&battery=0',
      '#postcode=5000&solar=10&battery=0&postcode=0800',
      '#postcode=5000&solar=10&battery=0&network=Ausgrid',
      '#postcode=5000&solar=10&battery=0&bill=private',
      '#postcode=5000&solar=1.001&battery=32',
      ...['', '-1', '1e1', 'NaN', '100.01', '0.001', '0x10', '+5', '1%20', '5abc'].map(
        (value) => '#postcode=5000&solar=10&battery=' + value,
      ),
    ])
      assert.equal(readHome(fragment), undefined, fragment)
  })
})

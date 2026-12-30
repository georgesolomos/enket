import { mount } from 'svelte'
import './ui/eucalyptus.css'
import HouseholdEntry from './ui/HouseholdEntry.svelte'
import illustration from '../design/rooftop.svg'

const worker = new Worker(new URL('../src/national/worker.ts', import.meta.url), { type: 'module' })
mount(HouseholdEntry, {
  target: document.body,
  props: {
    illustration,
    oncompare(home) {
      worker.postMessage({
        id: crypto.randomUUID(),
        staticVisit: { query: { home, at: new Date().toISOString() }, refresh: true },
      })
    },
  },
})

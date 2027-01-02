import { mount } from 'svelte'
import './ui/eucalyptus.css'
import App from './App.svelte'
import { onGuide } from './guide.ts'
import HowItWorks from './ui/HowItWorks.svelte'

if (onGuide(location.pathname)) {
  mount(HowItWorks, { target: document.body })
} else mount(App, { target: document.body })

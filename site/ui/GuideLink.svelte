<script lang="ts">
  import { guidePath, onGuide } from '../guide.ts'
  import HowItWorks from './HowItWorks.svelte'

  let { generatedAt }: { generatedAt?: string } = $props()
  let reading = $state(false)
  let dialog = $state<HTMLDialogElement>()
  const title = document.title

  function navigate() {
    reading = onGuide(location.pathname)
    if (!reading) dialog?.close()
    document.title = reading ? 'How Enket works' : title
  }

  function open(event: MouseEvent & { currentTarget: HTMLAnchorElement }) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    history.pushState(null, '', event.currentTarget.href)
    navigate()
  }

  function back() {
    history.back()
  }
</script>

<svelte:window onpopstate={navigate} />

<a class="guide" href={guidePath} onclick={open}>How Enket works</a>
{#if reading}
  <dialog
    bind:this={dialog}
    aria-label="How Enket works"
    {@attach (page) => page.showModal()}
    oncancel={(event) => {
      event.preventDefault()
      back()
    }}
  >
    <HowItWorks {generatedAt} {back} />
  </dialog>
{/if}

<style>
  .guide {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    font-size: 0.9375rem;
    color: var(--green);
    font-weight: 800;
    text-underline-offset: 0.2em;
  }
  dialog {
    border: 0;
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
    overscroll-behavior: contain;
    text-align: left;
    background: var(--page);
    color: var(--ink);
  }
</style>

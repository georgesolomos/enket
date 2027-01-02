<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte'
  import type { EntryHome } from '../model.ts'
  import EnketHeader from './EnketHeader.svelte'
  import PostcodeField from './PostcodeField.svelte'
  import EquipmentQuestion from './EquipmentQuestion.svelte'
  import ActionButton from './ActionButton.svelte'

  let {
    initial,
    note = 'No bill or account needed',
    linkError = false,
    illustration,
    followUp,
    oncompare,
    onresume,
    onforget,
  }: {
    initial?: EntryHome | undefined
    note?: string
    linkError?: boolean
    illustration: string
    followUp?: Snippet | undefined
    onresume?: (() => void) | undefined
    onforget?: (() => void) | undefined
    oncompare: (home: EntryHome) => string | undefined
  } = $props()

  const noteId = $props.id()
  let form: HTMLFormElement
  // Seed once per link. Ordinary edits and returning from results keep the local draft.
  const seed = untrack(() => initial)
  let postcode = $state(seed?.postcode ?? '')
  let solar = $state(seed?.solar)
  let battery = $state(seed?.battery)
  let solarKW = $state(seed?.solarKW)
  let usableKWh = $state(seed?.usableKWh)
  let issue = $state<string>()

  export function focusPostcode() {
    form.querySelector<HTMLInputElement>('input[name=postcode]')?.focus()
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    // Trigger the controls' own inline messages without native validation bubbles.
    if (!form.checkValidity() || solar === undefined || battery === undefined) {
      await tick()
      form.querySelector<HTMLInputElement>('input:invalid')?.focus()
      return
    }
    // Svelte can return null for a cleared number and undefined for an untouched one.
    issue = oncompare({
      postcode,
      solar,
      battery,
      ...(solar && typeof solarKW === 'number' && { solarKW }),
      ...(battery && typeof usableKWh === 'number' && { usableKWh }),
    })
    if (issue) {
      await tick()
      focusPostcode()
    }
  }
</script>

<EnketHeader {onresume} {onforget} />
<main>
  <div class="spread">
    <div class={['welcome', { secondary: !!followUp }]}>
      <svelte:element this={followUp ? 'p' : 'h1'} class="title">
        Which electricity plan suits your home?
      </svelte:element>
      <p class="intro">
        Compare estimated costs for summer, winter, and the whole year. See when to buy power,
        charge a battery, or sell spare solar.
      </p>
    </div>
    <img src={illustration} alt="" width="500" height="255" />
    {#if followUp}
      <div class="panel follow-up">{@render followUp()}</div>
    {/if}
    <form
      class="panel"
      hidden={!!followUp}
      bind:this={form}
      novalidate
      onsubmit={submit}
      autocomplete="off"
    >
      <h2>About your home</h2>
      {#if linkError}<p class="entry-error" role="alert">
          This home link is incomplete or invalid. Enter your details to compare plans.
        </p>{/if}
      <div class="fields">
        <div class="row">
          <PostcodeField
            {issue}
            bind:value={
              () => postcode,
              (value) => {
                postcode = value
                issue = undefined
              }
            }
          />
        </div>
        <div class="row">
          <EquipmentQuestion equipment="solar" bind:owned={solar} bind:size={solarKW} />
        </div>
        <div class="row">
          <EquipmentQuestion equipment="battery" bind:owned={battery} bind:size={usableKWh} />
        </div>
      </div>
      <ActionButton label="Compare plans" type="submit" arrow aria-describedby={noteId} />
      <p class="note" id={noteId}>{note}</p>
    </form>
  </div>
  <p class="privacy">
    <strong>Enket compares plans entirely on your device.</strong>
    Your postcode, equipment details, and electricity usage are never sent to our servers.
  </p>
</main>

<style>
  main {
    padding: clamp(2rem, 10vh, 6.25rem) var(--gutter) 1rem;
  }
  .privacy {
    max-width: 45rem;
    margin: 1.25rem auto 0;
    color: var(--secondary);
    font-size: 0.9375rem;
    text-align: center;
    text-wrap: balance;
  }
  .privacy strong {
    display: block;
    color: var(--ink);
    font-weight: 800;
  }
  .spread {
    display: grid;
    grid-template-columns: 1fr 1.07fr;
    grid-template-rows: auto 1fr;
    background: var(--green);
    border-radius: var(--radius);
    border: 1px solid var(--rule);
    max-width: 63rem;
    margin-inline: auto;
    overflow: clip;
    box-shadow: 0 14px 48px #123d380b;
  }
  .welcome {
    grid-row: 2;
    grid-column: 1;
    align-self: start;
    padding: 2rem 2.5rem 2.35rem;
    color: var(--surface);
  }
  .title {
    font-size: clamp(2rem, 3.02vw, 2.45rem);
    font-weight: 850;
    letter-spacing: -0.045em;
    line-height: 1.08;
    text-wrap: balance;
  }
  .intro {
    margin-top: 0.85rem;
    font-size: 1.04rem;
    text-wrap: pretty;
  }
  .spread img {
    grid-column: 1;
    grid-row: 1;
    width: 100%;
    height: auto;
    display: block;
  }
  .panel {
    padding: clamp(2.65rem, 4.1vw, 3.6rem) clamp(1.75rem, 3.35vw, 3.125rem) 2.4rem;
    min-width: 0;
    grid-row: 1/3;
    grid-column: 2;
    background: var(--surface);
    display: flex;
    flex-direction: column;
  }
  .panel[hidden] {
    display: none;
  }
  .follow-up {
    padding-block: 1.65rem 2rem;
    justify-content: center;
  }
  form h2 {
    font-size: 1.7rem;
    letter-spacing: -0.042em;
    line-height: 1.18;
    margin-bottom: 1.25rem;
    font-weight: 800;
  }
  .fields {
    container-type: inline-size;
  }
  .row {
    border-top: 1px solid var(--rule);
    padding-block: 0.8rem;
  }
  form :global(.primary) {
    width: 100%;
    margin-top: 0.75rem;
  }
  form .note {
    font-size: 0.875rem;
    color: var(--secondary);
    text-align: center;
    margin-top: 0.65rem;
  }
  @container (max-width:52rem) {
    main {
      padding-block: 1rem;
    }
    .spread {
      display: flex;
      flex-direction: column;
      max-width: 33rem;
      background: var(--surface);
    }
    .welcome {
      color: var(--ink);
      padding: 1.5rem 1.5rem 1.1rem;
    }
    .intro {
      color: var(--secondary);
    }
    .panel {
      padding: 0 1.5rem 1.5rem;
    }
    .secondary {
      display: none;
    }
    .panel.follow-up {
      padding-block: 0.85rem 1.55rem;
    }
    form h2 {
      display: none;
    }
    .spread img {
      order: 3;
      max-height: 13rem;
      object-fit: cover;
    }
  }
  @container (max-width:30rem) {
    main {
      padding-block: 0.875rem;
    }
    .welcome {
      padding: 1.35rem 1.1rem 1rem;
    }
    .panel {
      padding: 0 1.1rem 1.25rem;
    }
    .title {
      font-size: 1.9rem;
    }
    .intro {
      font-size: 0.955rem;
      line-height: 1.43;
      margin-top: 0.6rem;
    }
    form .note {
      font-size: 0.85rem;
      margin-top: 0.55rem;
    }
    form :global(.primary) {
      margin-top: 0.55rem;
    }
    .spread img {
      max-height: 10.75rem;
    }
  }
  @container (max-width:24rem) {
    .row {
      padding-block: 0.56rem;
    }
  }
  @container (max-width:22rem) {
    .welcome {
      padding: 1rem 0.75rem 0.9rem;
    }
    .panel {
      padding: 0 0.75rem 1rem;
    }
    .title {
      font-size: 1.7rem;
    }
  }
</style>

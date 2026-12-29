import { addons } from 'storybook/manager-api'

// Leave room for the shared clock and prices in the whole-page examples.
addons.setConfig({
  layoutCustomisations: {
    showPanel: (state, visible) =>
      state.storyId?.startsWith('plan-comparison--') ? false : visible,
  },
})

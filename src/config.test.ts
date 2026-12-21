import {describe, expect, it} from 'vitest'

import {resolveConfig} from './config'

describe('resolveConfig', () => {
  it('shows titles on hover only, without icons, by default', () => {
    for (const options of [undefined, true, {}]) {
      const config = resolveConfig(options)
      expect(config.showTitles).toBe(false)
      expect(config.showIcons).toBe(false)
    }
  })

  it('turns on titles and icons', () => {
    const config = resolveConfig({showTitles: true, showIcons: true})
    expect(config.showTitles).toBe(true)
    expect(config.showIcons).toBe(true)
  })

  it('keeps the options apart', () => {
    expect(resolveConfig({showIcons: true}).showTitles).toBe(false)
    expect(resolveConfig({showTitles: true}).showIcons).toBe(false)
  })
})

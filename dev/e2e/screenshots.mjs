/**
 * Captures screenshots of the grid input in the test Studio, for reviewing visual changes.
 *
 * Needs the fake lake and the Studio running (`npm run dev`).
 *
 * Usage: node dev/e2e/screenshots.mjs <outDir> [studioUrl] [scenario...]
 * Environment: SCHEMES=light,dark (default light)
 */
import {mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {chromium} = require('playwright')

const [outDir = 'screenshots', studioUrl = 'http://localhost:3333', ...only] = process.argv.slice(2)
const LAKE = `https://localhost:${process.env.FAKE_LAKE_PORT || 3334}`
// The fake lake uses a self-signed certificate
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
const SCHEMES = (process.env.SCHEMES || 'light').split(',')

const docUrl = (type, id) => `${studioUrl}/structure/${type};${id}`

/** Each scenario opens a document, optionally interacts, and returns what to capture */
const scenarios = {
  'baggy': {url: docUrl('workCollection', 'work-all'), field: 'grid'},
  'baggy-mobile': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    async act(page, field) {
      await field.getByRole('tab', {name: 'Mobile'}).click()
      await page.waitForTimeout(500)
    },
  },
  'baggy-hover': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    async act(page, field) {
      await field.locator('[data-grid-card]').nth(3).hover()
      await page.waitForTimeout(400)
    },
  },
  'baggy-size-picker': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    viewport: true,
    async act(page, field) {
      const target = field.locator('[data-grid-card]').nth(3)
      await target.hover()
      await target.getByRole('button', {name: '2 × 1'}).click()
      await page.waitForTimeout(300)
      await page.getByRole('button', {name: '2 columns wide, 2 rows tall'}).hover()
      await page.waitForTimeout(300)
    },
  },
  'baggy-menu': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    viewport: true,
    async act(page, field) {
      const target = field.locator('[data-grid-card]').nth(1)
      await target.hover()
      await target.getByRole('button', {name: 'Actions'}).click()
      await page.waitForTimeout(400)
    },
  },
  'baggy-empty': {
    url: docUrl('workCollection', 'work-empty'),
    field: 'grid',
    ready: '[role="tabpanel"]',
  },
  'baggy-legacy': {url: docUrl('workCollection', 'work-legacy'), field: 'grid'},
  'baggy-states': {url: docUrl('workCollection', 'work-states'), field: 'grid'},
  'baggy-states-mobile': {
    url: docUrl('workCollection', 'work-states'),
    field: 'grid',
    async act(page, field) {
      await field.getByRole('tab', {name: 'Mobile'}).click()
      await page.waitForTimeout(500)
    },
  },
  'baggy-states-tooltip': {
    url: docUrl('workCollection', 'work-states'),
    field: 'grid',
    viewport: true,
    async act(page, field) {
      await field.locator('[data-grid-card="warning"] [aria-label="1 warning"]').hover()
      await page.waitForTimeout(600)
    },
  },
  'size-picker-blocked': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    viewport: true,
    async act(page, field) {
      const target = field.locator('[data-grid-card]').nth(3)
      await target.hover()
      await target.getByRole('button', {name: '2 × 1'}).click()
      await page.waitForTimeout(300)
      await page.getByRole('button', {name: /3 columns wide, 1 rows tall/}).hover()
      await page.waitForTimeout(300)
    },
  },
  'baggy-dragging': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    async act(page, field) {
      const target = field.locator('[data-grid-card]').nth(1)
      await target.hover()
      const handle = target.getByRole('button', {name: 'Drag to re-order'})
      const box = await handle.boundingBox()
      const goal = await field.locator('[data-grid-card]').nth(6).boundingBox()
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + 20, box.y + 20, {steps: 5})
      await page.mouse.move(goal.x + goal.width / 2, goal.y + goal.height / 2, {steps: 20})
      await page.waitForTimeout(500)
    },
    async after(page) {
      await page.mouse.up()
    },
  },
  'baggy-touch': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    context: {viewport: {width: 820, height: 1600}, hasTouch: true, isMobile: true},
  },
  'baggy-locked': {
    url: docUrl('workCollection', 'work-locked'),
    field: 'grid',
    async act(page, field) {
      await field.locator('[data-grid-card]').first().hover()
      await page.waitForTimeout(400)
    },
  },
  'vacation': {url: docUrl('shopCollection', 'shop-body'), field: 'grid'},
  'vacation-tablet': {
    url: docUrl('shopCollection', 'shop-body'),
    field: 'grid',
    async act(page, field) {
      await field.getByRole('tab', {name: 'Tablet'}).click()
      await page.waitForTimeout(500)
    },
  },
  'topicals': {url: docUrl('storefrontCollection', 'storefront-skin'), field: 'items'},
  'topicals-mobile': {
    url: docUrl('storefrontCollection', 'storefront-skin'),
    field: 'items',
    async act(page, field) {
      await field.getByRole('tab', {name: 'Mobile'}).click()
      await page.waitForTimeout(500)
    },
  },
  'edit-dialog': {
    url: docUrl('workCollection', 'work-all'),
    field: 'grid',
    viewport: true,
    async act(page, field) {
      await field
        .locator('[data-grid-card]')
        .nth(4)
        .getByRole('button', {name: 'Edit'})
        .first()
        .click()
      await page.waitForTimeout(1200)
    },
  },
}

async function run() {
  mkdirSync(outDir, {recursive: true})
  const browser = await chromium.launch()
  const names = only.length ? only : Object.keys(scenarios)

  for (const scheme of SCHEMES) {
    for (const name of names) {
      const scenario = scenarios[name]
      const reset = await fetch(`${LAKE}/__fake/reset`, {method: 'POST'})
      if (!reset.ok) throw new Error(`Could not reset the fake lake: ${reset.status}`)
      const context = await browser.newContext({
        ignoreHTTPSErrors: true,
        viewport: {width: 1280, height: Number(process.env.HEIGHT || 1700)},
        deviceScaleFactor: Number(process.env.DPR || 2),
        colorScheme: scheme,
        ...scenario.context,
      })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text().slice(0, 300))
      })
      await page.goto(scenario.url)
      const field = page.locator(`[data-testid="field-${scenario.field}"]`)
      await field.waitFor({timeout: 120000})
      await field
        .locator(scenario.ready ?? '[data-grid-card]')
        .first()
        .waitFor({timeout: 60000})
      // Previews resolve asynchronously. (Not 'networkidle': listener streams never go idle.)
      await page.waitForTimeout(2500)
      await page.addStyleTag({content: '*{caret-color:transparent!important}'})
      await page.mouse.move(0, 0)

      if (scenario.act) await scenario.act(page, field)
      const file = `${outDir}/${name}.${scheme}.png`
      // Clip to the field without scrolling it into view: scrolling would move it from under the
      // pointer and end a hover
      const clip = scenario.viewport ? undefined : await field.boundingBox()
      await page.screenshot({path: file, ...(clip ? {clip} : {})})
      if (scenario.after) await scenario.after(page)
      console.log(`${file}${errors.length ? `\n  errors: ${errors.join('\n  ')}` : ''}`)
      await context.close()
    }
  }
  await browser.close()
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})

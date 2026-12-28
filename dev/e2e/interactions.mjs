/**
 * Drives the grid input in the test Studio and checks what each interaction stores.
 *
 * Needs the fake lake and the Studio running (`npm run dev`).
 *
 * Usage: node dev/e2e/interactions.mjs [studioUrl] [test...]
 */
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const {chromium} = require('playwright')

const [studioUrl = 'http://localhost:3333', ...only] = process.argv.slice(2)
const LAKE = `https://localhost:${process.env.FAKE_LAKE_PORT || 3334}`
// The fake lake uses a self-signed certificate
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

const docUrl = (type, id) => `${studioUrl}/structure/${type};${id}`

/** The document as the Studio last saved it: the draft when there is one */
async function stored(id) {
  for (const candidate of [`drafts.${id}`, id]) {
    const res = await fetch(`${LAKE}/__fake/doc/${candidate}`)
    const doc = res.ok ? await res.json() : null
    if (doc) return doc
  }
  throw new Error(`No document ${id}`)
}

/** Waits until `check` passes on the stored document (edits are saved after a debounce) */
async function until(id, check, timeout = 8000) {
  const start = Date.now()
  let last
  for (;;) {
    const doc = await stored(id)
    try {
      check(doc)
      return doc
    } catch (error) {
      last = error
    }
    if (Date.now() - start > timeout) throw last
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

const keys = (doc, field) => (doc[field] ?? []).map((item) => item._key)
const card = (field, key) => field.locator(`[data-grid-card="${key}"]`)

async function openActions(page, field, key) {
  const target = card(field, key)
  await target.hover()
  await target.getByRole('button', {name: 'Actions'}).click()
  await page.waitForTimeout(200)
}

async function drag(page, from, to, {offset = {x: 0.5, y: 0.5}} = {}) {
  await from.hover()
  const handle = from.getByRole('button', {name: 'Drag to re-order'})
  const box = await handle.boundingBox()
  const goal = await to.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 20, box.y + 20, {steps: 5})
  await page.mouse.move(goal.x + goal.width * offset.x, goal.y + goal.height * offset.y, {
    steps: 25,
  })
  await page.waitForTimeout(300)
  await page.mouse.up()
}

const WORK = {url: docUrl('workCollection', 'work-all'), id: 'work-all', field: 'grid'}

const LOCKED = {url: docUrl('workCollection', 'work-locked'), id: 'work-locked', field: 'grid'}
const STATES = {url: docUrl('workCollection', 'work-states'), id: 'work-states', field: 'grid'}

/** dnd-kit's drag attributes belong on the drag handle, never on a card around its buttons */
async function assertNoDragAttributes(locator) {
  const found = await locator.evaluateAll((elements) =>
    elements.flatMap((element) =>
      ['role', 'tabindex', 'aria-disabled', 'aria-roledescription']
        .filter((name) => element.hasAttribute(name))
        .map((name) => `${element.dataset.gridCard ?? 'slot'}: ${name}`),
    ),
  )
  assert.deepEqual(found, [], 'cards and slots carry no drag attributes')
}
const EMPTY = {url: docUrl('workCollection', 'work-empty'), id: 'work-empty', field: 'grid'}

const STOREFRONT = {
  url: docUrl('storefrontCollection', 'storefront-skin'),
  id: 'storefront-skin',
  field: 'items',
}

const REFS = {
  url: docUrl('referenceCollection', 'refs-landing'),
  id: 'refs-landing',
  field: 'products',
}
const MIXED = {...REFS, field: 'mixed'}
const REFS_LOCKED = {
  url: docUrl('referenceCollection', 'refs-locked'),
  id: 'refs-locked',
  field: 'products',
}

const picker = (page) => page.getByTestId('grid-reference-picker')
const focusedTestId = (page) => page.evaluate(() => document.activeElement?.dataset.testid)
const focusedLabel = (page) =>
  page.evaluate(() => document.activeElement?.getAttribute('aria-label'))

/** Searches in the open reference picker and picks the result titled `title` */
async function pickDocument(page, query, title) {
  assert.equal(await focusedTestId(page), 'autocomplete', 'the search has focus')
  await page.keyboard.type(query)
  await page.getByRole('option', {name: new RegExp(title)}).click()
}

/** The `set` patches the Studio sent, by path */
async function setPaths() {
  const log = await (await fetch(`${LAKE}/__fake/transactions`)).json()
  return log.flatMap((entry) =>
    (entry.actions ?? entry.mutations ?? []).flatMap((action) =>
      Object.keys(action.patch?.set ?? {}),
    ),
  )
}

const tests = {
  'empty': {
    ...EMPTY,
    ready: '[role="tabpanel"]',
    async run({field}) {
      assert.deepEqual(await field.getByRole('tab').allInnerTexts(), ['Mobile', 'Desktop'])
      assert.equal(await field.getByText(/\d+ columns/).count(), 0, 'no column count')
      // The grid's empty box and the Studio's own, which the grid renders out of sight
      const boxes = await field.getByText('No items', {exact: true}).evaluateAll((labels) =>
        labels.map((label) => {
          let box = label
          while (getComputedStyle(box).borderTopWidth === '0px') box = box.parentElement
          const {borderTop, borderRadius, backgroundColor} = getComputedStyle(box)
          const {color, fontSize, textAlign} = getComputedStyle(label)
          const {height} = box.getBoundingClientRect()
          return {
            height,
            styles: {borderTop, borderRadius, backgroundColor, color, fontSize, textAlign},
          }
        }),
      )
      assert.equal(boxes.length, 2, 'the grid and the Studio both show an empty box')
      const [grid, native] = boxes
      assert.deepEqual(grid.styles, native.styles, 'the empty grid looks like an empty array')
      // The Studio's private text component rounds its height a fraction differently
      assert.ok(Math.abs(grid.height - native.height) < 1, `${grid.height} ≠ ${native.height}`)
    },
  },
  'resize': {
    ...WORK,
    async run({page, field}) {
      const target = card(field, 'ember')
      await target.hover()
      await target.getByRole('button', {name: '2 × 1'}).click()
      await page.getByRole('button', {name: '2 columns wide, 2 rows tall'}).click()
      await until('work-all', (d) =>
        assert.equal(d.grid.find((i) => i._key === 'ember').span, '2x2'),
      )
      await target.getByRole('button', {name: '2 × 2'}).waitFor()
    },
  },
  'resize-keyboard': {
    ...WORK,
    async run({page, field}) {
      const target = card(field, 'field')
      await target.hover()
      await target.getByRole('button', {name: '1 × 1'}).click()
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await until('work-all', (d) =>
        assert.equal(d.grid.find((i) => i._key === 'field').span, '2x2'),
      )
    },
  },
  'remove': {
    ...WORK,
    async run({page, field}) {
      await openActions(page, field, 'field')
      await page.getByRole('menuitem', {name: 'Remove'}).click()
      await until('work-all', (d) => assert.ok(!keys(d, 'grid').includes('field')))
      await card(field, 'field').waitFor({state: 'detached'})
    },
  },
  'duplicate': {
    ...WORK,
    async run({page, field}) {
      await openActions(page, field, 'dune')
      await page.getByRole('menuitem', {name: 'Duplicate'}).click()
      const doc = await until('work-all', (d) => assert.equal(d.grid.length, 10))
      const at = keys(doc, 'grid').indexOf('dune')
      const copy = doc.grid[at + 1]
      assert.notEqual(copy._key, 'dune')
      assert.deepEqual(copy.project, doc.grid[at].project)
      assert.equal(copy.span, doc.grid[at].span)
    },
  },
  'add-before-typed': {
    ...WORK,
    async run({page, field}) {
      await openActions(page, field, 'lumen')
      await page.getByRole('button', {name: 'Add item before'}).click()
      await page.getByRole('menuitem', {name: 'Text'}).click()
      const doc = await until('work-all', (d) => {
        assert.equal(d.grid.length, 10)
        assert.ok(d.grid.every((item) => item.span))
      })
      const at = keys(doc, 'grid').indexOf('lumen')
      assert.equal(doc.grid[at - 1]._type, 'textCard')
      assert.equal(doc.grid[at - 1].span, '1x1', 'stores the default size')
      // The new item opens for editing
      await page.getByRole('dialog').getByText('Heading').first().waitFor()
    },
  },
  'add-end': {
    ...WORK,
    async run({page, field}) {
      await field.getByRole('button', {name: 'Add item'}).click()
      await page.getByRole('menuitem', {name: 'Project'}).click()
      const doc = await until('work-all', (d) => assert.equal(d.grid.length, 10))
      assert.equal(doc.grid.at(-1)._type, 'projectCard')
    },
  },
  'drag': {
    ...WORK,
    async run({page, field}) {
      await drag(page, card(field, 'field'), card(field, 'night'))
      const doc = await until('work-all', (d) =>
        assert.ok(keys(d, 'grid').indexOf('field') > keys(d, 'grid').indexOf('lumen')),
      )
      assert.equal(doc.grid.length, 9)
    },
  },
  'drag-keyboard': {
    ...WORK,
    async run({page, field}) {
      const target = card(field, 'dune')
      await target.hover()
      await target.getByRole('button', {name: 'Drag to re-order'}).focus()
      await page.keyboard.press('Space')
      await page.waitForTimeout(200)
      await page.keyboard.press('ArrowLeft')
      await page.waitForTimeout(200)
      await page.keyboard.press('Space')
      await until('work-all', (d) =>
        assert.ok(keys(d, 'grid').indexOf('dune') < keys(d, 'grid').indexOf('field')),
      )
    },
  },
  'slots-drag': {
    ...STOREFRONT,
    async run({page, field}) {
      await field.locator('[data-grid-slot]').first().waitFor()
      // Move the 2x2 ad from position 2 to the start of the grid
      await drag(page, card(field, 'ad-routine'), field.locator('[data-grid-slot]').first(), {
        offset: {x: 0.3, y: 0.3},
      })
      const doc = await until('storefront-skin', (d) =>
        assert.equal(d.items.find((i) => i._key === 'ad-routine').position, 0),
      )
      assert.equal(doc.items.find((i) => i._key === 'ad-spf').position, 9)
      assert.deepEqual(keys(doc, 'items'), ['ad-routine', 'ad-spf'])
    },
  },
  'slots-insert': {
    ...STOREFRONT,
    async run({page, field}) {
      await openActions(page, field, 'ad-routine')
      await page.getByRole('menuitem', {name: 'Add item after'}).click()
      const doc = await until('storefront-skin', (d) => assert.equal(d.items.length, 3))
      assert.equal(doc.items[1].position, 3, 'the new card follows ad-routine')
      assert.equal(doc.items[2]._key, 'ad-spf')
      assert.equal(doc.items[2].position, 10, 'later cards shift')
      await page.keyboard.press('Escape')
    },
  },
  'slots-remove': {
    ...STOREFRONT,
    async run({page, field}) {
      await openActions(page, field, 'ad-routine')
      await page.getByRole('menuitem', {name: 'Remove'}).click()
      const doc = await until('storefront-skin', (d) => assert.equal(d.items.length, 1))
      assert.equal(doc.items[0].position, 8, 'later cards move up into the freed cell')
    },
  },
  'card-a11y': {
    ...WORK,
    async run({field}) {
      await assertNoDragAttributes(field.locator('[data-grid-card]'))
      const handle = card(field, 'ember').getByRole('button', {name: 'Drag to re-order'})
      assert.equal(await handle.getAttribute('aria-roledescription'), 'draggable')
    },
  },
  'slots-a11y': {
    ...STOREFRONT,
    async run({field}) {
      await assertNoDragAttributes(field.locator('[data-grid-slot]'))
    },
  },
  'read-only': {
    ...LOCKED,
    async run({page, field}) {
      await assertNoDragAttributes(field.locator('[data-grid-card]'))
      const target = card(field, 'ember')
      await target.hover()
      assert.equal(await target.getByRole('button', {name: 'Drag to re-order'}).count(), 0)
      assert.equal(await target.getByRole('button', {name: '2 × 1'}).isDisabled(), true)
      await target.getByRole('button', {name: 'Actions'}).click()
      await page.waitForTimeout(200)
      assert.equal(await page.getByRole('menuitem', {name: 'Edit'}).count(), 1)
      for (const name of ['Remove', 'Duplicate', 'Add item before', 'Add item after']) {
        assert.equal(await page.getByRole('menuitem', {name}).count(), 0, `no ${name}`)
      }
      await page.keyboard.press('Escape')
      assert.equal(await field.getByRole('button', {name: 'Add item'}).count(), 0)
    },
  },
  'collapse': {
    ...STOREFRONT,
    async run({page, field}) {
      const toggle = field.getByTestId('grid-items-toggle').getByRole('button')
      const total = await field.locator('[data-grid-card], [data-grid-slot]').count()
      const shown = () =>
        field.locator('[data-grid-card]:not([inert]), [data-grid-slot]:not([inert])').count()
      assert.equal(await toggle.innerText(), `Show all ${total} items`)
      assert.ok((await shown()) < total, 'a long grid shows its first rows')
      await toggle.click()
      await page.waitForTimeout(200)
      assert.equal(await shown(), total)
      assert.equal(await toggle.innerText(), 'Show fewer items')
    },
  },
  'reference-open': {
    ...WORK,
    async run({page, field}) {
      const target = card(field, 'harbor')
      await target.hover()
      await target.locator('[data-reference-status]').waitFor({state: 'attached'})
      // Hovering the title, not only its status dots, shows the document's versions
      await target.locator('[data-reference-status] + *').hover()
      await page
        .locator('[data-ui="Tooltip"]')
        .getByText(/Published|Draft/)
        .first()
        .waitFor()
      await target.getByRole('button', {name: 'Open the referenced document'}).click()
      await page.waitForURL(/;p-harbor/)
      // Framed like the Studio's own open reference
      await page.waitForFunction(
        () =>
          document
            .querySelector('[data-grid-card="harbor"] [data-reference-state]')
            ?.getAttribute('data-reference-state') !== 'none',
      )
    },
  },
  'reference-menu': {
    ...REFS,
    async run({page, field}) {
      // Like the Studio's reference items: no Edit, and "Open in new tab" links to the document
      await openActions(page, field, 'r1')
      assert.equal(await page.getByRole('menuitem', {name: 'Edit'}).count(), 0)
      await page.getByRole('menuitem', {name: 'Duplicate'}).waitFor()
      const link = page.getByRole('menuitem', {name: 'Open in new tab'})
      assert.equal(await link.getAttribute('target'), '_blank')
      assert.match((await link.getAttribute('href')) ?? '', /product-01/)
      await page.keyboard.press('Escape')
      // An empty reference keeps Edit (it opens the picker) and has nothing to open yet
      await openActions(page, field, 'empty')
      await page.getByRole('menuitem', {name: 'Edit'}).waitFor()
      assert.equal(await page.getByRole('menuitem', {name: 'Open in new tab'}).count(), 0)
    },
  },
  'reference-add': {
    ...REFS,
    async run({page, field}) {
      await field.getByRole('button', {name: 'Add item'}).click()
      // The new card's search opens straight away, like the Studio's own reference arrays
      await picker(page).waitFor()
      await page.waitForTimeout(300)
      await pickDocument(page, 'Sun', 'Sun Fluid')
      const doc = await until(REFS.id, (d) => {
        assert.equal(d.products.length, 4)
        assert.equal(d.products.at(-1)._ref, 'product-13')
      })
      const added = card(field, doc.products.at(-1)._key)
      await picker(page).waitFor({state: 'detached'})
      // Now a reference card: its status, and it opens the document beside the form
      await added.locator('[data-reference-status]').waitFor({state: 'attached'})
      await added.getByRole('button', {name: 'Open the referenced document'}).waitFor()
    },
  },
  'reference-pick': {
    ...REFS,
    async run({page, field}) {
      const empty = card(field, 'empty')
      const button = empty.getByRole('button', {name: 'Choose a document: Product'})
      await empty.getByText('Choose…').waitFor()
      // Keyboard: Enter opens the search, Escape closes it and gives focus back to the card
      await button.focus()
      await page.keyboard.press('Enter')
      await picker(page).waitFor()
      await page.waitForTimeout(300)
      assert.equal(await focusedTestId(page), 'autocomplete')
      await page.keyboard.press('Escape')
      await picker(page).waitFor({state: 'detached'})
      assert.equal(await focusedLabel(page), 'Choose a document: Product')
      // A click elsewhere closes it too, and the empty card stays
      await button.click()
      await picker(page).waitFor()
      await page.locator('[data-testid="field-title"] input').click()
      await picker(page).waitFor({state: 'detached'})
      await page.waitForTimeout(1500)
      const kept = await stored(REFS.id)
      assert.deepEqual(
        kept.products.find((item) => item._key === 'empty'),
        {_key: 'empty', _type: 'reference'},
        'closing the picker keeps the empty item',
      )
      // Edit in the menu opens it too; picking sets the reference with a targeted patch
      await openActions(page, field, 'empty')
      await page.getByRole('menuitem', {name: 'Edit'}).click()
      await picker(page).waitFor()
      await page.waitForTimeout(300)
      await pickDocument(page, 'Water', 'Water Gel')
      await until(REFS.id, (d) =>
        assert.match(d.products.find((item) => item._key === 'empty')._ref ?? '', /^product-/),
      )
      assert.ok((await setPaths()).includes('products[_key=="empty"]._ref'))
      await empty.locator('[data-reference-status]').waitFor({state: 'attached'})
    },
  },
  'reference-collapsed': {
    ...REFS,
    async run({page, field}) {
      await field.getByRole('tab', {name: 'Mobile'}).click()
      const toggle = field.getByTestId('grid-items-toggle').getByRole('button')
      assert.equal(await toggle.innerText(), 'Show all 3 items')
      assert.equal(await card(field, 'empty').getAttribute('inert'), '', 'out of sight')
      // A new reference lands out of sight: the grid opens for its search, and stays open
      await field.getByRole('button', {name: 'Add item'}).click()
      await picker(page).waitFor()
      await page.waitForTimeout(300)
      await pickDocument(page, 'Sun', 'Sun Fluid')
      const doc = await until(REFS.id, (d) => assert.equal(d.products.at(-1)?._ref, 'product-13'))
      await picker(page).waitFor({state: 'detached'})
      assert.equal(await card(field, doc.products.at(-1)._key).getAttribute('inert'), null)
      assert.equal(await toggle.innerText(), 'Show fewer items')
      assert.equal(await focusedLabel(page), 'Open the referenced document')
    },
  },
  'reference-create': {
    ...MIXED,
    async run({page, field}) {
      // The Studio's own "Create…": a new document, opened beside the form
      await card(field, 'empty')
        .getByRole('button', {name: /^Choose a document/})
        .click()
      await picker(page).getByRole('button', {name: 'Create…'}).click()
      await page.getByRole('menuitem', {name: 'Product'}).click()
      await page.waitForURL(/template%3Dproduct/)
      const doc = await until(MIXED.id, (d) =>
        assert.ok(d.mixed.find((item) => item._key === 'empty')?._ref),
      )
      assert.equal(
        doc.mixed.find((item) => item._key === 'empty')._strengthenOnPublish.type,
        'product',
      )
    },
  },
  'reference-read-only': {
    ...REFS_LOCKED,
    async run({page, field}) {
      const empty = card(field, 'empty')
      assert.equal(await empty.getByText('Choose…').count(), 0)
      await empty.locator('button').first().click()
      await page.waitForTimeout(500)
      assert.equal(await picker(page).count(), 0, 'no picker on a read-only field')
    },
  },
  'reference-mixed': {
    ...MIXED,
    async run({page, field}) {
      // Only cards with a span field have a size button
      await card(field, 'ad')
        .getByRole('button', {name: /^\d+ × \d+$/})
        .waitFor()
      for (const key of ['m1', 'empty']) {
        assert.equal(
          await card(field, key)
            .getByRole('button', {name: /^\d+ × \d+$/})
            .count(),
          0,
        )
      }
      // Objects still open in their dialog
      await card(field, 'ad').getByRole('button', {name: 'Edit'}).click()
      await page.getByRole('dialog').getByText('Button label').first().waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({state: 'detached'})
      // References open their search on the card
      await card(field, 'empty')
        .getByRole('button', {name: /^Choose a document/})
        .click()
      await picker(page).waitFor()
      await page.keyboard.press('Escape')
      await picker(page).waitFor({state: 'detached'})
      // A new reference opens its search; a new object opens its dialog
      await field.getByRole('button', {name: 'Add item'}).click()
      await page.getByRole('menuitem', {name: 'Product or project'}).click()
      await picker(page).waitFor()
      await page.keyboard.press('Escape')
      await picker(page).waitFor({state: 'detached'})
      await field.getByRole('button', {name: 'Add item'}).click()
      await page.getByRole('menuitem', {name: 'Advertisement'}).click()
      await page.getByRole('dialog').getByText('Button label').first().waitFor()
      const doc = await until(REFS.id, (d) => assert.equal(d.mixed.length, 5))
      assert.deepEqual(
        doc.mixed.slice(3).map((item) => item._type),
        ['reference', 'adCard'],
      )
    },
  },
  'card-states': {
    ...STATES,
    async run({page, field}) {
      const tone = (key) =>
        card(field, key).locator('[data-tone]').first().getAttribute('data-tone')
      assert.equal(await tone('fine'), 'default')
      assert.equal(await tone('warning'), 'caution')
      assert.equal(await tone('error'), 'critical')
      assert.equal(await tone('legacy'), 'caution', 'an unknown size')
      assert.equal(await tone('stray'), 'critical', 'an invalid item type')
      assert.equal(await tone('info'), 'default', 'info has a marker but no frame')
      await card(field, 'stray').getByText('Invalid item type: “videoCard”').waitFor()
      // An invalid item can't be opened, only removed
      await openActions(page, field, 'stray')
      assert.equal(await page.getByRole('menuitem', {name: 'Edit'}).count(), 0)
      await page.getByRole('menuitem', {name: 'Remove'}).click()
      await until(STATES.id, (doc) => assert.ok(!keys(doc, 'grid').includes('stray')))
    },
  },
}

/**
 * Opens the Studio until it stops reloading. On a cold start Vite finds more dependencies to
 * bundle while the page loads, then reloads it, which would pull the page from under the first test.
 */
async function warmUp(browser) {
  const context = await browser.newContext({ignoreHTTPSErrors: true})
  const page = await context.newPage()
  let loadedAt = Date.now()
  page.on('load', () => (loadedAt = Date.now()))
  await page.goto(WORK.url)
  const deadline = Date.now() + 120000
  const card = page.locator('[data-grid-card]').first()
  do {
    await card.waitFor({timeout: 120000})
    await page.waitForTimeout(1000)
  } while (Date.now() - loadedAt < 8000 && Date.now() < deadline)
  await context.close()
}

async function run() {
  const browser = await chromium.launch()
  await warmUp(browser)
  const names = only.length ? only : Object.keys(tests)
  let failed = 0

  for (const name of names) {
    const test = tests[name]
    const reset = await fetch(`${LAKE}/__fake/reset`, {method: 'POST'})
    if (!reset.ok) throw new Error(`Could not reset the fake lake: ${reset.status}`)
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: {width: 1280, height: 1700},
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    try {
      await page.goto(test.url)
      const field = page.locator(`[data-testid="field-${test.field}"]`)
      await field
        .locator(test.ready ?? '[data-grid-card]')
        .first()
        .waitFor({timeout: 120000})
      await page.waitForTimeout(1500)
      await test.run({page, field})
      assert.deepEqual(errors, [], 'page errors')
      console.log(`✓ ${name}`)
    } catch (error) {
      failed++
      console.log(`✗ ${name}\n  ${String(error.message).split('\n').join('\n  ')}`)
      await page
        .screenshot({path: `${process.env.FAILURES || '.'}/editorial-grid-${name}.png`})
        .catch(() => {})
    }
    await context.close()
  }
  await browser.close()
  if (failed) process.exit(1)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})

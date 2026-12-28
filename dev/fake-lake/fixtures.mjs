/**
 * Documents served by the fake Content Lake. Keys are fixed so screenshots and tests are stable.
 */

const projects = [
  ['p-harbor', 'Harbor House', 'Harbor Hospitality', 'ocean'],
  ['p-field', 'Field Notes', 'Field & Co.', 'forest'],
  ['p-dune', 'Dune Studio', 'Dune', 'sand'],
  ['p-ember', 'Ember Coffee', 'Ember Roasters', 'clay'],
  ['p-lumen', 'Lumen', 'Lumen Health', 'mint'],
  ['p-night', 'Night Market', 'City of Oakland', 'dusk'],
  ['p-orchard', 'Orchard', 'Orchard Bank', 'berry'],
  ['p-type', 'Type Foundry', 'Grain Type', 'ink'],
  [
    'p-long',
    'A very long project title that has to be cut short to fit the card',
    'Long Names Ltd.',
    'ocean',
  ],
].map(([_id, title, client, palette]) => ({_id, _type: 'project', title, client, palette}))

const products = [
  ['Aloe Gel', '$24', 'mint'],
  ['Barrier Balm', '$32', 'sand'],
  ['Calm Serum', '$48', 'ocean'],
  ['Daily Cleanser', '$22', 'ink'],
  ['Eye Cream', '$38', 'dusk'],
  ['Face Oil', '$44', 'sun'],
  ['Gentle Toner', '$26', 'berry'],
  ['Hand Salve', '$18', 'clay'],
  ['Hydra Mist', '$28', 'ocean'],
  ['Lip Balm', '$12', 'berry'],
  ['Night Mask', '$52', 'dusk'],
  ['Repair Cream', '$46', 'forest'],
  ['Sun Fluid', '$34', 'sun'],
  ['Water Gel', '$30', 'mint'],
].map(([title, price, palette], index) => ({
  _id: `product-${String(index + 1).padStart(2, '0')}`,
  _type: 'product',
  title,
  price,
  palette,
}))

const ref = (_ref) => ({_type: 'reference', _ref})
const projectCard = (key, project, span, extra) => ({
  _key: key,
  _type: 'projectCard',
  project: ref(project),
  ...(span ? {span} : {}),
  ...extra,
})

const productCard = (key, product, span) => ({
  _key: key,
  _type: 'productCard',
  product: ref(product),
  ...(span ? {span} : {}),
})

export const fixtures = [
  ...projects,
  ...products,
  {
    _id: 'work-all',
    _type: 'workCollection',
    title: 'All work',
    grid: [
      projectCard('harbor', 'p-harbor', '4x2'),
      projectCard('field', 'p-field', '1x1'),
      projectCard('dune', 'p-dune', '1x1'),
      projectCard('ember', 'p-ember', '2x1'),
      {
        _key: 'intro',
        _type: 'textCard',
        heading: 'Brand systems for places people gather',
        body: 'Identity, packaging and the sites that hold them together.',
        span: '2x1',
      },
      projectCard('lumen', 'p-lumen', '1x1'),
      projectCard('night', 'p-night', '1x1'),
      projectCard('orchard', 'p-orchard', '2x2'),
      projectCard('type', 'p-type', '1x1'),
    ],
  },
  {
    // A grid the editor can't change: its document is locked
    _id: 'work-locked',
    _type: 'workCollection',
    title: 'Locked',
    locked: true,
    grid: [
      projectCard('harbor', 'p-harbor', '2x2'),
      projectCard('field', 'p-field', '1x1'),
      projectCard('dune', 'p-dune', '1x1'),
      projectCard('ember', 'p-ember', '2x1'),
    ],
  },
  {
    // Sizes the way Baggy stores them today: one is "Large", which isn't a size of this grid
    _id: 'work-legacy',
    _type: 'workCollection',
    title: 'Legacy sizes and a hole',
    grid: [
      projectCard('field', 'p-field', '1x1'),
      projectCard('dune', 'p-dune', '1x1'),
      projectCard('lumen', 'p-lumen', '1x1'),
      projectCard('ember', 'p-ember', '2x1'),
      projectCard('night', 'p-night', 'Large'),
      projectCard('type', 'p-type'),
    ],
  },
  {
    // One card in each state an editor can run into, to check they read at a glance
    _id: 'work-states',
    _type: 'workCollection',
    title: 'Every card state',
    grid: [
      projectCard('fine', 'p-field', '1x1'),
      projectCard('warning', 'p-dune', '1x1', {
        note: 'A note that runs well past forty characters',
      }),
      projectCard('error', 'p-ember', '1x1', {note: 'TODO'}),
      projectCard('long', 'p-long', '1x1'),
      projectCard('legacy', 'p-lumen', 'Large'),
      {_key: 'stray', _type: 'videoCard', title: 'Old video card', span: '1x1'},
      {_key: 'empty', _type: 'projectCard', span: '2x1'},
      projectCard('info', 'p-night', '1x1', {note: 'Note'}),
    ],
  },
  {
    // No cards yet: reads like the Studio's own empty arrays
    _id: 'work-empty',
    _type: 'workCollection',
    title: 'Empty',
    grid: [],
  },
  {
    _id: 'shop-body',
    _type: 'shopCollection',
    title: 'Body',
    grid: [
      productCard('p1', 'product-01'),
      productCard('p2', 'product-02'),
      {
        _key: 'ad-summer',
        _type: 'adCard',
        title: 'Summer edit',
        cta: 'Shop the edit',
        palette: 'sun',
        span: '2x2',
      },
      productCard('p3', 'product-03'),
      productCard('p4', 'product-04'),
      productCard('p5', 'product-05'),
      productCard('p6', 'product-06'),
      {
        _key: 'ad-refill',
        _type: 'adCard',
        title: 'Refills',
        cta: 'Learn more',
        palette: 'mint',
        span: '2x1',
      },
      productCard('p7', 'product-07'),
      productCard('p8', 'product-08'),
    ],
  },
  {
    _id: 'storefront-skin',
    _type: 'storefrontCollection',
    title: 'Skin care',
    items: [
      {
        _key: 'ad-routine',
        _type: 'advertisement',
        title: 'Build your routine',
        tag: 'Quiz',
        palette: 'dusk',
        span: '2x2',
        position: 2,
      },
      {
        _key: 'ad-spf',
        _type: 'advertisement',
        title: 'SPF every day',
        tag: 'New',
        palette: 'sun',
        span: '2x1',
        position: 9,
      },
    ],
  },
  {
    _id: 'refs-landing',
    _type: 'referenceCollection',
    title: 'Landing picks',
    products: [
      {_key: 'r1', ...ref('product-01')},
      {_key: 'r2', ...ref('product-02')},
      {_key: 'empty', _type: 'reference'},
    ],
    mixed: [
      {_key: 'm1', ...ref('product-03')},
      {_key: 'ad', _type: 'adCard', title: 'Gift guide', cta: 'Shop gifts', palette: 'berry'},
      {_key: 'empty', _type: 'reference'},
    ],
  },
  {
    _id: 'refs-locked',
    _type: 'referenceCollection',
    title: 'Locked picks',
    locked: true,
    products: [
      {_key: 'r1', ...ref('product-01')},
      {_key: 'empty', _type: 'reference'},
    ],
  },
]

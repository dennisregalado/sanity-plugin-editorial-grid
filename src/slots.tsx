import {useSortable} from '@dnd-kit/react/sortable'
import {LockIcon} from '@sanity/icons/Lock'
import {PackageIcon} from '@sanity/icons/Package'
import {Box, Card, Flex, Skeleton, Stack, Text} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {memo, useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {
  type RenderPreviewCallback,
  type SanityClient,
  type SanityDocument,
  type SchemaType,
  useClient,
  useFormValue,
  useSchema,
} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {CardFrameContext, CardPreview} from './card-preview'
import type {GridConfig} from './config'
import {editorialGridLocaleNamespace} from './i18n'
import {useWithoutDragAttributes} from './use-drag-attributes'

/** A document shown in a slot */
export interface SlotDocument {
  _id: string
  _type: string
}

const API_VERSION = '2025-02-19'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDocument(value: unknown): value is SanityDocument {
  return isRecord(value) && typeof value._id === 'string' && typeof value._type === 'string'
}

function toSlotDocumentRef(value: unknown): {_id: string; _type?: string} | undefined {
  if (!isRecord(value) || typeof value._id !== 'string') return undefined
  return typeof value._type === 'string' ? {_id: value._id, _type: value._type} : {_id: value._id}
}

function toSlotDocument(value: unknown): SlotDocument | undefined {
  if (!isRecord(value)) return undefined
  const {_id, _type} = value
  return typeof _id === 'string' && typeof _type === 'string' ? {_id, _type} : undefined
}

/**
 * The documents the slots preview, from `slots.load` or `slots.query` (reloaded when the
 * document's parameters change). `undefined` while they first load. Without either, `null`: the
 * slots are numbered placeholders.
 */
export function useSlotDocuments(config: GridConfig): SlotDocument[] | null | undefined {
  const {query, params, load, enabled} = config.slots
  const client = useClient({apiVersion: API_VERSION})
  const value: unknown = useFormValue([])
  const document = isDocument(value) ? value : undefined
  const resolvedParams = useMemo(() => params?.(document) ?? {}, [document, params])
  const paramsKey = JSON.stringify(resolvedParams)
  // The document as of the last parameter change: `load` gets it without reloading on every edit
  const documentRef = useRef(document)
  useEffect(() => {
    documentRef.current = document
  }, [document])
  const [documents, setDocuments] = useState<SlotDocument[]>()
  const active = enabled && Boolean(load || query)

  useEffect(() => {
    if (!active) return undefined
    let cancelled = false
    const parsed: unknown = JSON.parse(paramsKey)
    const slotParams = isRecord(parsed) ? parsed : {}

    async function run() {
      try {
        const result: unknown = load
          ? await load({params: slotParams, document: documentRef.current, client})
          : await client.fetch<unknown>(query ?? '', slotParams, {perspective: 'previewDrafts'})
        const list: unknown[] = Array.isArray(result) ? result : []
        const resolved = await withTypes(client, list)
        if (!cancelled) setDocuments(resolved)
      } catch (error) {
        if (cancelled) return
        console.warn('[sanity-plugin-editorial-grid] Loading the slots failed:', error)
        setDocuments([])
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [active, client, load, paramsKey, query])

  return active ? documents : null
}

/** The entries as slot documents, in order; ids without a type are looked up in the dataset */
async function withTypes(client: SanityClient, list: unknown[]): Promise<SlotDocument[]> {
  const entries = list
    .map((entry) => (typeof entry === 'string' ? {_id: entry} : toSlotDocumentRef(entry)))
    .filter((entry): entry is {_id: string; _type?: string} => Boolean(entry))
  const missing = entries.filter((entry) => !entry._type).map((entry) => entry._id)
  const types = new Map<string, string>()
  if (missing.length) {
    const found = await client.fetch<unknown>(
      '*[_id in $ids]{_id, _type}',
      {ids: missing},
      {perspective: 'previewDrafts'},
    )
    for (const item of Array.isArray(found) ? found : []) {
      const doc = toSlotDocument(item)
      if (doc) types.set(doc._id, doc._type)
    }
  }
  return entries.map((entry) => ({
    _id: entry._id,
    _type: entry._type || types.get(entry._id) || '',
  }))
}

interface SlotTileProps {
  id: string
  index: number
  /** The slot's number among the slots (0-based) */
  slot: number
  title: string
  document?: SlotDocument
  width: number
  height: number
  renderPreview: RenderPreviewCallback
  /** Without hover (touch screens), the lock and title always show */
  canHover: boolean
  /** The title shows all the time, not only on hover */
  showTitle?: boolean
  /** The title shows the document type's icon */
  showIcon?: boolean
  /** The slots' documents are still loading */
  loading?: boolean
  /** Out of sight in a collapsed grid: not reachable by keyboard or screen readers */
  hidden?: boolean
}

/**
 * A placeholder for an item that comes from elsewhere (a product): cards can be dropped between
 * slots, but slots don't move.
 */
/**
 * An item that comes from elsewhere (a product), drawn like a card: cards can be dropped between
 * slots, but slots don't move. Hovering shows a lock where a card has its drag handle, and the
 * title.
 */
function SlotTileComponent({
  id,
  index,
  slot,
  title,
  document,
  width,
  height,
  renderPreview,
  canHover,
  showTitle = false,
  showIcon = false,
  loading = false,
  hidden = false,
}: SlotTileProps) {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const schema = useSchema()
  const stripDragAttributes = useWithoutDragAttributes()
  const {ref} = useSortable({id, index, disabled: {draggable: true, droppable: false}})
  const cardRef = useCallback(
    (element: HTMLDivElement | null) => {
      ref(element)
      stripDragAttributes(element)
    },
    [ref, stripDragAttributes],
  )
  const [hovering, setHovering] = useState(false)
  const active = hovering || !canHover
  const schemaType = document?._type ? schema.get(document._type) : undefined
  const label = t('slot.title', {title: title || t('slot.default-title'), number: slot + 1})
  const frame = useMemo(
    () => ({width, height, showTitle: showTitle || active, icon: schemaType?.icon, showIcon}),
    [active, height, schemaType?.icon, showIcon, showTitle, width],
  )
  const previewType = useMemo<SchemaType | undefined>(
    () =>
      schemaType && {...schemaType, components: {...schemaType.components, preview: CardPreview}},
    [schemaType],
  )

  return (
    <div
      ref={cardRef}
      data-grid-slot=""
      inert={hidden || undefined}
      style={{
        gridColumn: 'span 1',
        gridRow: 'span 1',
        minWidth: 0,
        minHeight: 0,
        pointerEvents: 'auto',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <Card radius={2} style={{height: '100%', overflow: 'hidden', position: 'relative'}}>
        {loading ? (
          // Like a card's preview while it loads
          <Box padding={2} style={{height: '100%'}}>
            <Skeleton animated radius={1} style={{width: '100%', height: '100%'}} />
          </Box>
        ) : document && previewType ? (
          <Box style={{height: '100%', pointerEvents: 'none'}}>
            <CardFrameContext.Provider value={frame}>
              {renderPreview({schemaType: previewType, value: document, layout: 'media'})}
            </CardFrameContext.Provider>
          </Box>
        ) : (
          <Flex align="center" justify="center" direction="column" gap={3} style={{height: '100%'}}>
            <Text size={2} muted>
              <PackageIcon />
            </Text>
            <Text size={1} muted>
              {label}
            </Text>
          </Flex>
        )}

        {/* The card's border, drawn over its media, as on the cards */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            boxShadow: 'inset 0 0 0 1px var(--card-border-color)',
            pointerEvents: 'none',
          }}
        />

        {/* Where a card has its drag handle: this one can't move */}
        <Box
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            // Hoverable only while it shows: its tooltip explains the slot
            pointerEvents: active ? 'auto' : 'none',
            opacity: active ? 1 : 0,
            transition: 'opacity 100ms',
          }}
        >
          <Tooltip
            portal
            placement="top"
            content={
              <Stack gap={2} padding={1} style={{maxWidth: 240}}>
                <Text size={1} weight="medium">
                  {label}
                </Text>
                <Text size={1} muted>
                  {t('slot.description')}
                </Text>
              </Stack>
            }
          >
            <Card radius={2} shadow={1} padding={2}>
              <Text size={1} muted>
                <LockIcon />
              </Text>
            </Card>
          </Tooltip>
        </Box>
      </Card>
    </div>
  )
}

export const SlotTile = memo(SlotTileComponent)

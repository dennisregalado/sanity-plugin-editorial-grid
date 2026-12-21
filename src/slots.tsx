import {useSortable} from '@dnd-kit/react/sortable'
import {PackageIcon} from '@sanity/icons/Package'
import {Box, Card, Flex, Stack, Text} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {memo, useContext, useEffect, useMemo, useState} from 'react'
import {
  type RenderPreviewCallback,
  type SanityDocument,
  type SchemaType,
  useClient,
  useFormValue,
  useSchema,
} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {CardFrameContext} from './card-preview'
import type {GridConfig} from './config'
import {customGridLocaleNamespace} from './i18n'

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

function toSlotDocument(value: unknown): SlotDocument | undefined {
  if (!isRecord(value)) return undefined
  const {_id, _type} = value
  return typeof _id === 'string' && typeof _type === 'string' ? {_id, _type} : undefined
}

/**
 * The documents the slots preview, from `slots.query` (refetched when the document's query
 * parameters change). Without a query, `null`: the slots are numbered placeholders.
 */
export function useSlotDocuments(config: GridConfig): SlotDocument[] | null {
  const {query, params, enabled} = config.slots
  const client = useClient({apiVersion: API_VERSION})
  const value: unknown = useFormValue([])
  const document = isDocument(value) ? value : undefined
  const resolvedParams = useMemo(() => params?.(document) ?? {}, [document, params])
  const paramsKey = JSON.stringify(resolvedParams)
  const [documents, setDocuments] = useState<SlotDocument[] | null>(null)

  useEffect(() => {
    if (!enabled || !query) return undefined
    let cancelled = false
    const parsed: unknown = JSON.parse(paramsKey)
    const queryParams = isRecord(parsed) ? parsed : {}
    async function load(slotQuery: string) {
      try {
        const result = await client.fetch<unknown>(slotQuery, queryParams, {
          perspective: 'previewDrafts',
        })
        if (cancelled) return
        const list: unknown[] = Array.isArray(result) ? result : []
        setDocuments(
          list
            .map((entry) =>
              typeof entry === 'string' ? {_id: entry, _type: ''} : toSlotDocument(entry),
            )
            .filter((entry): entry is SlotDocument => Boolean(entry)),
        )
      } catch (error) {
        if (cancelled) return
        console.warn('[sanity-plugin-custom-grid] The slots query failed:', error)
        setDocuments([])
      }
    }
    void load(query)
    return () => {
      cancelled = true
    }
  }, [client, enabled, paramsKey, query])

  return enabled && query ? documents : null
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
}

/**
 * A placeholder for an item that comes from elsewhere (a product): cards can be dropped between
 * slots, but slots don't move.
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
}: SlotTileProps) {
  const {t} = useTranslation(customGridLocaleNamespace)
  const schema = useSchema()
  const {ref} = useSortable({id, index, disabled: {draggable: true, droppable: false}})
  const schemaType = document?._type ? schema.get(document._type) : undefined
  const label = t('slot.title', {title: title || t('slot.default-title'), number: slot + 1})
  const frame = useMemo(() => ({width, height, showTitle: false}), [height, width])

  return (
    <div
      ref={ref}
      data-grid-slot=""
      style={{
        gridColumn: 'span 1',
        gridRow: 'span 1',
        minWidth: 0,
        minHeight: 0,
        pointerEvents: 'auto',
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
        <Card
          radius={2}
          tone="transparent"
          style={{
            height: '100%',
            border: '1px dashed var(--card-border-color)',
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {document && schemaType ? (
            <Box style={{height: '100%', opacity: 0.7, pointerEvents: 'none'}}>
              <CardFrameContext.Provider value={frame}>
                <SlotPreview
                  schemaType={schemaType}
                  document={document}
                  renderPreview={renderPreview}
                />
              </CardFrameContext.Provider>
            </Box>
          ) : (
            <Flex
              align="center"
              justify="center"
              direction="column"
              gap={3}
              style={{height: '100%'}}
            >
              <Text size={2} muted>
                <PackageIcon />
              </Text>
              <Text size={1} muted>
                {label}
              </Text>
            </Flex>
          )}
        </Card>
      </Tooltip>
    </div>
  )
}

function SlotPreview({
  schemaType,
  document,
  renderPreview,
}: {
  schemaType: SchemaType
  document: SlotDocument
  renderPreview: RenderPreviewCallback
}) {
  const {width, height} = useContext(CardFrameContext)
  const mediaDimensions = useMemo(() => {
    const innerWidth = Math.max(1, width - 16)
    const innerHeight = Math.max(1, height - 16)
    return {
      width: Math.round(innerWidth),
      height: Math.round(innerHeight),
      aspect: innerWidth / innerHeight,
      fit: 'crop' as const,
    }
  }, [height, width])

  return renderPreview({schemaType, value: document, layout: 'media', mediaDimensions})
}

export const SlotTile = memo(SlotTileComponent)

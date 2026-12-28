import {DragDropProvider} from '@dnd-kit/react'
import {isSortable} from '@dnd-kit/react/sortable'
import {AddIcon} from '@sanity/icons/Add'
import {ChevronDownIcon} from '@sanity/icons/ChevronDown'
import {ChevronUpIcon} from '@sanity/icons/ChevronUp'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {Badge, Box, Button, Card, Flex, Stack, Text} from '@sanity/ui'
import {Menu, MenuButton, MenuItem} from '@sanity/ui/menu'
import {useToast} from '@sanity/ui/toast'
import {Tooltip} from '@sanity/ui/tooltip'
import {toString as pathToString} from '@sanity/util/paths'
import {lazy, Suspense, useCallback, useId, useLayoutEffect, useMemo, useRef, useState} from 'react'
import {
  type ArrayOfObjectsInputProps,
  type ArrayOfObjectsItemMember,
  type FormPatch,
  type Path,
  set,
  setIfMissing,
} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {BreakpointSwitch} from './breakpoint-switch'
import {collapsedRows, useCollapseLimit} from './collapse'
import {type GridConfig, isAllowedSize, resolveConfig} from './config'
import {GridCard} from './grid-card'
import {editorialGridLocaleNamespace} from './i18n'
import {
  clampSpan,
  DEFAULT_SPAN,
  formatSpan,
  type GridBreakpoint,
  type GridSpan,
  isSpanString,
  parseSpan,
  placeItems,
} from './layout'
import {duplicateItem, type GridItem, isGridItem, uniqueKey} from './patches'
import {type PickerRenderers, PickerRenderersContext} from './reference-picker'
import {findEmptyReference, type ReferencePane, ReferencePaneContext} from './references'
import {
  type AddableType,
  getAddableTypes,
  getMemberType,
  hasField,
  isReferenceType,
} from './schema-types'
import {
  buildSequence,
  getSequenceInsertPatches,
  getSequenceMovePatches,
  getSequenceRemovePatches,
  sequenceOptions,
} from './sequence'
import {SlotTile, useSlotDocuments} from './slots'
import {GridConfigContext} from './span-input'
import {useCanHover} from './use-can-hover'

const EMPTY: GridItem[] = []

/** From Sanity's private internals, which Sanity asks to load lazily */
const ReferencePaneReporter = lazy(() => import('./reference-pane'))
/**
 * While a card is dragged, dnd-kit leaves a hidden copy of it where it would drop: show that as an
 * outlined drop target, the size of the card
 */
const DRAG_STYLES = `
[data-editorial-grid-canvas] [data-dnd-placeholder] {
  visibility: visible !important;
  border-radius: 3px;
  background: color-mix(in srgb, var(--card-focus-ring-color) 12%, transparent);
  box-shadow: inset 0 0 0 1px var(--card-focus-ring-color);
}
[data-editorial-grid-canvas] [data-dnd-placeholder] > * {
  visibility: hidden;
}
`
/** Gap between cards in the Studio (px) */
const GAP = 8
/** Narrowest a column gets when the Studio picks the breakpoint to show (px) */
const MIN_COLUMN_WIDTH = 96

/** The widest breakpoint whose columns fit `width` at a readable size */
function fittingBreakpoint(breakpoints: GridBreakpoint[], width: number): number {
  let index = 0
  breakpoints.forEach((breakpoint, candidate) => {
    if (width / breakpoint.columns >= MIN_COLUMN_WIDTH) index = candidate
  })
  return index
}

/** A ref for an element, and its width, kept current as it resizes */
function useElementWidth(): [(element: HTMLElement | null) => () => void, number] {
  const [width, setWidth] = useState(0)
  // The observer reports the element's size as soon as it starts observing, before paint
  const ref = useCallback((element: HTMLElement | null) => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width)
    })
    if (element) observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

/** The breakpoint an editor picked for this field, remembered in the browser */
function useChosenBreakpoint(storageKey: string): [number | null, (minWidth: number) => void] {
  const [chosen, setChosen] = useState<number | null>(() => {
    try {
      const stored = window.localStorage.getItem(storageKey)
      return stored === null ? null : Number(stored)
    } catch {
      return null
    }
  })
  const choose = useCallback(
    (minWidth: number) => {
      setChosen(minWidth)
      try {
        window.localStorage.setItem(storageKey, String(minWidth))
      } catch {
        // Private mode or storage full: the choice lasts until the page reloads
      }
    },
    [storageKey],
  )
  return [chosen, choose]
}

function useLatest<T>(value: T): {readonly current: T} {
  const ref = useRef(value)
  useLayoutEffect(() => {
    ref.current = value
  })
  return ref
}

interface CardSize {
  span: GridSpan
  /** The stored value, when it isn't one of the grid's sizes */
  unknown?: string
}

function getCardSize(item: GridItem, config: GridConfig): CardSize {
  const raw = item[config.spanField]
  if (raw === undefined || raw === null || raw === '') return {span: config.defaultSpan}
  if (!isSpanString(raw)) {
    return {span: config.defaultSpan, unknown: typeof raw === 'string' ? raw : JSON.stringify(raw)}
  }
  const span = parseSpan(raw)
  return isAllowedSize(config, span) ? {span} : {span, unknown: raw}
}

/**
 * The grid input. The plugin uses it for arrays with `options.editorialGrid`; it can also be set
 * directly as a field's `components.input`.
 *
 * @public
 */
export function EditorialGridInput(props: ArrayOfObjectsInputProps): React.JSX.Element {
  const {
    members,
    onChange,
    onItemOpen,
    path,
    readOnly = false,
    renderAnnotation,
    renderBlock,
    renderField,
    renderInlineBlock,
    renderInput,
    renderItem,
    renderPreview,
    resolveInitialValue,
    schemaType,
    validation,
    value,
  } = props
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const toast = useToast()
  const id = useId()
  const canHover = useCanHover()
  const config = useMemo(
    () => resolveConfig(schemaType.options?.editorialGrid),
    [schemaType.options?.editorialGrid],
  )
  const sortable = schemaType.options?.sortable !== false
  const disabledActions = schemaType.options?.disableActions
  const canAdd = !readOnly && !(disabledActions?.includes('add') ?? false)
  const canRemove = !readOnly && !(disabledActions?.includes('remove') ?? false)
  const addableTypes = getAddableTypes(schemaType)

  const items = useMemo(() => (Array.isArray(value) ? value.filter(isGridItem) : EMPTY), [value])
  const memberByKey = useMemo(
    () =>
      new Map(
        members
          .filter((member): member is ArrayOfObjectsItemMember => member.kind === 'item')
          .map((member) => [member.key, member]),
      ),
    [members],
  )
  // Items the form couldn't build a member for: their type isn't one of the array's
  const errorByKey = useMemo(
    () =>
      new Map(
        members
          .filter((member) => member.kind === 'error')
          .map((member) => [member.key, member.error]),
      ),
    [members],
  )

  // Which breakpoint to show: the editor's choice, or the widest that fits the pane
  const [measureRef, width] = useElementWidth()
  const [chosen, choose] = useChosenBreakpoint(
    `sanity-plugin-editorial-grid:${schemaType.name}:${pathToString(path)}`,
  )
  const chosenIndex = config.breakpoints.findIndex((breakpoint) => breakpoint.minWidth === chosen)
  const breakpointIndex =
    chosenIndex >= 0 ? chosenIndex : fittingBreakpoint(config.breakpoints, width)
  const breakpoint = config.breakpoints[breakpointIndex]
  const columns = breakpoint.columns

  const [referencePane, setReferencePane] = useState<ReferencePane>({})
  const slotDocuments = useSlotDocuments(config)
  const slotCount = config.slots.enabled ? (slotDocuments?.length ?? config.slots.count) : 0
  const options = useMemo(() => sequenceOptions(config, slotCount), [config, slotCount])
  const sequence = useMemo(() => buildSequence(items, options), [items, options])

  const sizes = useMemo(
    () =>
      sequence.map((entry): CardSize =>
        entry.kind === 'card' ? getCardSize(entry.item, config) : {span: DEFAULT_SPAN},
      ),
    [config, sequence],
  )
  const layout = useMemo(
    () =>
      placeItems(
        sizes.map((size) => size.span),
        columns,
        {dense: config.dense},
      ),
    [columns, config.dense, sizes],
  )

  const columnWidth = width > 0 ? (width - GAP * (columns - 1)) / columns : 0
  const rowHeight = columnWidth / (breakpoint.aspectRatio ?? 1)
  const [dragging, setDragging] = useState(false)
  // The empty reference card whose reference search is open
  const [pickingKey, setPickingKey] = useState<string | null>(null)
  const closePicker = useCallback(
    (key: string) => setPickingKey((current) => (current === key ? null : current)),
    [],
  )
  const pickerRenderers = useMemo<PickerRenderers>(
    () => ({
      renderAnnotation,
      renderBlock,
      renderField,
      renderInlineBlock,
      renderInput,
      renderItem,
      renderPreview,
    }),
    [
      renderAnnotation,
      renderBlock,
      renderField,
      renderInlineBlock,
      renderInput,
      renderItem,
      renderPreview,
    ],
  )

  // Long grids collapse like the Studio's own arrays, at a row boundary so no card is cut through.
  // They open while a card is dragged (so it can go anywhere) or a hidden card's dialog is open
  const collapseLimit = useCollapseLimit(schemaType.options?.collapseItemsAfter)
  const collapseAt = collapsedRows(layout.items, layout.rows, collapseLimit)
  const [expanded, setExpanded] = useState(false)
  const inHiddenRows = (index: number) =>
    collapseAt !== undefined && layout.items[index].row >= collapseAt
  const hiddenOpen = sequence.some(
    (entry, index) =>
      entry.kind === 'card' && inHiddenRows(index) && memberByKey.get(entry.id)?.open === true,
  )
  // A reference picked on a hidden card stays in view afterwards, like the Studio keeps its focused
  // item: the grid opens for good
  const pickingHidden = sequence.some(
    (entry, index) => entry.id === pickingKey && inHiddenRows(index),
  )
  if (pickingHidden && !expanded) setExpanded(true)
  const collapsed = collapseAt !== undefined && !expanded && !dragging && !hiddenOpen
  const isHidden = (index: number) => collapsed && !pickingHidden && inHiddenRows(index)

  const patch = useCallback((patches: FormPatch[]) => onChange(patches), [onChange])

  // The Studio's own list, out of sight, hosts the items' dialogs. Reference items have none: they
  // are edited on their card, and a second copy of an empty one's search would clear it when the
  // editor picks from the first
  const hiddenMembers = useMemo(
    () =>
      members.filter(
        (member) => member.kind !== 'item' || !isReferenceType(member.item.schemaType),
      ),
    [members],
  )

  // Handlers read the latest state from here, so they stay the same between renders and editing
  // one card doesn't re-render every other
  const latest = useLatest({
    items,
    sequence,
    options,
    memberByKey,
    config,
    schemaType,
    readOnly,
    t,
    toast,
  })

  const openItem = useCallback(
    (key: string) => {
      const current = latest.current
      const member = current.memberByKey.get(key)
      if (!member) return
      // A reference item is edited in place: an empty one opens the Studio's reference search
      if (isReferenceType(member.item.schemaType)) {
        const empty = findEmptyReference(member.item.schemaType, member.item.value)
        if (empty && !current.readOnly && !member.item.readOnly) setPickingKey(key)
        return
      }
      onItemOpen([...path, {_key: key}] as Path)
    },
    [latest, onItemOpen, path],
  )

  const applyInitialValue = useCallback(
    async (key: string, typeName: string) => {
      const current = latest.current
      const itemType = getMemberType(current.schemaType, typeName)
      if (!itemType) return
      try {
        const initialValue: unknown = await resolveInitialValue(itemType, {})
        const fields = Object.entries(
          typeof initialValue === 'object' && initialValue ? initialValue : {},
        ).filter(([name, value]) => name !== '_key' && name !== '_type' && value !== undefined)
        // Store the size the card is drawn at, so the frontend needs no default of its own. The
        // type's own initial value, applied first, wins.
        const {spanField, defaultSpan} = current.config
        if (hasField(itemType, spanField)) fields.push([spanField, formatSpan(defaultSpan)])
        if (fields.length) {
          onChange(fields.map(([name, value]) => setIfMissing(value, [{_key: key}, name])))
        }
      } catch (error) {
        current.toast.push({
          status: 'error',
          title: current.t('initial-value-error.title'),
          description: error instanceof Error ? error.message : String(error),
        })
      }
    },
    [latest, onChange, resolveInitialValue],
  )

  const addItem = useCallback(
    (typeName: string | undefined, index?: number) => {
      const current = latest.current
      const itemType = getMemberType(current.schemaType, typeName)
      if (!itemType) return
      const key = uniqueKey(current.items.map((item) => item._key))
      patch(
        getSequenceInsertPatches(
          current.items,
          current.sequence,
          {_key: key, _type: itemType.name},
          index,
          current.options,
        ),
      )
      // Like the Studio's arrays: a new item opens for editing. A reference opens its search on
      // the card straight away (it closes by itself if an initial value picks the document)
      if (isReferenceType(itemType)) setPickingKey(key)
      const open = async () => {
        await applyInitialValue(key, itemType.name)
        if (!isReferenceType(itemType)) onItemOpen([...path, {_key: key}])
      }
      void open()
    },
    [applyInitialValue, latest, onItemOpen, patch, path],
  )

  const handleInsert = useCallback(
    (key: string, where: 'before' | 'after', typeName?: string) => {
      const index = latest.current.sequence.findIndex((entry) => entry.id === key)
      if (index < 0) return
      addItem(typeName, where === 'before' ? index : index + 1)
    },
    [addItem, latest],
  )

  const handleDuplicate = useCallback(
    (key: string) => {
      const current = latest.current
      const index = current.sequence.findIndex((entry) => entry.id === key)
      const item = current.items.find((candidate) => candidate._key === key)
      if (!item || index < 0) return
      const copy = duplicateItem(
        item,
        current.items.map((other) => other._key),
      )
      patch(
        getSequenceInsertPatches(current.items, current.sequence, copy, index + 1, current.options),
      )
    },
    [latest, patch],
  )

  const handleRemove = useCallback(
    (key: string) => {
      const current = latest.current
      patch(getSequenceRemovePatches(current.items, current.sequence, key, current.options))
      closePicker(key)
    },
    [closePicker, latest, patch],
  )

  const handleResize = useCallback(
    (key: string, span: GridSpan) => {
      patch([set(formatSpan(span), [{_key: key}, latest.current.config.spanField])])
    },
    [latest, patch],
  )

  const handleMove = useCallback(
    (key: string, toIndex: number) => {
      const current = latest.current
      patch(getSequenceMovePatches(current.items, current.sequence, key, toIndex, current.options))
    },
    [latest, patch],
  )

  const empty = sequence.length === 0
  const ready = width > 0
  const hasTabs = config.breakpoints.length > 1
  const hasHoles = layout.holes.length > 0

  return (
    <GridConfigContext.Provider value={config}>
      <ReferencePaneContext.Provider value={referencePane}>
        <PickerRenderersContext.Provider value={pickerRenderers}>
          <Suspense fallback={null}>
            <ReferencePaneReporter onChange={setReferencePane} />
          </Suspense>
          <Stack gap={3}>
            {(hasTabs || hasHoles) && (
              <Flex align="center" justify="space-between" gap={2} wrap="wrap">
                {hasTabs && (
                  <BreakpointSwitch
                    id={id}
                    breakpoints={config.breakpoints}
                    selected={breakpointIndex}
                    onSelect={(index) => choose(config.breakpoints[index].minWidth)}
                  />
                )}
                {hasHoles && (
                  <Tooltip
                    portal
                    placement="top"
                    content={
                      <Box padding={1} style={{maxWidth: 260}}>
                        <Text size={1} muted>
                          {t('hole.description')}
                        </Text>
                      </Box>
                    }
                  >
                    <Badge
                      tone="caution"
                      fontSize={1}
                      padding={2}
                      // Keeps its space while dragging, so the grid doesn't move under the pointer
                      style={dragging ? {visibility: 'hidden'} : undefined}
                    >
                      <Flex align="center" gap={2}>
                        <WarningOutlineIcon />
                        {t('hole', {count: layout.holes.length})}
                      </Flex>
                    </Badge>
                  </Tooltip>
                )}
              </Flex>
            )}

            {/* Items, the "Show all" toggle and "Add item", spaced like the Studio's own arrays */}
            <Stack gap={2}>
              <div
                ref={measureRef}
                id={`${id}-panel`}
                role={hasTabs ? 'tabpanel' : undefined}
                aria-labelledby={hasTabs ? `${id}-tab-${breakpointIndex}` : undefined}
              >
                {empty ? (
                  <NoItems
                    // oxlint-disable-next-line typescript/no-deprecated -- the Studio's arrays still show it
                    placeholder={schemaType.placeholder}
                    invalid={validation.some((marker) => marker.level === 'error')}
                  />
                ) : ready ? (
                  <DragDropProvider
                    onDragStart={() => setDragging(true)}
                    onDragEnd={(event) => {
                      setDragging(false)
                      if (event.canceled) return
                      const {source} = event.operation
                      if (!source || !isSortable(source)) return
                      if (source.initialIndex !== source.index)
                        handleMove(String(source.id), source.index)
                    }}
                  >
                    <div
                      data-editorial-grid-canvas=""
                      style={{
                        position: 'relative',
                        ...(collapsed && collapseAt !== undefined
                          ? {
                              height: collapseAt * rowHeight + (collapseAt - 1) * GAP,
                              overflow: 'clip',
                              // Room for the cards' focus rings at the edges
                              overflowClipMargin: 4,
                            }
                          : {}),
                      }}
                    >
                      <style>{DRAG_STYLES}</style>
                      {/* The grid's empty cells, behind the cards */}
                      {!dragging && (
                        <div
                          aria-hidden
                          style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'grid',
                            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                            gridAutoRows: `${rowHeight}px`,
                            gap: GAP,
                          }}
                        >
                          {layout.trailing.map((cell) => (
                            <EmptyCell key={`t${cell.row}-${cell.column}`} cell={cell} />
                          ))}
                          {layout.holes.map((cell) => (
                            <EmptyCell key={`h${cell.row}-${cell.column}`} cell={cell} hole />
                          ))}
                        </div>
                      )}

                      <div
                        style={{
                          position: 'relative',
                          display: 'grid',
                          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                          gridAutoRows: `${rowHeight}px`,
                          gridAutoFlow: config.dense ? 'row dense' : 'row',
                          gap: GAP,
                          pointerEvents: 'none',
                        }}
                      >
                        {sequence.map((entry, index) => {
                          const size = sizes[index]
                          const shown = clampSpan(size.span, columns)
                          const cardWidth = shown.columns * columnWidth + (shown.columns - 1) * GAP
                          const cardHeight = shown.rows * rowHeight + (shown.rows - 1) * GAP
                          if (entry.kind === 'slot') {
                            return (
                              <SlotTile
                                key={entry.id}
                                hidden={isHidden(index)}
                                id={entry.id}
                                index={index}
                                slot={entry.index}
                                title={config.slots.title}
                                document={slotDocuments?.[entry.index]}
                                loading={slotDocuments === undefined}
                                width={cardWidth}
                                height={cardHeight}
                                renderPreview={renderPreview}
                                canHover={canHover}
                                showTitle={config.showTitles}
                                showIcon={config.showIcons}
                              />
                            )
                          }
                          const member = memberByKey.get(entry.id)
                          return (
                            <GridCard
                              key={entry.id}
                              hidden={isHidden(index)}
                              id={entry.id}
                              index={index}
                              member={member}
                              itemError={member ? undefined : errorByKey.get(entry.id)}
                              config={config}
                              span={size.span}
                              shown={shown}
                              unknownSize={size.unknown}
                              width={cardWidth}
                              height={cardHeight}
                              canHover={canHover}
                              readOnly={readOnly}
                              sortable={sortable}
                              canResize={hasField(member?.item.schemaType, config.spanField)}
                              addableTypes={addableTypes}
                              canAdd={canAdd}
                              canRemove={canRemove}
                              renderPreview={renderPreview}
                              onOpen={openItem}
                              picking={pickingKey === entry.id}
                              onPickerClose={closePicker}
                              onResize={handleResize}
                              onRemove={handleRemove}
                              onDuplicate={handleDuplicate}
                              onInsert={handleInsert}
                            />
                          )
                        })}
                      </div>
                    </div>
                  </DragDropProvider>
                ) : (
                  <div style={{height: 200}} />
                )}
              </div>

              {collapseAt !== undefined && !dragging && (
                <ItemsToggle
                  expanded={!collapsed}
                  count={sequence.length}
                  onToggle={() => setExpanded((current) => !current)}
                />
              )}

              {canAdd && <AddButton types={addableTypes} onAdd={(typeName) => addItem(typeName)} />}
            </Stack>
          </Stack>

          {/* The Studio's own array input, out of sight: it hosts the items' edit dialogs (which
            open in portals). Inert, so it never takes focus from the grid: an empty reference's
            search is in there too */}
          <Box
            aria-hidden
            inert
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clipPath: 'inset(50%)',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {props.renderDefault({...props, members: hiddenMembers})}
          </Box>
        </PickerRenderersContext.Provider>
      </ReferencePaneContext.Provider>
    </GridConfigContext.Provider>
  )
}

/** The Studio's own empty array: the field's placeholder or "No items", red when it has an error */
function NoItems({placeholder, invalid}: {placeholder?: string; invalid: boolean}) {
  const {t} = useTranslation()
  return (
    <Card padding={3} border radius={2} tone={invalid ? 'critical' : undefined}>
      <Text align="center" size={1} muted>
        {placeholder || t('inputs.array.no-items-label')}
      </Text>
    </Card>
  )
}

function EmptyCell({cell, hole = false}: {cell: {column: number; row: number}; hole?: boolean}) {
  return (
    <Card
      radius={2}
      tone={hole ? 'caution' : 'transparent'}
      style={{
        gridColumn: cell.column + 1,
        gridRow: cell.row + 1,
        border: '1px dashed var(--card-border-color)',
        opacity: hole ? 1 : 0.6,
      }}
    />
  )
}

/** The Studio's own "Show all N items" toggle under a collapsed array, with its own words */
function ItemsToggle({
  expanded,
  count,
  onToggle,
}: {
  expanded: boolean
  count: number
  onToggle: () => void
}) {
  const {t} = useTranslation()
  const rule = <Box flex={1} style={{height: 1, background: 'var(--card-border-color)'}} />
  return (
    <Flex align="center" gap={2} data-testid="grid-items-toggle">
      {rule}
      <Button
        mode="bleed"
        // The size of the Studio's own toggle
        fontSize={1}
        padding={2}
        aria-expanded={expanded}
        iconRight={expanded ? ChevronUpIcon : ChevronDownIcon}
        text={
          expanded
            ? t('inputs.array.action.show-fewer-items')
            : t('inputs.array.action.show-all-items', {count})
        }
        onClick={onToggle}
      />
      {rule}
    </Flex>
  )
}

function AddButton({types, onAdd}: {types: AddableType[]; onAdd: (typeName?: string) => void}) {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const menuId = useId()
  const button = (
    <Button
      mode="ghost"
      icon={AddIcon}
      text={t('add-item')}
      width="fill"
      // The size of the Studio's own array "Add item" button
      padding={3}
      onClick={types.length > 1 ? undefined : () => onAdd(types[0]?.name)}
    />
  )
  if (types.length <= 1) return button
  return (
    <MenuButton
      id={menuId}
      button={button}
      menu={
        <Menu>
          {types.map((type) => (
            <MenuItem
              key={type.name}
              icon={type.icon}
              text={type.title}
              onClick={() => onAdd(type.name)}
            />
          ))}
        </Menu>
      }
      popover={{
        portal: true,
        placement: 'bottom',
        fallbackPlacements: ['top'],
        matchReferenceWidth: true,
      }}
    />
  )
}

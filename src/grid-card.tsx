import {useSortable} from '@dnd-kit/react/sortable'
import {AddIcon} from '@sanity/icons/Add'
import {AddDocumentIcon} from '@sanity/icons/AddDocument'
import {DragHandleIcon} from '@sanity/icons/DragHandle'
import {EditIcon} from '@sanity/icons/Edit'
import {EllipsisHorizontalIcon} from '@sanity/icons/EllipsisHorizontal'
import {ErrorOutlineIcon} from '@sanity/icons/ErrorOutline'
import {InsertAboveIcon} from '@sanity/icons/InsertAbove'
import {InsertBelowIcon} from '@sanity/icons/InsertBelow'
import {LaunchIcon} from '@sanity/icons/Launch'
import {SearchIcon} from '@sanity/icons/Search'
import {ThLargeIcon} from '@sanity/icons/ThLarge'
import {TrashIcon} from '@sanity/icons/Trash'
import {Box, Button, Card, Flex, Stack, Text, useClickOutsideEvent} from '@sanity/ui'
import {Menu, MenuButton, MenuDivider, MenuGroup, MenuItem} from '@sanity/ui/menu'
import {Popover} from '@sanity/ui/popover'
import {Tooltip} from '@sanity/ui/tooltip'
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from 'react'
import {
  type ArrayOfObjectsItemMember,
  type FormNodePresence,
  type InvalidItemTypeError,
  type RenderPreviewCallback,
  type SchemaType,
  UserAvatar,
} from 'sanity'
import {useTranslation} from 'sanity/i18n'
import {useIntentLink} from 'sanity/router'

import {type CardFrame, CardFrameContext, CardPreview} from './card-preview'
import {type GridConfig, isAllowedSize} from './config'
import {editorialGridLocaleNamespace} from './i18n'
import type {GridSpan} from './layout'
import {ReferencePicker, PickerRenderersContext} from './reference-picker'
import {
  type EmptyReference,
  findCardReference,
  findEmptyReference,
  ReferencePaneContext,
  useReferencedType,
  useReferenceState,
} from './references'
import type {AddableType} from './schema-types'
import {SpanPicker} from './span-picker'
import {useWithoutDragAttributes} from './use-drag-attributes'
import {collectValidation} from './validation'
import {ValidationStatus, validationLevel} from './validation-status'

export interface GridCardProps {
  /** Out of sight in a collapsed grid: not reachable by keyboard or screen readers */
  hidden?: boolean
  id: string
  index: number
  member: ArrayOfObjectsItemMember | undefined
  /** Why the item has no member: its type isn't one of the array's */
  itemError?: InvalidItemTypeError
  config: GridConfig
  /** The stored size (or the default) */
  span: GridSpan
  /** The size it lays out at in this breakpoint (clamped to the columns) */
  shown: GridSpan
  /** The stored value isn't a size of this grid (e.g. an old `"Large"`) */
  unknownSize?: string
  /** Width and height of the card on screen */
  width: number
  height: number
  canHover: boolean
  readOnly: boolean
  sortable: boolean
  canResize: boolean
  addableTypes: AddableType[]
  canAdd: boolean
  canRemove: boolean
  renderPreview: RenderPreviewCallback
  onOpen: (id: string) => void
  /** The Studio's reference search is open on this (empty reference) card */
  picking: boolean
  onPickerClose: (id: string) => void
  onResize: (id: string, span: GridSpan) => void
  onRemove: (id: string) => void
  onDuplicate: (id: string) => void
  onInsert: (id: string, where: 'before' | 'after', typeName?: string) => void
}

// The Studio's lifted array item (sanity/src/core/form/inputs/arrays/layouts/RowLayout.tsx)
/** Below this width a card's size button shows its icon only */
const COMPACT_WIDTH = 168

/** From Sanity's private internals, which Sanity asks to load lazily */
const ReferenceStatus = lazy(() => import('./reference-status'))

/** Room the title leaves for the validation marker beside it (the marker's width and a gap) */
const MARKER_ROOM = 37

/**
 * How far a card with an error or warning draws its content in from its edge: its tone shows
 * around it as a frame, so what's wrong reads at a glance even over full-bleed media
 */
const TONE_INSET = 4
/** The open reference's frame, in the Studio's selected color: a thinner line than a problem's */
const SELECTED_INSET = 2

/** Most collaborators' avatars a card shows */
const MAX_AVATARS = 3

const LIFTED_SHADOW = [
  '0 0 0 0',
  '0 8px 17px 2px var(--card-shadow-umbra-color)',
  '0 3px 14px 2px var(--card-shadow-penumbra-color)',
  '0 5px 5px -3px var(--card-shadow-ambient-color)',
].join(', ')

function GridCardComponent(props: GridCardProps) {
  const {
    hidden = false,
    id,
    index,
    member,
    itemError,
    config,
    span,
    shown,
    unknownSize,
    width,
    height,
    canHover,
    readOnly,
    sortable,
    canResize,
    addableTypes,
    canAdd,
    canRemove,
    renderPreview,
    onOpen,
    picking,
    onPickerClose,
    onResize,
    onRemove,
    onDuplicate,
    onInsert,
  } = props
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const [hovering, setHovering] = useState(false)
  const [focused, setFocused] = useState(false)
  const [sizeOpen, setSizeOpen] = useState(false)
  const [sizeButton, setSizeButton] = useState<HTMLButtonElement | null>(null)
  const [sizePopover, setSizePopover] = useState<HTMLDivElement | null>(null)
  useClickOutsideEvent(sizeOpen ? () => setSizeOpen(false) : undefined, () => [
    sizeButton,
    sizePopover,
  ])
  const menuId = useId()
  const itemReadOnly = readOnly || member?.item.readOnly === true

  const [cardElement, setCardElement] = useState<HTMLDivElement | null>(null)
  const [openButton, setOpenButton] = useState<HTMLElement | null>(null)
  const stripDragAttributes = useWithoutDragAttributes()
  const {ref, handleRef, isDragging} = useSortable({
    id,
    index,
    // A read-only card can't be moved, but other cards can still be dropped around it (when the
    // array itself can change)
    disabled: readOnly || !sortable ? true : {draggable: itemReadOnly, droppable: false},
    data: {kind: 'card'},
  })
  const cardRef = useCallback(
    (element: HTMLDivElement | null) => {
      ref(element)
      stripDragAttributes(element)
      setCardElement(element)
    },
    [ref, stripDragAttributes],
  )

  const schemaType = member?.item.schemaType
  const previewType = useMemo<SchemaType | undefined>(
    () =>
      schemaType && {
        ...schemaType,
        components: {...schemaType.components, preview: CardPreview},
      },
    [schemaType],
  )

  // A card that stands for a document (a reference, or an object with a reference field) shows its
  // status, and opens the document beside the form, like the Studio's own reference items
  const reference = useMemo(
    () => (member ? findCardReference(member.item.schemaType, member.item.value) : undefined),
    [member],
  )
  const referencePath = useMemo(
    () => (member && reference ? [...member.item.path, ...reference.path] : undefined),
    [member, reference],
  )
  const referencedType = useReferencedType(reference)
  const {onEditReference} = useContext(ReferencePaneContext)
  const referenceState = useReferenceState(referencePath)
  const openReference =
    reference && referencePath && referencedType && onEditReference
      ? () =>
          onEditReference({
            id: reference.id,
            type: referencedType,
            parentRefPath: referencePath,
            template: {id: referencedType},
          })
      : undefined
  const highlighted = referenceState !== 'none'

  // A reference item with no document yet: picked with the Studio's own reference search, on the
  // card (the Studio edits a reference item in its row, which the grid doesn't show)
  const emptyReference = useMemo(
    () => (member ? findEmptyReference(member.item.schemaType, member.item.value) : undefined),
    [member],
  )
  const renderers = useContext(PickerRenderersContext)
  const pickerOpen = picking && member !== undefined && emptyReference !== undefined && !!renderers
  const closePicker = useCallback(
    (returnFocus: boolean) => {
      onPickerClose(id)
      if (returnFocus) openButton?.focus()
    },
    [id, onPickerClose, openButton],
  )
  // Once a document is picked (or created) the card is a reference card: back to it
  const picked = picking && member !== undefined && !emptyReference
  useEffect(() => {
    if (picked) closePicker(true)
  }, [closePicker, picked])
  // A reference item has no fields of its own to edit: like the Studio's, its menu opens the
  // document in a new tab instead (clicking the card opens it beside the form)
  const referenceItem = reference?.path.length === 0 ? reference : undefined
  const status = useMemo(
    () =>
      reference
        ? (title: React.ReactNode) => (
            <Suspense fallback={title}>
              <ReferenceStatus id={reference.id}>{title}</ReferenceStatus>
            </Suspense>
          )
        : undefined,
    [reference],
  )

  const validation = useMemo(() => (member ? collectValidation(member.item) : []), [member])
  const level = validationLevel(validation)
  // Like the Studio's array items: the most serious problem decides the card's tone
  const tone =
    itemError || level === 'error'
      ? 'critical'
      : level === 'warning' || unknownSize
        ? 'caution'
        : 'default'
  // The open reference is framed in the Studio's selected color, like its own reference items
  const inset = highlighted ? SELECTED_INSET : tone === 'default' ? 0 : TONE_INSET
  const presence = member?.item.presence ?? []

  const active = hovering || focused || sizeOpen || !canHover
  const compact = width < COMPACT_WIDTH
  const hasMarker = level !== undefined
  const frame = useMemo<CardFrame>(
    () => ({
      width: width - inset * 2,
      height: height - inset * 2,
      showTitle: (config.showTitles || active) && !isDragging,
      icon: schemaType?.icon,
      showIcon: config.showIcons,
      titleEndInset: hasMarker ? MARKER_ROOM : 0,
      status,
    }),
    [
      status,
      active,
      config.showIcons,
      config.showTitles,
      hasMarker,
      height,
      inset,
      isDragging,
      schemaType?.icon,
      width,
    ],
  )

  const handleResize = useCallback(
    (next: GridSpan) => {
      onResize(id, next)
      setSizeOpen(false)
      sizeButton?.focus()
    },
    [id, onResize, sizeButton],
  )

  const clamped = shown.columns !== span.columns
  const sizeLabel = t('size.label', {columns: span.columns, rows: span.rows})
  const sizeTooltip = itemReadOnly
    ? `${t('size')}: ${sizeLabel} (${t('size.read-only')})`
    : unknownSize
      ? t('size.unknown', {value: unknownSize})
      : clamped
        ? t('size.clamped', {columns: shown.columns})
        : compact
          ? `${t('size')}: ${sizeLabel}`
          : t('size')

  return (
    <div
      ref={cardRef}
      data-grid-card={id}
      inert={hidden || undefined}
      style={{
        gridColumn: `span ${shown.columns}`,
        gridRow: `span ${shown.rows}`,
        minWidth: 0,
        minHeight: 0,
        position: 'relative',
        pointerEvents: 'auto',
      }}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <Card
        radius={2}
        tone={tone}
        data-tone={tone}
        selected={referenceState === 'selected'}
        pressed={referenceState === 'pressed'}
        data-reference-state={reference ? referenceState : undefined}
        style={{
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          padding: inset,
          // The frame in the tone's icon color, toned down: it reads the same in light and dark
          background: highlighted
            ? 'var(--card-focus-ring-color)'
            : inset
              ? `color-mix(in srgb, var(--card-badge-${tone}-icon-color) 32%, var(--card-bg-color))`
              : undefined,
          boxShadow: isDragging ? LIFTED_SHADOW : undefined,
        }}
      >
        <Card
          // An item of an unknown type can't be opened: it's not a button
          {...(member ? ({as: 'button', type: 'button'} as const) : ({as: 'div'} as const))}
          ref={setOpenButton}
          // Inside the tone's frame the content keeps the card's shape, a step rounder than the frame
          radius={inset ? 1 : 2}
          tone="inherit"
          aria-label={
            openReference
              ? t('reference.open')
              : emptyReference
                ? t('reference.choose-label', {type: emptyReference.title})
                : member
                  ? t('edit')
                  : undefined
          }
          aria-pressed={openReference ? highlighted : undefined}
          aria-haspopup={emptyReference && !itemReadOnly ? 'dialog' : undefined}
          aria-expanded={emptyReference && !itemReadOnly ? pickerOpen : undefined}
          onClick={openReference ?? (member ? () => onOpen(id) : undefined)}
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            padding: 0,
            overflow: 'hidden',
            textAlign: 'start',
            background: inset ? 'var(--card-bg-color)' : 'transparent',
          }}
        >
          <CardFrameContext.Provider value={frame}>
            {itemError ? (
              <InvalidItem type={itemError.resolvedValueType} />
            ) : emptyReference ? (
              <EmptyReferencePreview reference={emptyReference} readOnly={itemReadOnly} />
            ) : member && previewType ? (
              renderPreview({
                schemaType: previewType,
                value: member.item.value,
                layout: 'media',
              })
            ) : (
              <Flex align="center" justify="center" padding={3} style={{height: '100%'}}>
                <Text size={1} muted align="center">
                  {t('invalid-item')}
                </Text>
              </Flex>
            )}
          </CardFrameContext.Provider>
        </Card>

        {/* The card's border, drawn over its media */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            boxShadow: highlighted
              ? 'inset 0 0 0 1px var(--card-focus-ring-color)'
              : inset
                ? `inset 0 0 0 1px color-mix(in srgb, var(--card-badge-${tone}-icon-color) 70%, transparent)`
                : 'inset 0 0 0 1px var(--card-border-color)',
            pointerEvents: 'none',
          }}
        />

        {/* Validation stays visible, like the Studio's array items */}
        {hasMarker && (
          <Box style={{position: 'absolute', right: 8 + inset, bottom: 8 + inset}}>
            <ValidationStatus markers={validation} />
          </Box>
        )}

        {/* Who else is editing inside this card, like the Studio's array items show; below the
            toolbar while it shows */}
        {presence.length > 0 && (
          <Flex
            gap={1}
            style={{
              position: 'absolute',
              top: active && !isDragging ? 48 + inset : 8 + inset,
              right: 8 + inset,
              transition: 'top 100ms',
              pointerEvents: 'auto',
            }}
          >
            {uniqueUsers(presence)
              .slice(0, MAX_AVATARS)
              .map((user) => (
                <UserAvatar key={user.id} user={user} size={0} withTooltip />
              ))}
          </Flex>
        )}

        {/* The card's actions, floating over its top edge like the image input's */}
        <Flex
          justify="space-between"
          align="flex-start"
          gap={1}
          padding={2}
          style={{
            position: 'absolute',
            inset: `${inset}px ${inset}px auto ${inset}px`,
            pointerEvents: 'none',
            opacity: active && !isDragging ? 1 : 0,
            transition: 'opacity 100ms',
          }}
        >
          {sortable && !itemReadOnly ? (
            <Card radius={2} shadow={1} style={{pointerEvents: 'auto'}}>
              <Tooltip
                portal
                placement="top"
                content={
                  <Text size={1} muted>
                    {t('drag-to-reorder')}
                  </Text>
                }
              >
                <Button
                  ref={handleRef}
                  aria-label={t('drag-to-reorder')}
                  icon={DragHandleIcon}
                  mode="bleed"
                  padding={2}
                  fontSize={1}
                  style={{cursor: isDragging ? 'grabbing' : 'grab'}}
                />
              </Tooltip>
            </Card>
          ) : (
            <span />
          )}

          <Card radius={2} shadow={1} style={{pointerEvents: 'auto'}}>
            {/* Flush, like the drag handle: every toolbar button is the same height */}
            <Flex>
              {/* Types without a span field always fill one cell: no size button at all */}
              {canResize && (
                <Tooltip
                  portal
                  placement="top"
                  disabled={sizeOpen}
                  content={
                    <Text size={1} muted>
                      {sizeTooltip}
                    </Text>
                  }
                >
                  <Box>
                    <Button
                      ref={setSizeButton}
                      icon={ThLargeIcon}
                      mode="bleed"
                      padding={2}
                      fontSize={1}
                      // Narrow cards show the size in the tooltip, to leave room for the card
                      text={compact ? undefined : sizeLabel}
                      aria-label={sizeLabel}
                      tone={unknownSize ? 'caution' : 'default'}
                      selected={sizeOpen}
                      disabled={itemReadOnly}
                      aria-haspopup="dialog"
                      aria-expanded={sizeOpen}
                      onClick={() => setSizeOpen((open) => !open)}
                    />
                  </Box>
                </Tooltip>
              )}
              <MenuButton
                id={menuId}
                button={
                  <Button
                    aria-label={t('actions')}
                    icon={EllipsisHorizontalIcon}
                    mode="bleed"
                    padding={2}
                    fontSize={1}
                  />
                }
                menu={
                  <Menu>
                    {member && !referenceItem && (
                      <MenuItem icon={EditIcon} text={t('edit')} onClick={() => onOpen(id)} />
                    )}
                    {member && canAdd && !readOnly && (
                      <>
                        <MenuItem
                          icon={AddDocumentIcon}
                          text={t('duplicate')}
                          onClick={() => onDuplicate(id)}
                        />
                        <MenuDivider />
                        {(['before', 'after'] as const).map((where) => {
                          const icon = where === 'before' ? InsertAboveIcon : InsertBelowIcon
                          return addableTypes.length > 1 ? (
                            <MenuGroup
                              key={where}
                              icon={icon}
                              text={t(`add-item-${where}`)}
                              popover={{placement: 'right-start', portal: true}}
                            >
                              {addableTypes.map((type) => (
                                <MenuItem
                                  key={type.name}
                                  icon={type.icon ?? AddIcon}
                                  text={type.title ?? type.name}
                                  onClick={() => onInsert(id, where, type.name)}
                                />
                              ))}
                            </MenuGroup>
                          ) : (
                            <MenuItem
                              key={where}
                              icon={icon}
                              text={t(`add-item-${where}`)}
                              onClick={() => onInsert(id, where)}
                            />
                          )
                        })}
                      </>
                    )}
                    {canRemove && !itemReadOnly && (
                      <>
                        {member && <MenuDivider />}
                        <MenuItem
                          icon={TrashIcon}
                          text={t('remove')}
                          tone="critical"
                          onClick={() => onRemove(id)}
                        />
                      </>
                    )}
                    {referenceItem && (
                      <>
                        <MenuDivider />
                        <OpenInNewTabItem id={referenceItem.id} type={referencedType} />
                      </>
                    )}
                  </Menu>
                }
                popover={{portal: true, placement: 'bottom-end'}}
              />
            </Flex>
          </Card>
        </Flex>
      </Card>

      <Popover
        ref={setSizePopover}
        open={sizeOpen}
        referenceElement={sizeButton}
        portal
        placement="bottom-end"
        fallbackPlacements={['top-end', 'bottom-start', 'top-start']}
        content={
          <SpanPicker
            config={config}
            value={isAllowedSize(config, span) && !unknownSize ? span : undefined}
            onPick={handleResize}
            autoFocus
          />
        }
        onKeyDown={(event: React.KeyboardEvent) => {
          if (event.key === 'Escape') {
            setSizeOpen(false)
            sizeButton?.focus()
          }
        }}
      />

      {pickerOpen && (
        <ReferencePicker
          member={member}
          renderers={renderers}
          referenceElement={cardElement}
          width={width}
          onClose={closePicker}
        />
      )}
    </div>
  )
}

export const GridCard = memo(GridCardComponent)

/** An empty reference card: what it points to, and a prompt to choose it, like the Studio's own */
function EmptyReferencePreview({
  reference,
  readOnly,
}: {
  reference: EmptyReference
  readOnly: boolean
}) {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const Icon = typeof reference.icon === 'function' ? reference.icon : SearchIcon
  return (
    <Flex align="center" justify="center" padding={3} style={{height: '100%'}}>
      <Stack gap={3} style={{minWidth: 0, textAlign: 'center'}}>
        <Text size={3} muted>
          <Icon />
        </Text>
        <Text size={1} weight="medium" textOverflow="ellipsis">
          {reference.title}
        </Text>
        {!readOnly && (
          <Text size={1} muted textOverflow="ellipsis">
            {t('reference.choose')}
          </Text>
        )}
      </Stack>
    </Flex>
  )
}

/** An item of a type the array doesn't allow, explained as the Studio's own array input does */
function InvalidItem({type}: {type: string}) {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  return (
    <Flex align="center" justify="center" padding={3} style={{height: '100%'}}>
      <Stack gap={3} style={{minWidth: 0, textAlign: 'center'}}>
        <Text size={3} muted>
          <ErrorOutlineIcon />
        </Text>
        <Text size={1} weight="medium">
          {t('invalid-type.title', {type})}
        </Text>
        <Text size={1} muted>
          {t('invalid-type.description')}
        </Text>
      </Stack>
    </Flex>
  )
}

/** Each collaborator once, however many places in the card they're in */
function uniqueUsers(presence: FormNodePresence[]): FormNodePresence['user'][] {
  const seen = new Map<string, FormNodePresence['user']>()
  for (const each of presence) if (!seen.has(each.user.id)) seen.set(each.user.id, each.user)
  return [...seen.values()]
}

/** The Studio's own "Open in new tab" for a reference item: a link to edit the document */
function OpenInNewTabItem({id, type}: {id: string; type?: string}): React.JSX.Element {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const {href} = useIntentLink({intent: 'edit', params: type ? {id, type} : {id}})
  return (
    <MenuItem
      as="a"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      icon={LaunchIcon}
      text={t('open-in-new-tab')}
    />
  )
}

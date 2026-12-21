import {Card, useClickOutsideEvent} from '@sanity/ui'
import {Popover} from '@sanity/ui/popover'
import {isEqual as isEqualPath} from '@sanity/util/paths'
import {createContext, useCallback, useEffect, useState} from 'react'
import {
  type ArrayOfObjectsInputProps,
  ArrayOfObjectsItem,
  type ArrayOfObjectsItemMember,
  type FormPatch,
  PatchEvent,
} from 'sanity'

/** What the picker needs from the array input to render an item's own input */
export type PickerRenderers = Pick<
  ArrayOfObjectsInputProps,
  | 'renderAnnotation'
  | 'renderBlock'
  | 'renderField'
  | 'renderInlineBlock'
  | 'renderInput'
  | 'renderItem'
  | 'renderPreview'
>

export const PickerRenderersContext = createContext<PickerRenderers | undefined>(undefined)

/** The item's input alone, without the list row the Studio puts around it */
function renderBare(props: {children?: React.ReactNode}): React.ReactNode {
  return props.children
}

/** Whether a change removes the whole item (`unset()` at the item itself) */
function clearsItem(change: FormPatch | FormPatch[] | PatchEvent): boolean {
  const patches =
    change instanceof PatchEvent ? change.patches : Array.isArray(change) ? change : [change]
  return (
    patches.length > 0 && patches.every((patch) => patch.type === 'unset' && !patch.path.length)
  )
}

/** The popovers the reference input opens beside the picker: its search results and its menus */
const OWN_POPOVERS = '[data-ui="Popover"], [data-ui="Popover__wrapper"]'

/** Narrowest the picker gets, so the Studio's search and "Create" button fit (px) */
const MIN_WIDTH = 320

export interface ReferencePickerProps {
  member: ArrayOfObjectsItemMember
  renderers: PickerRenderers
  /** The card it opens from */
  referenceElement: HTMLElement | null
  width: number
  /** Escape gives focus back to the card; a click elsewhere leaves it there */
  onClose: (returnFocus: boolean) => void
}

/**
 * The Studio's own reference input for an empty reference item, in a popover on its card: the
 * same search, "Create" button, types and filters as the Studio's arrays show in the item's row
 */
export function ReferencePicker(props: ReferencePickerProps): React.JSX.Element {
  const {member, renderers, referenceElement, width, onClose} = props
  const [popover, setPopover] = useState<HTMLDivElement | null>(null)

  // The Studio removes an empty reference item when its search loses focus. On the grid the
  // empty card stays, with its validation, so it can be picked later: closing the picker keeps it
  const {renderInput} = renderers
  const itemPath = member.item.path
  const renderItemInput = useCallback<PickerRenderers['renderInput']>(
    (inputProps) => {
      if (!isEqualPath(inputProps.path, itemPath)) return renderInput(inputProps)
      const {onChange} = inputProps
      return renderInput({
        ...inputProps,
        onChange: (change: FormPatch | FormPatch[] | PatchEvent) => {
          if (!clearsItem(change)) onChange(change)
        },
      } as typeof inputProps)
    },
    [itemPath, renderInput],
  )

  // Search results and the "Create" menu open in their own popovers, outside this one: clicks
  // there belong to the picker
  useClickOutsideEvent(
    (event) => {
      const target = event.target
      if (target instanceof Element && target.closest(OWN_POPOVERS)) return
      onClose(false)
    },
    () => [popover, referenceElement],
  )

  // Straight into the search, like a new reference item in the Studio's arrays
  useEffect(() => {
    if (!popover) return undefined
    const frame = requestAnimationFrame(() => {
      popover.querySelector<HTMLInputElement>('input:not([disabled])')?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [popover])

  return (
    <Popover
      ref={setPopover}
      open
      portal
      referenceElement={referenceElement}
      placement="bottom-start"
      fallbackPlacements={['top-start', 'bottom-end', 'top-end']}
      constrainSize
      data-testid="grid-reference-picker"
      content={
        <Card padding={2} style={{width: Math.max(width, MIN_WIDTH), maxWidth: '90vw'}}>
          <ArrayOfObjectsItem
            member={member}
            renderAnnotation={renderers.renderAnnotation}
            renderBlock={renderers.renderBlock}
            renderInlineBlock={renderers.renderInlineBlock}
            renderField={renderers.renderField}
            renderInput={renderItemInput}
            renderItem={renderBare}
            renderInputItem={renderers.renderItem}
            renderPreview={renderers.renderPreview}
          />
        </Card>
      }
      onKeyDown={(event: React.KeyboardEvent) => {
        // The search's own Escape closes its results first
        if (event.key === 'Escape' && !event.defaultPrevented) onClose(true)
      }}
    />
  )
}

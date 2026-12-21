import {useLayoutEffect, useState} from 'react'

/**
 * What dnd-kit's accessibility plugin puts on a draggable's activator: its handle, or the element
 * itself while it has none
 */
const DRAG_ATTRIBUTES = [
  'role',
  'tabindex',
  'aria-roledescription',
  'aria-describedby',
  'aria-pressed',
  'aria-grabbed',
  'aria-disabled',
] as const

/**
 * Keeps dnd-kit's drag attributes off a card or slot. Without a handle (a read-only card, a slot, or
 * a card's first render while the form loads) dnd-kit makes the whole card a focusable
 * `role="button"`, often `aria-disabled`, around its own buttons, and keeps those attributes after
 * a handle appears: screen readers then read the card as one disabled button. The drag handle is
 * the only thing that should carry them.
 *
 * Returns a ref for the element.
 */
export function useWithoutDragAttributes(): (element: HTMLElement | null) => void {
  const [element, setElement] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (!element) return undefined
    const strip = () => {
      for (const name of DRAG_ATTRIBUTES) {
        if (element.hasAttribute(name)) element.removeAttribute(name)
      }
    }
    strip()
    const observer = new MutationObserver(strip)
    observer.observe(element, {attributes: true, attributeFilter: [...DRAG_ATTRIBUTES]})
    return () => observer.disconnect()
  }, [element])
  return setElement
}

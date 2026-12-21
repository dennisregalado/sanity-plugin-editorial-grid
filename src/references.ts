import {startsWith} from '@sanity/util/paths'
import {createContext, useContext, useEffect, useMemo, useState} from 'react'
import {
  type EditReferenceOptions,
  isObjectSchemaType,
  isReferenceSchemaType,
  type Path,
  type SchemaType,
  useDocumentPreviewStore,
} from 'sanity'

/** The document a card stands for: the item itself when it's a reference, or its first reference field */
export interface CardReference {
  /** The referenced document's id */
  id: string
  /** Where the reference is, from the item: `[]` for a reference item, `['product']` for a field */
  path: Path
  /** The document types it can point to */
  to: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function refOf(value: unknown): string | undefined {
  return isRecord(value) && typeof value._ref === 'string' && value._ref ? value._ref : undefined
}

function targetTypes(type: SchemaType): string[] {
  return isReferenceSchemaType(type) ? type.to.map((to) => to.name) : []
}

/** The document a card's item references, if any */
export function findCardReference(type: SchemaType, value: unknown): CardReference | undefined {
  if (isReferenceSchemaType(type)) {
    const id = refOf(value)
    return id ? {id, path: [], to: targetTypes(type)} : undefined
  }
  const fields = isObjectSchemaType(type) ? type.fields : []
  for (const field of fields) {
    if (!isReferenceSchemaType(field.type)) continue
    const id = refOf(isRecord(value) ? value[field.name] : undefined)
    if (id) return {id, path: [field.name], to: targetTypes(field.type)}
  }
  return undefined
}

/**
 * An item that is itself a reference, with no document chosen yet: what the editor picks it from,
 * in the words of its card. `undefined` for any other item.
 */
export interface EmptyReference {
  /** The type it can point to (when it's one), else the item type's own title */
  title: string
  icon: SchemaType['icon']
}

export function findEmptyReference(type: SchemaType, value: unknown): EmptyReference | undefined {
  if (!isReferenceSchemaType(type) || refOf(value)) return undefined
  const target = type.to.length === 1 ? type.to[0] : undefined
  return {
    title: target?.title || type.title || target?.name || type.name,
    icon: target?.icon ?? type.icon,
  }
}

/** What the document pane lets a form do with references: open them beside it, and which is open */
export interface ReferencePane {
  activePath?: {path: Path; state: 'selected' | 'pressed' | 'none'}
  onEditReference?: (options: EditReferenceOptions) => void
}

export const ReferencePaneContext = createContext<ReferencePane>({})

/** Whether the reference at `path` is the one open beside the form */
export function useReferenceState(path: Path | undefined): 'selected' | 'pressed' | 'none' {
  const {activePath} = useContext(ReferencePaneContext)
  if (!path || !activePath || activePath.state === 'none') return 'none'
  return startsWith(path, activePath.path) ? activePath.state : 'none'
}

/** The referenced document's type: known from the schema when it can point to one type only */
export function useReferencedType(reference: CardReference | undefined): string | undefined {
  const store = useDocumentPreviewStore()
  const known = reference?.to.length === 1 ? reference.to[0] : undefined
  const id = known ? undefined : reference?.id
  const [looked, setLooked] = useState<{id: string; type: string | undefined}>()
  useEffect(() => {
    if (!id) return undefined
    const subscription = store
      .observeDocumentTypeFromId(id)
      .subscribe((type) => setLooked({id, type}))
    return () => subscription.unsubscribe()
  }, [id, store])
  return useMemo(() => known ?? (looked?.id === id ? looked?.type : undefined), [id, known, looked])
}

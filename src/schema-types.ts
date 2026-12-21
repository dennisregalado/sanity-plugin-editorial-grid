import type {ComponentType, ReactNode} from 'react'
import type {ArraySchemaType, SchemaType} from 'sanity'

/** An item type that can be added to the grid */
export interface AddableType {
  name: string
  title: string
  icon?: ComponentType | ReactNode
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

const addableTypesCache = new WeakMap<object, AddableType[]>()

/** The item types that can be added to an array, cached so memoized cards stay stable */
export function getAddableTypes(arrayType: ArraySchemaType): AddableType[] {
  let types = addableTypesCache.get(arrayType)
  if (!types) {
    types = arrayType.of.map((memberType) => ({
      name: memberType.name,
      title: memberType.title || memberType.name,
      icon: memberType.icon,
    }))
    addableTypesCache.set(arrayType, types)
  }
  return types
}

/** The array's member type named `typeName`, or its only member type without a name */
export function getMemberType(
  arrayType: ArraySchemaType,
  typeName?: string,
): SchemaType | undefined {
  if (typeName) return arrayType.of.find((memberType) => memberType.name === typeName)
  return arrayType.of.length === 1 ? arrayType.of[0] : undefined
}

/** Whether an object type has a field named `name` (references and other non-objects don't) */
export function hasField(schemaType: unknown, name: string): boolean {
  return (
    isRecord(schemaType) &&
    Array.isArray(schemaType.fields) &&
    schemaType.fields.some((field: unknown) => isRecord(field) && field.name === name)
  )
}

/** Whether a schema type is a reference (or based on one): it has no fields of its own */
export function isReferenceType(schemaType: unknown): boolean {
  let type: unknown = schemaType
  for (let depth = 0; isRecord(type) && depth < 20; depth++) {
    if (type.name === 'reference') return true
    type = type.type
  }
  return false
}

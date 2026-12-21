import type {FormNodeValidation} from 'sanity'

interface ValidatedNode {
  validation?: FormNodeValidation[]
  members?: unknown[]
}

function isNode(value: unknown): value is ValidatedNode {
  return typeof value === 'object' && value !== null
}

function memberNodes(member: unknown): unknown[] {
  if (!isNode(member) || !('kind' in member)) return []
  switch (member.kind) {
    case 'field':
      return 'field' in member ? [member.field] : []
    case 'item':
      return 'item' in member ? [member.item] : []
    case 'fieldSet':
      return 'fieldSet' in member && isNode(member.fieldSet)
        ? (member.fieldSet.members ?? []).flatMap(memberNodes)
        : []
    default:
      return []
  }
}

/**
 * Validation markers of an item and everything inside it, from the form state: the same markers
 * the Studio's own array items show.
 */
export function collectValidation(node: unknown): FormNodeValidation[] {
  if (!isNode(node)) return []
  const markers = [...(node.validation ?? [])]
  for (const member of node.members ?? []) {
    for (const child of memberNodes(member)) markers.push(...collectValidation(child))
  }
  return markers
}

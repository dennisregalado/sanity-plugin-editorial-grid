import {Flex} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {useDocumentVersions} from 'sanity'
import * as internals from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy'

const {DocumentVersionsStatus, DocumentVersionsStatusIndicator} = internals as Partial<
  typeof internals
>

/**
 * A card's title with the referenced document's status (published, draft, in a release) before it,
 * in the Studio's own dots. Hovering the dots or the title shows the Studio's own list of versions.
 * From Sanity's private internals, which Sanity asks to load lazily: this module is. Shows the
 * title alone on a Sanity version without them.
 */
export default function ReferenceStatus({
  id,
  children,
}: {
  id: string
  children: React.ReactNode
}): React.JSX.Element {
  const {versions} = useDocumentVersions({documentId: id})
  if (!DocumentVersionsStatus || !DocumentVersionsStatusIndicator || versions.length === 0) {
    return <>{children}</>
  }
  return (
    <Tooltip portal placement="top" content={<DocumentVersionsStatus documentGroupId={id} />}>
      <Flex align="center" gap={2} style={{minWidth: 0, pointerEvents: 'auto'}}>
        {/* No height of its own, like an icon in text: the title decides the badge's height */}
        <Flex data-reference-status="" align="center" style={{flex: 'none', height: 0}}>
          <DocumentVersionsStatusIndicator documentVersions={versions} />
        </Flex>
        {children}
      </Flex>
    </Tooltip>
  )
}

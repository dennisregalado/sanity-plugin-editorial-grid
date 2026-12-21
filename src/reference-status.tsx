import {Flex} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {useDocumentVersions} from 'sanity'
import * as internals from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy'

const {DocumentVersionsStatus, DocumentVersionsStatusIndicator} = internals as Partial<
  typeof internals
>

/**
 * A referenced document's status (published, draft, in a release), with the Studio's own dots and,
 * on hover, its own list of versions. From Sanity's private internals, which Sanity asks to load
 * lazily: this module is. Shows nothing on a Sanity version without them.
 */
export default function ReferenceStatus({id}: {id: string}): React.JSX.Element | null {
  const {versions} = useDocumentVersions({documentId: id})
  if (!DocumentVersionsStatus || !DocumentVersionsStatusIndicator || versions.length === 0) {
    return null
  }
  return (
    <Tooltip portal placement="top" content={<DocumentVersionsStatus documentGroupId={id} />}>
      {/* No height of its own, like an icon in text: the title decides the badge's height */}
      <Flex
        data-reference-status=""
        align="center"
        style={{flex: 'none', height: 0, pointerEvents: 'auto'}}
      >
        <DocumentVersionsStatusIndicator documentVersions={versions} />
      </Flex>
    </Tooltip>
  )
}

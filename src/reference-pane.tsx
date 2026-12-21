import {useEffect} from 'react'
import * as internals from 'sanity/_dangerously_use_private_internals_that_do_not_follow_semver/lazy'

import type {ReferencePane} from './references'

const useReferenceInputOptions = (internals as Partial<typeof internals>).useReferenceInputOptions

/**
 * Reports what the Studio's document pane offers reference inputs: opening a reference beside the
 * form, and which one is open. That lives in Sanity's private internals, which Sanity asks to load
 * lazily: this module is. On a Sanity version without it, nothing is reported and cards open their
 * own dialog instead.
 */
export default function ReferencePaneReporter({
  onChange,
}: {
  onChange: (pane: ReferencePane) => void
}): React.JSX.Element | null {
  return useReferenceInputOptions ? <Report onChange={onChange} /> : null
}

function Report({onChange}: {onChange: (pane: ReferencePane) => void}): null {
  const {activePath, onEditReference} = useReferenceInputOptions!()
  useEffect(() => {
    onChange({activePath, onEditReference})
  }, [activePath, onChange, onEditReference])
  return null
}

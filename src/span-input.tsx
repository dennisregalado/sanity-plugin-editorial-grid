import {Card} from '@sanity/ui'
import {createContext, useCallback, useContext, useMemo} from 'react'
import {set, type StringInputProps, unset} from 'sanity'

import {type GridConfig, resolveConfig} from './config'
import {formatSpan, type GridSpan, isSpanString, parseSpan} from './layout'
import {SpanPicker} from './span-picker'

/** The settings of the grid an item belongs to, for its `gridSpan` field in the edit dialog */
export const GridConfigContext = createContext<GridConfig | null>(null)

const FALLBACK = resolveConfig(true)

/**
 * The input of `gridSpan` fields: the size picker, with the sizes of the grid the item is in.
 *
 * @public
 */
export function GridSpanInput(props: StringInputProps): React.JSX.Element {
  const {value, onChange, readOnly} = props
  const config = useContext(GridConfigContext) ?? FALLBACK
  const span = useMemo(() => (isSpanString(value) ? parseSpan(value) : undefined), [value])

  const handlePick = useCallback(
    (next: GridSpan) => onChange(next ? set(formatSpan(next)) : unset()),
    [onChange],
  )

  return (
    <Card border radius={2} style={{width: 'fit-content'}}>
      <SpanPicker config={config} value={span} onPick={handlePick} readOnly={readOnly} />
    </Card>
  )
}

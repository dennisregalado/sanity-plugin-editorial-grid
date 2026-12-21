import {Box, Flex, Stack, Text} from '@sanity/ui'
import {type KeyboardEvent, useCallback, useMemo, useRef, useState} from 'react'
import {useTranslation} from 'sanity/i18n'

import {type GridConfig, isAllowedSize} from './config'
import {editorialGridLocaleNamespace} from './i18n'
import type {GridSpan} from './layout'

interface Props {
  config: GridConfig
  /** The card's size, if it has one */
  value: GridSpan | undefined
  onPick: (span: GridSpan) => void
  readOnly?: boolean
  /** Focus the picked size (or the first cell) when it mounts */
  autoFocus?: boolean
}

const CELL = 22
const GAP = 3

/** Padding around the picker (Sanity UI space 3) */
const PADDING = 12
/** Narrowest the picker gets, so the header fits */
const MIN_WIDTH = 168

/**
 * A grid of cells like a word processor's table picker: hover or focus a cell to see that size,
 * click to pick it. Sizes the grid doesn't allow are dimmed, and turn red when hovered. The picker
 * keeps one size whatever is hovered: the header only ever shows a size like "2 × 1", so nothing
 * moves.
 */
export function SpanPicker({config, value, onPick, readOnly = false, autoFocus = false}: Props) {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const [hovered, setHovered] = useState<GridSpan | null>(null)
  const shown = hovered ?? value
  const columns = config.maxColumns
  const rows = config.maxRows
  const cellRefs = useRef(new Map<string, HTMLButtonElement>())

  const cells = useMemo(() => {
    const list: GridSpan[] = []
    for (let row = 1; row <= rows; row++) {
      for (let column = 1; column <= columns; column++) list.push({columns: column, rows: row})
    }
    return list
  }, [columns, rows])

  const focusCell = useCallback((span: GridSpan) => {
    cellRefs.current.get(`${span.columns}x${span.rows}`)?.focus()
  }, [])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, span: GridSpan) => {
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }
      const move = moves[event.key]
      if (!move) return
      event.preventDefault()
      focusCell({
        columns: Math.min(columns, Math.max(1, span.columns + move[0])),
        rows: Math.min(rows, Math.max(1, span.rows + move[1])),
      })
    },
    [columns, focusCell, rows],
  )

  const label = shown ? t('size.label', {columns: shown.columns, rows: shown.rows}) : ''
  const shownAllowed = !shown || isAllowedSize(config, shown)
  const width = Math.max(MIN_WIDTH, columns * CELL + (columns - 1) * GAP + PADDING * 2)

  return (
    <Stack
      gap={3}
      padding={3}
      style={{width, boxSizing: 'border-box'}}
      onMouseLeave={() => setHovered(null)}
    >
      <Flex align="center" justify="space-between" gap={3}>
        <Text size={1} weight="medium">
          {t('size')}
        </Text>
        <Text
          size={1}
          muted={!hovered && shownAllowed}
          style={{
            fontVariantNumeric: 'tabular-nums',
            color: shownAllowed ? undefined : 'var(--card-badge-critical-icon-color)',
          }}
          // Screen readers hear whether a size is available; the label itself stays one size
          aria-live="polite"
          aria-label={shown && !shownAllowed ? `${label}: ${t('size.not-allowed')}` : undefined}
        >
          {label}
        </Text>
      </Flex>
      <Box
        as="fieldset"
        aria-label={t('size')}
        style={{
          margin: 0,
          padding: 0,
          border: 0,
          minWidth: 0,
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, ${CELL}px)`,
          gridAutoRows: `${CELL}px`,
          gap: GAP,
        }}
      >
        {cells.map((span) => {
          const key = `${span.columns}x${span.rows}`
          const allowed = isAllowedSize(config, span)
          const inShown = Boolean(shown && span.columns <= shown.columns && span.rows <= shown.rows)
          const isValue = value?.columns === span.columns && value.rows === span.rows
          return (
            <button
              key={key}
              ref={(element) => {
                if (element) cellRefs.current.set(key, element)
                else cellRefs.current.delete(key)
              }}
              type="button"
              aria-label={
                allowed
                  ? t('size.describe', {columns: span.columns, rows: span.rows})
                  : `${t('size.describe', {columns: span.columns, rows: span.rows})}: ${t('size.not-allowed')}`
              }
              title={allowed ? undefined : t('size.not-allowed')}
              aria-pressed={isValue}
              aria-disabled={!allowed || readOnly}
              autoFocus={autoFocus && (value ? isValue : span.columns === 1 && span.rows === 1)}
              style={{
                width: CELL,
                height: CELL,
                padding: 0,
                border: 0,
                borderRadius: 3,
                cursor: allowed && !readOnly ? 'pointer' : 'not-allowed',
                background: inShown
                  ? shownAllowed
                    ? 'var(--card-focus-ring-color)'
                    : 'color-mix(in srgb, var(--card-badge-critical-icon-color) 55%, var(--card-bg-color))'
                  : allowed
                    ? 'var(--card-bg2-color)'
                    : 'transparent',
                boxShadow: inShown
                  ? undefined
                  : allowed
                    ? 'inset 0 0 0 1px var(--card-border-color)'
                    : undefined,
                outline: !inShown && !allowed ? '1px dashed var(--card-border-color)' : undefined,
                outlineOffset: -1,
              }}
              onMouseEnter={() => setHovered(span)}
              onFocus={() => setHovered(span)}
              onKeyDown={(event) => handleKeyDown(event, span)}
              onClick={() => {
                if (allowed && !readOnly) onPick(span)
              }}
            />
          )
        })}
      </Box>
    </Stack>
  )
}

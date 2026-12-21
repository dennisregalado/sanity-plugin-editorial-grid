import {DesktopIcon} from '@sanity/icons/Desktop'
import {MobileDeviceIcon} from '@sanity/icons/MobileDevice'
import {TabletDeviceIcon} from '@sanity/icons/TabletDevice'
import {Flex, Tab, TabList, Text} from '@sanity/ui'
import type {ComponentType} from 'react'
import {useTranslation} from 'sanity/i18n'

import {editorialGridLocaleNamespace} from './i18n'
import type {GridBreakpoint} from './layout'

interface Props {
  id: string
  breakpoints: GridBreakpoint[]
  selected: number
  onSelect: (index: number) => void
}

/** Mobile for the smallest breakpoint, desktop for the largest, tablet between */
function iconFor(index: number, count: number): ComponentType {
  if (index === 0 && count > 1) return MobileDeviceIcon
  if (index === count - 1) return DesktopIcon
  return TabletDeviceIcon
}

/**
 * Tabs that show the grid at each of the site's breakpoints. With one breakpoint, only its
 * columns.
 */
export function BreakpointSwitch({id, breakpoints, selected, onSelect}: Props): React.JSX.Element {
  const {t} = useTranslation(editorialGridLocaleNamespace)

  const current = breakpoints[selected]
  const single = breakpoints.length < 2

  return (
    <Flex align="center" gap={3} wrap="wrap">
      {!single && (
        <TabList gap={1} aria-label={t('breakpoints')}>
          {breakpoints.map((breakpoint, index) => (
            <Tab
              key={`${breakpoint.minWidth}`}
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel`}
              icon={iconFor(index, breakpoints.length)}
              label={breakpoint.title || t('breakpoint.untitled', {minWidth: breakpoint.minWidth})}
              fontSize={1}
              padding={2}
              selected={index === selected}
              onClick={() => onSelect(index)}
            />
          ))}
        </TabList>
      )}
      {current && (
        <Text size={1} muted>
          {[
            t('breakpoint.columns', {count: current.columns}),
            !single && current.minWidth > 0
              ? t('breakpoint.from', {minWidth: current.minWidth})
              : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      )}
    </Flex>
  )
}

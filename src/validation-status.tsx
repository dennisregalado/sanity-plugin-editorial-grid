import {ErrorOutlineIcon} from '@sanity/icons/ErrorOutline'
import {InfoOutlineIcon} from '@sanity/icons/InfoOutline'
import {WarningOutlineIcon} from '@sanity/icons/WarningOutline'
import {Box, Card, Flex, Stack, Text} from '@sanity/ui'
import {Tooltip} from '@sanity/ui/tooltip'
import {toString as pathToString} from '@sanity/util/paths'
import type {FormNodeValidation} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {editorialGridLocaleNamespace} from './i18n'

type Level = FormNodeValidation['level']

const ICONS = {error: ErrorOutlineIcon, warning: WarningOutlineIcon, info: InfoOutlineIcon}
const TONES = {error: 'critical', warning: 'caution', info: 'primary'} as const

/** The most serious level among the markers, or nothing when there are none */
export function validationLevel(markers: FormNodeValidation[]): Level | undefined {
  if (markers.some((marker) => marker.level === 'error')) return 'error'
  if (markers.some((marker) => marker.level === 'warning')) return 'warning'
  if (markers.some((marker) => marker.level === 'info')) return 'info'
  return undefined
}

/** The Card tone for a validation level */
export function validationTone(
  level: Level | undefined,
): 'critical' | 'caution' | 'primary' | undefined {
  return level ? TONES[level] : undefined
}

/**
 * A card's validation, like the Studio's own field and array item status: an icon in the most
 * serious level's tone, and every message in its tooltip, errors first.
 */
export function ValidationStatus({
  markers,
}: {
  markers: FormNodeValidation[]
}): React.JSX.Element | null {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const level = validationLevel(markers)
  if (!level) return null
  const Icon = ICONS[level]
  const sorted = (['error', 'warning', 'info'] as const).flatMap((each) =>
    markers.filter((marker) => marker.level === each),
  )
  const count = markers.filter((marker) => marker.level === level).length
  const summary =
    level === 'error'
      ? t('validation.errors', {count})
      : level === 'warning'
        ? t('validation.warnings', {count})
        : t('validation.info', {count})

  return (
    <Tooltip
      portal
      placement="top"
      fallbackPlacements={['bottom', 'left']}
      content={
        <Stack gap={3} padding={1} style={{maxWidth: 280}}>
          {sorted.map((marker) => {
            const MarkerIcon = ICONS[marker.level]
            return (
              <Flex
                key={`${marker.level}:${pathToString(marker.path)}:${marker.message}`}
                gap={2}
                align="flex-start"
              >
                <Box flex="none">
                  <Text size={1}>
                    <MarkerIcon
                      style={{color: `var(--card-badge-${TONES[marker.level]}-icon-color)`}}
                    />
                  </Text>
                </Box>
                <Text size={1}>{marker.message}</Text>
              </Flex>
            )
          })}
        </Stack>
      }
    >
      <Card
        as="span"
        radius={2}
        shadow={1}
        padding={2}
        tone={TONES[level]}
        aria-label={summary}
        style={{display: 'block'}}
      >
        <Text size={1}>
          <Icon />
        </Text>
      </Card>
    </Tooltip>
  )
}

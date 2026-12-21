import {Box, Card, Flex, Skeleton, Stack, Text} from '@sanity/ui'
import {type ComponentType, createContext, isValidElement, useContext, useMemo} from 'react'
import type {PreviewProps} from 'sanity'
import {useTranslation} from 'sanity/i18n'

import {editorialGridLocaleNamespace} from './i18n'

/** The card a preview fills: its size on screen, and whether its title shows */
export interface CardFrame {
  width: number
  height: number
  showTitle: boolean
  /** The item type's icon, for cards without media (and beside the title with `showIcon`) */
  icon?: ComponentType | React.ReactNode
  /** Show the item type's icon beside the title of cards with media */
  showIcon?: boolean
  /** Room (px) to leave at the end of the title, for the validation marker */
  titleEndInset?: number
  /**
   * Wraps the title in the referenced document's status, shown where the icon would be (before the
   * title, so a long title never cuts it off). Hovering either shows the document's versions.
   */
  status?: (title: React.ReactNode) => React.ReactNode
}

export const CardFrameContext = createContext<CardFrame>({width: 0, height: 0, showTitle: false})

/** The padding the Studio's media preview keeps around its media (`<Box padding={2}>`) */
const MEDIA_INSET = 8

/**
 * A card's preview: the schema's own preview in the Studio's `media` layout, with the media
 * cropped to the card's shape (as an image field's crop and hotspot would on the site). Cards
 * without media show their title and subtitle instead.
 */
export function CardPreview(props: PreviewProps): React.JSX.Element {
  const {t} = useTranslation(editorialGridLocaleNamespace)
  const frame = useContext(CardFrameContext)
  const {media, isPlaceholder, title, subtitle} = props
  const hasMedia = Boolean(media) && !isIconOnly(media, frame.icon)

  const mediaDimensions = useMemo(() => {
    const width = Math.max(1, frame.width)
    const height = Math.max(1, frame.height)
    return {
      width: Math.round(width),
      height: Math.round(height),
      aspect: width / height,
      fit: 'crop' as const,
      dpr: typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    }
  }, [frame.height, frame.width])

  if (isPlaceholder) {
    return (
      <Box padding={2} style={{height: '100%'}}>
        <Skeleton animated radius={1} style={{width: '100%', height: '100%'}} />
      </Box>
    )
  }

  const titleText = asNode(title) ?? t('untitled')
  const subtitleText = asNode(subtitle)
  const withStatus = (node: React.ReactNode) => (frame.status ? frame.status(node) : node)

  if (!hasMedia) {
    const icon = renderIcon(isComponent(media) ? media : (media ?? frame.icon))
    return (
      <Flex align="center" justify="center" padding={3} style={{height: '100%'}}>
        <Stack gap={3} style={{minWidth: 0, textAlign: 'center'}}>
          {icon ? (
            <Text size={3} muted>
              {icon}
            </Text>
          ) : null}
          <Flex align="center" justify="center" gap={2} style={{minWidth: 0}}>
            {withStatus(
              <Box style={{minWidth: 0}}>
                <Text size={1} weight="medium" textOverflow="ellipsis">
                  {titleText}
                </Text>
              </Box>,
            )}
          </Flex>
          {subtitleText ? (
            <Text size={1} muted textOverflow="ellipsis">
              {subtitleText}
            </Text>
          ) : null}
        </Stack>
      </Flex>
    )
  }

  const titleIcon = frame.showIcon ? renderIcon(frame.icon) : undefined
  const titleBox = (
    <Box flex={1} style={{minWidth: 0}}>
      <Text size={1} weight="medium" textOverflow="ellipsis">
        {titleText}
      </Text>
    </Box>
  )
  const endInset = MEDIA_INSET + (frame.titleEndInset ?? 0)

  return (
    <Box style={{position: 'relative', height: '100%', overflow: 'hidden'}}>
      {/* Edge to edge, like the card on the site: cancels the media preview's padding */}
      <Box style={{margin: -MEDIA_INSET}}>
        {props.renderDefault({
          ...props,
          layout: 'media',
          // Without a subtitle the media preview leaves out its tooltip: the card shows the title
          subtitle: undefined,
          mediaDimensions,
          withBorder: false,
          withRadius: false,
        })}
      </Box>
      <Box
        style={{
          position: 'absolute',
          left: MEDIA_INSET,
          bottom: MEDIA_INSET,
          // Long titles end in an ellipsis where the card (or its validation marker) does. In px
          // from the card's own width: the preview around this box sizes to its content
          maxWidth: Math.max(0, frame.width - MEDIA_INSET - endInset),
          opacity: frame.showTitle ? 1 : 0,
          transition: 'opacity 100ms',
          pointerEvents: 'none',
        }}
      >
        <Card radius={2} shadow={1} paddingX={2} paddingY={2}>
          <Flex align="center" gap={2}>
            {frame.status ? (
              frame.status(titleBox)
            ) : (
              <>
                {titleIcon ? (
                  <Text size={1} muted style={{flex: 'none'}}>
                    {titleIcon}
                  </Text>
                ) : null}
                {titleBox}
              </>
            )}
          </Flex>
        </Card>
      </Box>
    </Box>
  )
}

/** An icon given as a component or an element, ready to render */
function renderIcon(icon: unknown): React.ReactNode {
  if (isComponent(icon)) {
    const Icon = icon
    return <Icon />
  }
  return isValidElement(icon) ? icon : undefined
}

/** A component (a function, or a memo or forwardRef object), not an element */
function isComponent(value: unknown): value is ComponentType {
  if (typeof value === 'function') return true
  return (
    typeof value === 'object' && value !== null && '$$typeof' in value && !isValidElement(value)
  )
}

/**
 * Media that's just an icon (the item type's, which the Studio puts in when a preview has no
 * media): those cards show their title instead
 */
function isIconOnly(media: unknown, typeIcon: unknown): boolean {
  if (isComponent(media)) return true
  return isValidElement(media) && typeIcon !== undefined && media.type === typeIcon
}

/** A preview's title or subtitle as something to render: text or an element, not a component */
function asNode(value: unknown): string | number | React.ReactElement | undefined {
  if (typeof value === 'string') return value || undefined
  if (typeof value === 'number' || isValidElement(value)) return value
  return undefined
}

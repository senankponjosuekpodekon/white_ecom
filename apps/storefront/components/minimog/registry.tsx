import type { MinimogSectionProps, MinimogRegistry } from "./types"
import { MinimogHeader } from "./Header"
import { MinimogFooter } from "./Footer"
import { MinimogSlider } from "./Slider"
import { MinimogFeaturedCollection } from "./FeaturedCollection"
import { MinimogCollectionList } from "./CollectionList"
import { MinimogTestimonialsSection } from "./TestimonialsSection"
import { MinimogCustomContent } from "./CustomContent"
import { MinimogCollapsible } from "./Collapsible"
import { MinimogMarquee } from "./Marquee"
import { MinimogFeatureColumns } from "./FeatureColumns"
import { MinimogAbout } from "./About"
import { MinimogImageWithText } from "./ImageWithText"
import { MinimogCollectionTabs } from "./CollectionTabs"

type HeaderSettings = {
  sticky_header?: boolean
  transparent_header?: boolean
  header_top?: string
}

// Types without a component render nothing: visitors never see internals.
export function MinimogFallback(
  _props: MinimogSectionProps // eslint-disable-line @typescript-eslint/no-unused-vars
) {
  return null
}

export function createRegistry(locale: string): MinimogRegistry {
  return {
    header: (props) => (
      <MinimogHeader
        id={props.id}
        settings={props.settings as HeaderSettings}
        locale={props.locale ?? locale}
      />
    ),
    footer: (props) =>
      MinimogFooter({
        id: props.id,
        settings: props.settings,
        blocks: props.blocks,
        blockOrder: props.blockOrder,
        locale: props.locale ?? locale,
      }),
    slider: (props) => (
      <MinimogSlider
        id={props.id}
        settings={props.settings}
        blocks={props.blocks}
        blockOrder={props.blockOrder}
        design={props.design}
      />
    ),
    "scrolling-promotion": (props) => <MinimogMarquee {...props} />,
    marquee: (props) => <MinimogMarquee {...props} />,
    "featured-collection": (props) => <MinimogFeaturedCollection {...props} locale={props.locale ?? locale} />,
    "collection-list": (props) => <MinimogCollectionList {...props} locale={props.locale ?? locale} />,
    "collection-tabs": (props) => MinimogCollectionTabs(props),
    testimonials: (props) => MinimogTestimonialsSection(props),
    "custom-content": (props) => <MinimogCustomContent {...props} />,
    "m-collapsible": (props) => <MinimogCollapsible {...props} />,
    collapsible: (props) => <MinimogCollapsible {...props} />,
    faq: (props) => <MinimogCollapsible {...props} />,
    "feature-columns": (props) => <MinimogFeatureColumns {...props} />,
    features: (props) => <MinimogFeatureColumns {...props} />,
    about: (props) => MinimogAbout(props),
    "image-with-text": (props) => <MinimogImageWithText {...props} />,
    "banner-with-slider": (props) => (
      <MinimogSlider
        id={props.id}
        settings={props.settings}
        blocks={props.blocks}
        blockOrder={props.blockOrder}
        design={props.design}
      />
    ),
    announcement: (props) => <MinimogFallback {...props} />,
    collection: (props) => <MinimogFallback {...props} />,
    product: (props) => <MinimogFallback {...props} />,
  }
}

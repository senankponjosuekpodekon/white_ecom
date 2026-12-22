import { getStoreConfig } from "@/lib/get-store-config"
import { getLocalizedContent, type MinimogSection } from "@/lib/content"
import { locales, defaultLocale, type Locale } from "@/i18n"
import { MinimogSectionRenderer } from "@/components/minimog/SectionRenderer"
import { createRegistry } from "@/components/minimog/registry"

export const dynamic = "force-dynamic"

const defaultSections: MinimogSection[] = []

export default async function MinimogHome({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale: raw } = await params
  const locale = locales.includes(raw as Locale) ? (raw as Locale) : defaultLocale

  let sections = defaultSections
  try {
    const config = await getStoreConfig()
    const localized = getLocalizedContent(
      config.content,
      locale,
      (config.defaultLanguage as Locale) ?? defaultLocale
    )
    const minimog = localized.minimog
    if (minimog?.sections) {
      const order = minimog.sectionOrder ?? minimog.sections.map((s) => s.id)
      const byId = new Map(minimog.sections.map((s) => [s.id, s]))
      sections = order.map((id) => byId.get(id)).filter((s): s is NonNullable<typeof s> => !!s) as typeof defaultSections
    }
  } catch {
    // keep default
  }

  const registry = createRegistry(locale)

  return (
    <MinimogSectionRenderer sections={sections} registry={registry} />
  )
}

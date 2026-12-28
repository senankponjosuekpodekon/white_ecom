import { MinimogSectionRenderer } from "./SectionRenderer"
import { createRegistry } from "./registry"
import type { MinimogSection } from "./types"

// Header and footer come from the site layout.
export function ThemeSections({
  sections,
  locale,
}: {
  sections: MinimogSection[]
  locale: string
}) {
  return (
    <MinimogSectionRenderer
      sections={sections.filter((s) => s.type !== "header" && s.type !== "footer")}
      registry={createRegistry(locale)}
    />
  )
}

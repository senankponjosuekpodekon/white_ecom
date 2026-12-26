import type { MinimogSection, MinimogRegistry, MinimogSectionProps } from "./types"

export type MinimogSectionRendererProps = {
  sections: MinimogSection[]
  registry: MinimogRegistry
}

export function MinimogSectionRenderer({ sections, registry }: MinimogSectionRendererProps) {
  return (
    <>
      {sections
        .filter((s) => s.enabled !== false)
        .map((section) => {
          const Component = registry[section.type]
          if (!Component) return null
          const AsyncComponent = Component as unknown as React.ComponentType<MinimogSectionProps>
          const props: MinimogSectionProps = {
            id: section.id,
            settings: section.settings ?? {},
            blocks: section.blocks,
            blockOrder: section.block_order,
            design: section.design,
          }
          return <AsyncComponent key={section.id} {...props} />
        })}
    </>
  )
}

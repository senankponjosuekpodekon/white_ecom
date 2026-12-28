import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { medusaClient } from "@/lib/medusa-client"
import { ThemeSections } from "@/components/minimog/ThemeSections"
import type { MinimogSection } from "@/lib/content"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function ThemePreview({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ token?: string }>
}) {
  const [{ locale }, { token }] = await Promise.all([params, searchParams])
  if (!token) notFound()

  let sections: MinimogSection[]
  try {
    const result = await medusaClient.client.fetch<{ sections: MinimogSection[] }>(
      "/store/theme-preview",
      { query: { token }, cache: "no-store" }
    )
    sections = result.sections
  } catch {
    notFound()
  }

  return <ThemeSections sections={sections} locale={locale} />
}

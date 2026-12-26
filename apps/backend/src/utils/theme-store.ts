import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { CLIENT_MODULE } from "../modules/client"
import type ClientModuleService from "../modules/client/service"
import type { ClientRecord } from "./client-resolver"
import { loadDbContent, saveClientContentDb } from "./client-config"
import type { ClientContent } from "./default-content"
import type { ThemeSection } from "./theme-schema"

export const PLATFORM_OWNER = "platform"

type Version = {
  id: string
  owner_id: string
  locale: string
  status: "draft" | "published" | "archived"
  sections: unknown
  note?: string | null
  author?: string | null
  created_at: Date
}

const service = (scope: MedusaContainer) =>
  scope.resolve<ClientModuleService>(CLIENT_MODULE)

async function themeLock<T>(
  scope: MedusaContainer,
  owner: string,
  locale: string,
  work: () => Promise<T>
): Promise<T> {
  const locking = scope.resolve(Modules.LOCKING) as {
    execute?: (key: string, fn: () => Promise<T>) => Promise<T>
  }
  return locking.execute ? locking.execute(`theme:${owner}:${locale}`, work) : work()
}

export async function findOwner(
  scope: MedusaContainer,
  owner: string
): Promise<ClientRecord | null> {
  if (owner === PLATFORM_OWNER) return null
  const [client] = (await service(scope).listClients(
    { id: owner },
    {}
  )) as unknown as ClientRecord[]
  if (!client || ["suspended", "rejected", "failed"].includes(client.status)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Store not available")
  }
  return client
}

async function versions(
  scope: MedusaContainer,
  owner: string,
  locale: string
): Promise<Version[]> {
  return (await service(scope).listThemeVersions(
    { owner_id: owner, locale },
    { order: { created_at: "DESC" }, take: 50 }
  )) as unknown as Version[]
}

export async function themeState(scope: MedusaContainer, owner: string, locale: string) {
  const all = await versions(scope, owner, locale)
  return {
    draft: all.find((v) => v.status === "draft") ?? null,
    published: all.find((v) => v.status === "published") ?? null,
    history: all
      .filter((v) => v.status === "archived")
      .map(({ id, note, author, created_at }) => ({ id, note, author, created_at })),
  }
}

export async function saveDraft(
  scope: MedusaContainer,
  input: {
    owner: string
    locale: string
    sections: ThemeSection[]
    note?: string
    author?: string
  }
): Promise<Version> {
  return themeLock(scope, input.owner, input.locale, async () => {
    const { draft } = await themeState(scope, input.owner, input.locale)
    const data = {
      sections: input.sections as unknown as Record<string, unknown>,
      note: input.note ?? null,
      author: input.author ?? null,
    }
    const saved = draft
      ? await service(scope).updateThemeVersions({ id: draft.id, ...data })
      : await service(scope).createThemeVersions({
          owner_id: input.owner,
          locale: input.locale,
          status: "draft",
          ...data,
        })
    return saved as unknown as Version
  })
}

// Writes the sections where the storefront reads them. `null` unpublishes.
async function writeLive(
  scope: MedusaContainer,
  owner: string,
  locale: string,
  sections: ThemeSection[] | null
) {
  const client = await findOwner(scope, owner)
  const content = {
    ...((client ? client.content : await loadDbContent(scope)) ?? {}),
  } as Record<string, Record<string, unknown>>
  const localized = { ...(content[locale] ?? {}) }
  if (sections) {
    localized.minimog = {
      sections,
      sectionOrder: sections.map((s) => s.id),
      publishedAt: new Date().toISOString(),
    }
  } else {
    // Cleared rather than deleted: updates merge JSON objects, so a removed
    // key would stay in the database.
    localized.minimog = { ...(localized.minimog as object), publishedAt: null }
  }
  content[locale] = localized
  if (client) {
    await service(scope).updateClients({ id: client.id, content })
  } else {
    await saveClientContentDb(scope, content as ClientContent)
  }
}

export async function publishDraft(
  scope: MedusaContainer,
  owner: string,
  locale: string
): Promise<Version> {
  return themeLock(scope, owner, locale, async () => {
    const { draft, published } = await themeState(scope, owner, locale)
    if (!draft) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "No draft to publish")
    }
    await writeLive(scope, owner, locale, draft.sections as ThemeSection[])
    if (published) {
      await service(scope).updateThemeVersions({ id: published.id, status: "archived" })
    }
    await service(scope).updateThemeVersions({ id: draft.id, status: "published" })
    return { ...draft, status: "published" }
  })
}

/** Publishes sections as their own revision without touching a pending draft. */
export async function publishSections(
  scope: MedusaContainer,
  input: { owner: string; locale: string; sections: ThemeSection[]; author?: string }
): Promise<Version> {
  return themeLock(scope, input.owner, input.locale, async () => {
    const { published } = await themeState(scope, input.owner, input.locale)
    const created = (await service(scope).createThemeVersions({
      owner_id: input.owner,
      locale: input.locale,
      status: "published",
      sections: input.sections as unknown as Record<string, unknown>,
      author: input.author ?? null,
    })) as unknown as Version
    await writeLive(scope, input.owner, input.locale, input.sections)
    if (published) {
      await service(scope).updateThemeVersions({ id: published.id, status: "archived" })
    }
    return created
  })
}

/** Puts an earlier version back online, or unpublishes when no id is given. */
export async function rollback(
  scope: MedusaContainer,
  owner: string,
  locale: string,
  versionId?: string
) {
  const all = await versions(scope, owner, locale)
  const target = versionId ? all.find((v) => v.id === versionId) : undefined
  if (versionId && (!target || target.status === "draft")) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Version not found")
  }
  await writeLive(scope, owner, locale, (target?.sections as ThemeSection[]) ?? null)
  for (const v of all) {
    if (v.status === "published" && v.id !== target?.id) {
      await service(scope).updateThemeVersions({ id: v.id, status: "archived" })
    }
  }
  if (target) {
    await service(scope).updateThemeVersions({ id: target.id, status: "published" })
  }
}

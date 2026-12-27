import { useEffect, useState } from "react"
import { api, LANGS, Lang } from "./i18n"

export const LANGUAGE_NAMES: Record<Lang, string> = { fr: "Français", en: "English", de: "Deutsch", es: "Español", pt: "Português" }

export type ShopLanguages = { main: Lang; all: Lang[] }

/** The languages the store sells in, its main one first; null while loading. */
export function useShopLanguages(): ShopLanguages | null {
  const [languages, setLanguages] = useState<ShopLanguages | null>(null)

  useEffect(() => {
    api("/admin/config")
      .then(({ data }) => {
        const main: Lang = LANGS.includes(data.config?.defaultLanguage) ? data.config.defaultLanguage : "en"
        const others = [data.config?.supportedLanguages ?? []].flat()
        const all = [...new Set([main, ...others])].filter((l): l is Lang => LANGS.includes(l as Lang))
        setLanguages({ main, all })
      })
      .catch(() => setLanguages({ main: "en", all: [...LANGS] }))
  }, [])

  return languages
}

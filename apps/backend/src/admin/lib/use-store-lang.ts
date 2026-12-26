import { useEffect, useState } from "react"
import { api, LANGS, Lang } from "./i18n"

// Last value read, so that moving between pages does not flash French first.
let last: Lang = "fr"

/** The store's language; French when there is none (platform operator). */
export function useStoreLang(): Lang {
  const [lang, setLang] = useState<Lang>(last)

  useEffect(() => {
    api("/admin/config")
      .then((res) => {
        const value = res.data.config?.defaultLanguage
        last = LANGS.includes(value) ? value : value ? "en" : "fr"
        setLang(last)
      })
      .catch(() => {})
  }, [])

  return lang
}

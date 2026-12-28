import { useEffect, useState } from "react"
import { api, LANGS, Lang } from "./i18n"
import "./merchant-menu"

const supported = (value: unknown): Lang => {
  const code = String(value ?? "").slice(0, 2).toLowerCase() as Lang
  return LANGS.includes(code) ? code : "en"
}

// The language chosen for the dashboard itself (profile settings), else the
// browser's.
const dashboardLang = () =>
  supported(
    document.cookie.match(/(?:^|; )lng=([^;]+)/)?.[1] ??
      window.localStorage.getItem("lng") ??
      window.navigator.language
  )

// Last value read, so that moving between pages does not flash another language.
let last: Lang | null = null

/** A merchant reads the store's language, the platform operator their own. */
export function useStoreLang(): Lang {
  const [lang, setLang] = useState<Lang>(() => last ?? dashboardLang())

  useEffect(() => {
    api("/admin/users/me")
      .then(async (me) => {
        if (!me.data.user?.metadata?.client_id) return dashboardLang()
        const { data } = await api("/admin/config")
        return supported(data.config?.defaultLanguage)
      })
      .then((value) => {
        last = value
        setLang(value)
      })
      .catch(() => {})
  }, [])

  return lang
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

const LOCALES = ["fr", "en", "de", "es", "pt"] as const

export function pageLocale(req: MedusaRequest): (typeof LOCALES)[number] {
  const chosen = LOCALES.find((l) => l === req.query?.lang)
  if (chosen) return chosen
  const wanted = String(req.headers["accept-language"] ?? "").slice(0, 2)
  return LOCALES.find((l) => l === wanted) ?? "en"
}

export function publicPage(res: MedusaResponse, status: number, title: string, body: string) {
  res.status(status)
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.setHeader("Referrer-Policy", "no-referrer")
  res.setHeader("Cache-Control", "no-store")
  res.send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#f8fafc;color:#111827;margin:0;padding:32px 16px}main{max-width:380px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:24px}h1{font-size:20px}label{display:block;font-size:14px;margin:16px 0 6px}input,button,a.b{box-sizing:border-box;width:100%;font-size:16px;padding:12px;border-radius:8px;border:1px solid #d1d5db}button,a.b{display:block;text-align:center;background:#111827;color:#fff;border:0;margin-top:16px;text-decoration:none;cursor:pointer}</style></head><body><main><h1>${title}</h1>${body}</main></body></html>`)
}

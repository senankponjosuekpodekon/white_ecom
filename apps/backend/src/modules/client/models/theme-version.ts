import { model } from "@medusajs/framework/utils"

// One row per theme revision of a store ("platform" for the unbound store).
const ThemeVersion = model.define("theme_version", {
  id: model.id().primaryKey(),
  owner_id: model.text(),
  locale: model.text(),
  status: model.enum(["draft", "published", "archived"]).default("draft"),
  sections: model.json(),
  note: model.text().nullable(),
  author: model.text().nullable(),
})

export default ThemeVersion

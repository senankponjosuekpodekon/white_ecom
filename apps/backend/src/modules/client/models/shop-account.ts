import { model } from "@medusajs/framework/utils"

// What a store keeps private: its payment accounts and its subscription. Kept
// apart from client.config, which merchants write and storefronts read.
const ShopAccount = model.define("shop_account", {
  id: model.id().primaryKey(),
  client_id: model.text().unique(),
  payments: model.json().nullable(),
  secrets: model.text().nullable(),
  billing: model.json().nullable(),
})

export default ShopAccount

import { MedusaService } from "@medusajs/framework/utils"
import Client from "./models/client"
import ShopAccount from "./models/shop-account"
import ThemeVersion from "./models/theme-version"

class ClientModuleService extends MedusaService({
  Client,
  ShopAccount,
  ThemeVersion,
}) {}

export default ClientModuleService

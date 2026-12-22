import { MedusaService } from "@medusajs/framework/utils"
import Client from "./models/client"
import ThemeVersion from "./models/theme-version"

class ClientModuleService extends MedusaService({
  Client,
  ThemeVersion,
}) {}

export default ClientModuleService

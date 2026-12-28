import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { CLIENT_MODULE } from "../../modules/client"
import type ClientModuleService from "../../modules/client/service"
import type { ClientRecord } from "../../utils/client-resolver"
import { matchesHost } from "../../utils/tenancy"

// GET /shop?host= : which store answers on this host. Only the publishable key
// is returned, which every visitor of that store receives anyway.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const host = String(req.query.host ?? "")
  const service = req.scope.resolve<ClientModuleService>(CLIENT_MODULE)
  const clients = (await service.listClients(
    { status: "active" },
    { take: null }
  )) as unknown as ClientRecord[]
  const client = host ? clients.find((c) => matchesHost(c, host)) : undefined

  if (!client?.publishable_key) {
    res.status(404).json({ message: "No store on this host" })
    return
  }
  res.json({ publishableKey: client.publishable_key })
}

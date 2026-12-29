import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createCustomersWorkflow,
  setAuthAppMetadataStep,
} from "@medusajs/medusa/core-flows"
import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  keyClient,
  scopedIdentifier,
  shopOfCustomer,
  unscopedIdentifier,
} from "../../../utils/buyer-accounts"

const linkAccountWorkflow = createWorkflow(
  "link-buyer-account",
  (input: { authIdentityId: string; customerId: string }) => {
    setAuthAppMetadataStep({
      authIdentityId: input.authIdentityId,
      actorType: "customer",
      value: input.customerId,
    })
    return new WorkflowResponse(void 0)
  }
)

// Replaces the core registration, which allows one account per e-mail for the
// whole platform.
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const authIdentityId = req.auth_context?.auth_identity_id
  if (req.auth_context?.actor_id || !authIdentityId) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Request already authenticated as a customer.")
  }
  const body = (req.validatedBody ?? req.body) as {
    email?: string
    first_name?: string
    last_name?: string
    phone?: string
    company_name?: string
  }
  const client = await keyClient(req)
  const auth = req.scope.resolve(Modules.AUTH) as any
  const identity = await auth.retrieveAuthIdentity(authIdentityId, {
    relations: ["provider_identities"],
  })
  const password = identity.provider_identities?.find((p: any) => p.provider === "emailpass")
  const email = body.email?.trim()
  // A password account can only be opened for the address it was made with.
  if (!email || (password && unscopedIdentifier(password.entity_id) !== email)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Invalid email")
  }
  if (client && password && password.entity_id !== scopedIdentifier(email, client.id)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Register from the store")
  }

  const customers = req.scope.resolve(Modules.CUSTOMER) as any
  const registered = await customers.listCustomers({ email, has_account: true }, { take: null })
  if ((registered as any[]).some((c) => shopOfCustomer(c) === (client?.id ?? null))) {
    throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "Customer with this email already has an account")
  }

  const { result } = await createCustomersWorkflow(req.scope).run({
    input: {
      customersData: [
        {
          email,
          first_name: body.first_name,
          last_name: body.last_name,
          phone: body.phone,
          company_name: body.company_name,
          has_account: true,
          metadata: client ? { shop_id: client.id } : null,
        },
      ],
    },
  })
  await linkAccountWorkflow(req.scope).run({
    input: { authIdentityId, customerId: result[0].id },
  })

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY) as any
  const { data } = await query.graph({
    entity: "customer",
    fields: ["id", "email", "first_name", "last_name", "phone", "company_name", "created_at"],
    filters: { id: result[0].id },
  })
  res.status(200).json({ customer: data[0] })
}

import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Medusa allows one account per e-mail. Buyer accounts are per store here, so
// the same rule applies inside each store.
export default async function buyerAccountsPerShop({ container }: { container: MedusaContainer }) {
  const db = container.resolve(ContainerRegistrationKeys.PG_CONNECTION) as any
  await db.transaction(async (trx: any) => {
    await trx.raw(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_customer_email_account_shop_unique"
       ON "customer" (email, has_account, (COALESCE(metadata->>'shop_id', '')))
       WHERE deleted_at IS NULL`
    )
    await trx.raw('DROP INDEX IF EXISTS "IDX_customer_email_has_account_unique"')
  })
}

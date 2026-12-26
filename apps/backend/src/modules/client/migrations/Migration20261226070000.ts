import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261226070000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "shop_account" ("id" text not null, "client_id" text not null, "payments" jsonb null, "secrets" text null, "billing" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "shop_account_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_shop_account_client_id_unique" ON "shop_account" ("client_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_shop_account_deleted_at" ON "shop_account" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "shop_account" cascade;`);
  }

}

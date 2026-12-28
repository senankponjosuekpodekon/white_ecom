import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261222102711 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "theme_version" ("id" text not null, "owner_id" text not null, "locale" text not null, "status" text check ("status" in ('draft', 'published', 'archived')) not null default 'draft', "sections" jsonb not null, "note" text null, "author" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "theme_version_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_theme_version_deleted_at" ON "theme_version" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "theme_version" cascade;`);
  }

}

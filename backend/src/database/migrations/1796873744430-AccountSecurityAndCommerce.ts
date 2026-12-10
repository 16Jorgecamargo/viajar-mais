import { MigrationInterface, QueryRunner } from "typeorm";

async function rebuildLoyaltyTransactionTypes(queryRunner: QueryRunner, from: string, to: string): Promise<void> {
    const [table] = await queryRunner.query(`SELECT "sql" FROM "sqlite_master" WHERE "type" = 'table' AND "name" = 'loyalty_transaction'`);
    const indexes: { sql: string }[] = await queryRunner.query(`SELECT "sql" FROM "sqlite_master" WHERE "type" = 'index' AND "tbl_name" = 'loyalty_transaction' AND "sql" IS NOT NULL`);
    const createSql = (table.sql as string)
        .replace(from, to)
        .replace('CREATE TABLE "loyalty_transaction"', 'CREATE TABLE "temporary_loyalty_transaction"');
    await queryRunner.query(createSql);
    await queryRunner.query(`INSERT INTO "temporary_loyalty_transaction" SELECT * FROM "loyalty_transaction"`);
    await queryRunner.query(`DROP TABLE "loyalty_transaction"`);
    await queryRunner.query(`ALTER TABLE "temporary_loyalty_transaction" RENAME TO "loyalty_transaction"`);
    for (const index of indexes) {
        await queryRunner.query(index.sql);
    }
}

const typesBefore = `"type" IN ('earn', 'redeem', 'reverse')`;
const typesAfter = `"type" IN ('earn', 'redeem', 'reverse', 'expire')`;


export class AccountSecurityAndCommerce1796873744430 implements MigrationInterface {
    name = 'AccountSecurityAndCommerce1796873744430'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "email_verification_code" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "code_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "attempts" integer NOT NULL DEFAULT (0), "consumed_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_email_verification_code_attempts" CHECK ("attempts" >= 0))`);
        await queryRunner.query(`CREATE INDEX "IDX_email_verification_code_user" ON "email_verification_code" ("user_id", "created_at") `);
        await queryRunner.query(`CREATE TABLE "saved_card" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "brand" varchar(20) NOT NULL, "last_digits" varchar(4) NOT NULL, "holder" varchar(80) NOT NULL, "exp_month" integer NOT NULL, "exp_year" integer NOT NULL, "nickname" varchar(40), "fingerprint" varchar(64) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_saved_card_expiry" CHECK ("exp_month" BETWEEN 1 AND 12 AND "exp_year" BETWEEN 2000 AND 2100), CONSTRAINT "CHK_saved_card_brand" CHECK ("brand" IN ('visa', 'mastercard', 'amex', 'elo', 'hipercard', 'other')))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_saved_card_fingerprint" ON "saved_card" ("user_id", "fingerprint") `);
        await queryRunner.query(`CREATE INDEX "IDX_saved_card_user" ON "saved_card" ("user_id") `);
        await queryRunner.query(`DROP INDEX "UQ_user_push_topic"`);
        await queryRunner.query(`DROP INDEX "UQ_user_email"`);
        await queryRunner.query(`CREATE TABLE "temporary_user" ("id" varchar PRIMARY KEY NOT NULL, "email" varchar(160) NOT NULL, "password_hash" varchar(100) NOT NULL, "name" varchar(120) NOT NULL, "phone" varchar(20), "status" varchar(20) NOT NULL DEFAULT ('active'), "push_topic" varchar(60) NOT NULL, "last_login_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "deleted_at" datetime, "email_verified_at" datetime, CONSTRAINT "CHK_user_status" CHECK (("status" IN ('active', 'suspended'))))`);
        await queryRunner.query(`INSERT INTO "temporary_user"("id", "email", "password_hash", "name", "phone", "status", "push_topic", "last_login_at", "created_at", "updated_at", "deleted_at") SELECT "id", "email", "password_hash", "name", "phone", "status", "push_topic", "last_login_at", "created_at", "updated_at", "deleted_at" FROM "user"`);
        await queryRunner.query(`DROP TABLE "user"`);
        await queryRunner.query(`ALTER TABLE "temporary_user" RENAME TO "user"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_user_push_topic" ON "user" ("push_topic") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_user_email" ON "user" ("email") `);
        await queryRunner.query(`DROP INDEX "IDX_coupon_user"`);
        await queryRunner.query(`DROP INDEX "UQ_coupon_code"`);
        await queryRunner.query(`CREATE TABLE "temporary_coupon" ("id" varchar PRIMARY KEY NOT NULL, "code" varchar(40) NOT NULL, "description" varchar(200) NOT NULL, "discount_type" varchar(20) NOT NULL, "discount_value" integer NOT NULL, "min_total_cents" integer NOT NULL DEFAULT (0), "valid_from" datetime, "valid_until" datetime, "max_uses" integer, "used_count" integer NOT NULL DEFAULT (0), "user_id" varchar(36), "active" boolean NOT NULL DEFAULT (1), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "max_uses_per_user" integer, CONSTRAINT "CHK_coupon_values" CHECK (("discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100) AND "min_total_cents" >= 0 AND "used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses"))), CONSTRAINT "CHK_coupon_discount_type" CHECK (("discount_type" IN ('percent', 'fixed'))), CONSTRAINT "FK_05e2d1d174be912392277fc095c" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_coupon"("id", "code", "description", "discount_type", "discount_value", "min_total_cents", "valid_from", "valid_until", "max_uses", "used_count", "user_id", "active", "created_at", "updated_at") SELECT "id", "code", "description", "discount_type", "discount_value", "min_total_cents", "valid_from", "valid_until", "max_uses", "used_count", "user_id", "active", "created_at", "updated_at" FROM "coupon"`);
        await queryRunner.query(`DROP TABLE "coupon"`);
        await queryRunner.query(`ALTER TABLE "temporary_coupon" RENAME TO "coupon"`);
        await queryRunner.query(`CREATE INDEX "IDX_coupon_user" ON "coupon" ("user_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_coupon_code" ON "coupon" ("code") `);
        await queryRunner.query(`CREATE TABLE "temporary_loyalty_account" ("user_id" varchar(36) PRIMARY KEY NOT NULL, "balance" integer NOT NULL DEFAULT (0), "lifetime_points" integer NOT NULL DEFAULT (0), "tier" varchar(20) NOT NULL DEFAULT ('semente'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "points_expire_at" datetime, CONSTRAINT "CHK_loyalty_account_points" CHECK (("balance" >= 0 AND "lifetime_points" >= 0)), CONSTRAINT "CHK_loyalty_account_tier" CHECK (("tier" IN ('semente', 'pinhao', 'araucaria'))), CONSTRAINT "FK_858ba0e33c4c8a8f257dcceb75e" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_loyalty_account"("user_id", "balance", "lifetime_points", "tier", "created_at", "updated_at") SELECT "user_id", "balance", "lifetime_points", "tier", "created_at", "updated_at" FROM "loyalty_account"`);
        await queryRunner.query(`DROP TABLE "loyalty_account"`);
        await queryRunner.query(`ALTER TABLE "temporary_loyalty_account" RENAME TO "loyalty_account"`);
        await queryRunner.query(`DROP INDEX "IDX_payment_transaction_reservation"`);
        await queryRunner.query(`DROP INDEX "UQ_payment_transaction_reference"`);
        await queryRunner.query(`CREATE TABLE "temporary_payment_transaction" ("id" varchar PRIMARY KEY NOT NULL, "reservation_id" varchar(36) NOT NULL, "type" varchar(20) NOT NULL, "method" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "amount_cents" integer NOT NULL, "reference" varchar(40) NOT NULL, "card_last_digits" varchar(4), "failure_reason" varchar(300), "processed_at" datetime NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "card_brand" varchar(20), CONSTRAINT "CHK_payment_transaction_amount" CHECK (("amount_cents" >= 0)), CONSTRAINT "CHK_payment_transaction_status" CHECK (("status" IN ('approved', 'declined', 'refunded'))), CONSTRAINT "CHK_payment_transaction_method" CHECK (("method" IN ('demo_card', 'demo_pix', 'demo_boleto'))), CONSTRAINT "CHK_payment_transaction_type" CHECK (("type" IN ('charge', 'refund'))), CONSTRAINT "FK_9575a0427ee31bf0355da9c8e13" FOREIGN KEY ("reservation_id") REFERENCES "reservation" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_payment_transaction"("id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at") SELECT "id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at" FROM "payment_transaction"`);
        await queryRunner.query(`DROP TABLE "payment_transaction"`);
        await queryRunner.query(`ALTER TABLE "temporary_payment_transaction" RENAME TO "payment_transaction"`);
        await queryRunner.query(`CREATE INDEX "IDX_payment_transaction_reservation" ON "payment_transaction" ("reservation_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_transaction_reference" ON "payment_transaction" ("reference") `);
        await queryRunner.query(`DROP INDEX "IDX_payment_transaction_reservation"`);
        await queryRunner.query(`DROP INDEX "UQ_payment_transaction_reference"`);
        await queryRunner.query(`CREATE TABLE "temporary_payment_transaction" ("id" varchar PRIMARY KEY NOT NULL, "reservation_id" varchar(36) NOT NULL, "type" varchar(20) NOT NULL, "method" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "amount_cents" integer NOT NULL, "reference" varchar(40) NOT NULL, "card_last_digits" varchar(4), "failure_reason" varchar(300), "processed_at" datetime NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "card_brand" varchar(20), CONSTRAINT "CHK_payment_transaction_amount" CHECK (("amount_cents" >= 0)), CONSTRAINT "CHK_payment_transaction_status" CHECK (("status" IN ('approved', 'declined', 'refunded'))), CONSTRAINT "CHK_payment_transaction_method" CHECK (("method" IN ('demo_card', 'demo_pix', 'demo_boleto'))), CONSTRAINT "CHK_payment_transaction_type" CHECK (("type" IN ('charge', 'refund'))), CONSTRAINT "CHK_payment_transaction_card_brand" CHECK ("card_brand" IS NULL OR "card_brand" IN ('visa', 'mastercard', 'amex', 'elo', 'hipercard', 'other')), CONSTRAINT "FK_9575a0427ee31bf0355da9c8e13" FOREIGN KEY ("reservation_id") REFERENCES "reservation" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_payment_transaction"("id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at", "card_brand") SELECT "id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at", "card_brand" FROM "payment_transaction"`);
        await queryRunner.query(`DROP TABLE "payment_transaction"`);
        await queryRunner.query(`ALTER TABLE "temporary_payment_transaction" RENAME TO "payment_transaction"`);
        await queryRunner.query(`CREATE INDEX "IDX_payment_transaction_reservation" ON "payment_transaction" ("reservation_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_transaction_reference" ON "payment_transaction" ("reference") `);
        await queryRunner.query(`DROP INDEX "IDX_email_verification_code_user"`);
        await queryRunner.query(`CREATE TABLE "temporary_email_verification_code" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "code_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "attempts" integer NOT NULL DEFAULT (0), "consumed_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_email_verification_code_attempts" CHECK ("attempts" >= 0), CONSTRAINT "FK_407501e57fa62e095e0cead8de5" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_email_verification_code"("id", "user_id", "code_hash", "expires_at", "attempts", "consumed_at", "created_at", "updated_at") SELECT "id", "user_id", "code_hash", "expires_at", "attempts", "consumed_at", "created_at", "updated_at" FROM "email_verification_code"`);
        await queryRunner.query(`DROP TABLE "email_verification_code"`);
        await queryRunner.query(`ALTER TABLE "temporary_email_verification_code" RENAME TO "email_verification_code"`);
        await queryRunner.query(`CREATE INDEX "IDX_email_verification_code_user" ON "email_verification_code" ("user_id", "created_at") `);
        await queryRunner.query(`DROP INDEX "UQ_saved_card_fingerprint"`);
        await queryRunner.query(`DROP INDEX "IDX_saved_card_user"`);
        await queryRunner.query(`CREATE TABLE "temporary_saved_card" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "brand" varchar(20) NOT NULL, "last_digits" varchar(4) NOT NULL, "holder" varchar(80) NOT NULL, "exp_month" integer NOT NULL, "exp_year" integer NOT NULL, "nickname" varchar(40), "fingerprint" varchar(64) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_saved_card_expiry" CHECK ("exp_month" BETWEEN 1 AND 12 AND "exp_year" BETWEEN 2000 AND 2100), CONSTRAINT "CHK_saved_card_brand" CHECK ("brand" IN ('visa', 'mastercard', 'amex', 'elo', 'hipercard', 'other')), CONSTRAINT "FK_78087f49a187b17e513ef7d45e4" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_saved_card"("id", "user_id", "brand", "last_digits", "holder", "exp_month", "exp_year", "nickname", "fingerprint", "created_at", "updated_at") SELECT "id", "user_id", "brand", "last_digits", "holder", "exp_month", "exp_year", "nickname", "fingerprint", "created_at", "updated_at" FROM "saved_card"`);
        await queryRunner.query(`DROP TABLE "saved_card"`);
        await queryRunner.query(`ALTER TABLE "temporary_saved_card" RENAME TO "saved_card"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_saved_card_fingerprint" ON "saved_card" ("user_id", "fingerprint") `);
        await queryRunner.query(`CREATE INDEX "IDX_saved_card_user" ON "saved_card" ("user_id") `);
        await rebuildLoyaltyTransactionTypes(queryRunner, typesBefore, typesAfter);
        await queryRunner.query(`UPDATE "user" SET "email_verified_at" = "created_at" WHERE "email_verified_at" IS NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "loyalty_transaction" WHERE "type" = 'expire'`);
        await rebuildLoyaltyTransactionTypes(queryRunner, typesAfter, typesBefore);
        await queryRunner.query(`DROP INDEX "IDX_saved_card_user"`);
        await queryRunner.query(`DROP INDEX "UQ_saved_card_fingerprint"`);
        await queryRunner.query(`ALTER TABLE "saved_card" RENAME TO "temporary_saved_card"`);
        await queryRunner.query(`CREATE TABLE "saved_card" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "brand" varchar(20) NOT NULL, "last_digits" varchar(4) NOT NULL, "holder" varchar(80) NOT NULL, "exp_month" integer NOT NULL, "exp_year" integer NOT NULL, "nickname" varchar(40), "fingerprint" varchar(64) NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_saved_card_expiry" CHECK ("exp_month" BETWEEN 1 AND 12 AND "exp_year" BETWEEN 2000 AND 2100), CONSTRAINT "CHK_saved_card_brand" CHECK ("brand" IN ('visa', 'mastercard', 'amex', 'elo', 'hipercard', 'other')))`);
        await queryRunner.query(`INSERT INTO "saved_card"("id", "user_id", "brand", "last_digits", "holder", "exp_month", "exp_year", "nickname", "fingerprint", "created_at", "updated_at") SELECT "id", "user_id", "brand", "last_digits", "holder", "exp_month", "exp_year", "nickname", "fingerprint", "created_at", "updated_at" FROM "temporary_saved_card"`);
        await queryRunner.query(`DROP TABLE "temporary_saved_card"`);
        await queryRunner.query(`CREATE INDEX "IDX_saved_card_user" ON "saved_card" ("user_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_saved_card_fingerprint" ON "saved_card" ("user_id", "fingerprint") `);
        await queryRunner.query(`DROP INDEX "IDX_email_verification_code_user"`);
        await queryRunner.query(`ALTER TABLE "email_verification_code" RENAME TO "temporary_email_verification_code"`);
        await queryRunner.query(`CREATE TABLE "email_verification_code" ("id" varchar PRIMARY KEY NOT NULL, "user_id" varchar(36) NOT NULL, "code_hash" varchar(64) NOT NULL, "expires_at" datetime NOT NULL, "attempts" integer NOT NULL DEFAULT (0), "consumed_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_email_verification_code_attempts" CHECK ("attempts" >= 0))`);
        await queryRunner.query(`INSERT INTO "email_verification_code"("id", "user_id", "code_hash", "expires_at", "attempts", "consumed_at", "created_at", "updated_at") SELECT "id", "user_id", "code_hash", "expires_at", "attempts", "consumed_at", "created_at", "updated_at" FROM "temporary_email_verification_code"`);
        await queryRunner.query(`DROP TABLE "temporary_email_verification_code"`);
        await queryRunner.query(`CREATE INDEX "IDX_email_verification_code_user" ON "email_verification_code" ("user_id", "created_at") `);
        await queryRunner.query(`DROP INDEX "UQ_payment_transaction_reference"`);
        await queryRunner.query(`DROP INDEX "IDX_payment_transaction_reservation"`);
        await queryRunner.query(`ALTER TABLE "payment_transaction" RENAME TO "temporary_payment_transaction"`);
        await queryRunner.query(`CREATE TABLE "payment_transaction" ("id" varchar PRIMARY KEY NOT NULL, "reservation_id" varchar(36) NOT NULL, "type" varchar(20) NOT NULL, "method" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "amount_cents" integer NOT NULL, "reference" varchar(40) NOT NULL, "card_last_digits" varchar(4), "failure_reason" varchar(300), "processed_at" datetime NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "card_brand" varchar(20), CONSTRAINT "CHK_payment_transaction_amount" CHECK (("amount_cents" >= 0)), CONSTRAINT "CHK_payment_transaction_status" CHECK (("status" IN ('approved', 'declined', 'refunded'))), CONSTRAINT "CHK_payment_transaction_method" CHECK (("method" IN ('demo_card', 'demo_pix', 'demo_boleto'))), CONSTRAINT "CHK_payment_transaction_type" CHECK (("type" IN ('charge', 'refund'))), CONSTRAINT "FK_9575a0427ee31bf0355da9c8e13" FOREIGN KEY ("reservation_id") REFERENCES "reservation" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "payment_transaction"("id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at", "card_brand") SELECT "id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at", "card_brand" FROM "temporary_payment_transaction"`);
        await queryRunner.query(`DROP TABLE "temporary_payment_transaction"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_transaction_reference" ON "payment_transaction" ("reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_payment_transaction_reservation" ON "payment_transaction" ("reservation_id") `);
        await queryRunner.query(`DROP INDEX "UQ_payment_transaction_reference"`);
        await queryRunner.query(`DROP INDEX "IDX_payment_transaction_reservation"`);
        await queryRunner.query(`ALTER TABLE "payment_transaction" RENAME TO "temporary_payment_transaction"`);
        await queryRunner.query(`CREATE TABLE "payment_transaction" ("id" varchar PRIMARY KEY NOT NULL, "reservation_id" varchar(36) NOT NULL, "type" varchar(20) NOT NULL, "method" varchar(20) NOT NULL, "status" varchar(20) NOT NULL, "amount_cents" integer NOT NULL, "reference" varchar(40) NOT NULL, "card_last_digits" varchar(4), "failure_reason" varchar(300), "processed_at" datetime NOT NULL, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_payment_transaction_amount" CHECK (("amount_cents" >= 0)), CONSTRAINT "CHK_payment_transaction_status" CHECK (("status" IN ('approved', 'declined', 'refunded'))), CONSTRAINT "CHK_payment_transaction_method" CHECK (("method" IN ('demo_card', 'demo_pix', 'demo_boleto'))), CONSTRAINT "CHK_payment_transaction_type" CHECK (("type" IN ('charge', 'refund'))), CONSTRAINT "FK_9575a0427ee31bf0355da9c8e13" FOREIGN KEY ("reservation_id") REFERENCES "reservation" ("id") ON DELETE RESTRICT ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "payment_transaction"("id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at") SELECT "id", "reservation_id", "type", "method", "status", "amount_cents", "reference", "card_last_digits", "failure_reason", "processed_at", "created_at", "updated_at" FROM "temporary_payment_transaction"`);
        await queryRunner.query(`DROP TABLE "temporary_payment_transaction"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_payment_transaction_reference" ON "payment_transaction" ("reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_payment_transaction_reservation" ON "payment_transaction" ("reservation_id") `);
        await queryRunner.query(`ALTER TABLE "loyalty_account" RENAME TO "temporary_loyalty_account"`);
        await queryRunner.query(`CREATE TABLE "loyalty_account" ("user_id" varchar(36) PRIMARY KEY NOT NULL, "balance" integer NOT NULL DEFAULT (0), "lifetime_points" integer NOT NULL DEFAULT (0), "tier" varchar(20) NOT NULL DEFAULT ('semente'), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_loyalty_account_points" CHECK (("balance" >= 0 AND "lifetime_points" >= 0)), CONSTRAINT "CHK_loyalty_account_tier" CHECK (("tier" IN ('semente', 'pinhao', 'araucaria'))), CONSTRAINT "FK_858ba0e33c4c8a8f257dcceb75e" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "loyalty_account"("user_id", "balance", "lifetime_points", "tier", "created_at", "updated_at") SELECT "user_id", "balance", "lifetime_points", "tier", "created_at", "updated_at" FROM "temporary_loyalty_account"`);
        await queryRunner.query(`DROP TABLE "temporary_loyalty_account"`);
        await queryRunner.query(`DROP INDEX "UQ_coupon_code"`);
        await queryRunner.query(`DROP INDEX "IDX_coupon_user"`);
        await queryRunner.query(`ALTER TABLE "coupon" RENAME TO "temporary_coupon"`);
        await queryRunner.query(`CREATE TABLE "coupon" ("id" varchar PRIMARY KEY NOT NULL, "code" varchar(40) NOT NULL, "description" varchar(200) NOT NULL, "discount_type" varchar(20) NOT NULL, "discount_value" integer NOT NULL, "min_total_cents" integer NOT NULL DEFAULT (0), "valid_from" datetime, "valid_until" datetime, "max_uses" integer, "used_count" integer NOT NULL DEFAULT (0), "user_id" varchar(36), "active" boolean NOT NULL DEFAULT (1), "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "CHK_coupon_values" CHECK (("discount_value" > 0 AND ("discount_type" <> 'percent' OR "discount_value" <= 100) AND "min_total_cents" >= 0 AND "used_count" >= 0 AND ("max_uses" IS NULL OR "used_count" <= "max_uses"))), CONSTRAINT "CHK_coupon_discount_type" CHECK (("discount_type" IN ('percent', 'fixed'))), CONSTRAINT "FK_05e2d1d174be912392277fc095c" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "coupon"("id", "code", "description", "discount_type", "discount_value", "min_total_cents", "valid_from", "valid_until", "max_uses", "used_count", "user_id", "active", "created_at", "updated_at") SELECT "id", "code", "description", "discount_type", "discount_value", "min_total_cents", "valid_from", "valid_until", "max_uses", "used_count", "user_id", "active", "created_at", "updated_at" FROM "temporary_coupon"`);
        await queryRunner.query(`DROP TABLE "temporary_coupon"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_coupon_code" ON "coupon" ("code") `);
        await queryRunner.query(`CREATE INDEX "IDX_coupon_user" ON "coupon" ("user_id") `);
        await queryRunner.query(`DROP INDEX "UQ_user_email"`);
        await queryRunner.query(`DROP INDEX "UQ_user_push_topic"`);
        await queryRunner.query(`ALTER TABLE "user" RENAME TO "temporary_user"`);
        await queryRunner.query(`CREATE TABLE "user" ("id" varchar PRIMARY KEY NOT NULL, "email" varchar(160) NOT NULL, "password_hash" varchar(100) NOT NULL, "name" varchar(120) NOT NULL, "phone" varchar(20), "status" varchar(20) NOT NULL DEFAULT ('active'), "push_topic" varchar(60) NOT NULL, "last_login_at" datetime, "created_at" datetime NOT NULL DEFAULT (datetime('now')), "updated_at" datetime NOT NULL DEFAULT (datetime('now')), "deleted_at" datetime, CONSTRAINT "CHK_user_status" CHECK (("status" IN ('active', 'suspended'))))`);
        await queryRunner.query(`INSERT INTO "user"("id", "email", "password_hash", "name", "phone", "status", "push_topic", "last_login_at", "created_at", "updated_at", "deleted_at") SELECT "id", "email", "password_hash", "name", "phone", "status", "push_topic", "last_login_at", "created_at", "updated_at", "deleted_at" FROM "temporary_user"`);
        await queryRunner.query(`DROP TABLE "temporary_user"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_user_email" ON "user" ("email") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_user_push_topic" ON "user" ("push_topic") `);
        await queryRunner.query(`DROP INDEX "IDX_saved_card_user"`);
        await queryRunner.query(`DROP INDEX "UQ_saved_card_fingerprint"`);
        await queryRunner.query(`DROP TABLE "saved_card"`);
        await queryRunner.query(`DROP INDEX "IDX_email_verification_code_user"`);
        await queryRunner.query(`DROP TABLE "email_verification_code"`);
    }

}

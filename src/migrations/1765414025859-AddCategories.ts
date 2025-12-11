import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCategories1765414025859 implements MigrationInterface {
    name = 'AddCategories1765414025859'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "category" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "transactionType" text NOT NULL DEFAULT ('EXPENSE'), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "userId" integer)`);
        await queryRunner.query(`CREATE TABLE "temporary_transaction" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "amount" decimal(10,2) NOT NULL, "description" text, "type" text NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "sourceAccountId" integer, "destinationAccountId" integer, "userId" integer, "categoryId" integer, CONSTRAINT "FK_605baeb040ff0fae995404cea37" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_6e328d7823e68db7cb5ac7abc67" FOREIGN KEY ("destinationAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_c83ba3ecd15481a4bae9a09f76b" FOREIGN KEY ("sourceAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_transaction"("id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId") SELECT "id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId" FROM "transaction"`);
        await queryRunner.query(`DROP TABLE "transaction"`);
        await queryRunner.query(`ALTER TABLE "temporary_transaction" RENAME TO "transaction"`);
        await queryRunner.query(`CREATE TABLE "temporary_category" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "transactionType" text NOT NULL DEFAULT ('EXPENSE'), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "userId" integer, CONSTRAINT "FK_32b856438dffdc269fa84434d9f" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_category"("id", "title", "transactionType", "createdAt", "updatedAt", "userId") SELECT "id", "title", "transactionType", "createdAt", "updatedAt", "userId" FROM "category"`);
        await queryRunner.query(`DROP TABLE "category"`);
        await queryRunner.query(`ALTER TABLE "temporary_category" RENAME TO "category"`);
        await queryRunner.query(`CREATE TABLE "temporary_transaction" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "amount" decimal(10,2) NOT NULL, "description" text, "type" text NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "sourceAccountId" integer, "destinationAccountId" integer, "userId" integer, "categoryId" integer, CONSTRAINT "FK_605baeb040ff0fae995404cea37" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_6e328d7823e68db7cb5ac7abc67" FOREIGN KEY ("destinationAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_c83ba3ecd15481a4bae9a09f76b" FOREIGN KEY ("sourceAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_d3951864751c5812e70d033978d" FOREIGN KEY ("categoryId") REFERENCES "category" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_transaction"("id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId", "categoryId") SELECT "id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId", "categoryId" FROM "transaction"`);
        await queryRunner.query(`DROP TABLE "transaction"`);
        await queryRunner.query(`ALTER TABLE "temporary_transaction" RENAME TO "transaction"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "transaction" RENAME TO "temporary_transaction"`);
        await queryRunner.query(`CREATE TABLE "transaction" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "amount" decimal(10,2) NOT NULL, "description" text, "type" text NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "sourceAccountId" integer, "destinationAccountId" integer, "userId" integer, "categoryId" integer, CONSTRAINT "FK_605baeb040ff0fae995404cea37" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_6e328d7823e68db7cb5ac7abc67" FOREIGN KEY ("destinationAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_c83ba3ecd15481a4bae9a09f76b" FOREIGN KEY ("sourceAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "transaction"("id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId", "categoryId") SELECT "id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId", "categoryId" FROM "temporary_transaction"`);
        await queryRunner.query(`DROP TABLE "temporary_transaction"`);
        await queryRunner.query(`ALTER TABLE "category" RENAME TO "temporary_category"`);
        await queryRunner.query(`CREATE TABLE "category" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "transactionType" text NOT NULL DEFAULT ('EXPENSE'), "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "userId" integer)`);
        await queryRunner.query(`INSERT INTO "category"("id", "title", "transactionType", "createdAt", "updatedAt", "userId") SELECT "id", "title", "transactionType", "createdAt", "updatedAt", "userId" FROM "temporary_category"`);
        await queryRunner.query(`DROP TABLE "temporary_category"`);
        await queryRunner.query(`ALTER TABLE "transaction" RENAME TO "temporary_transaction"`);
        await queryRunner.query(`CREATE TABLE "transaction" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "amount" decimal(10,2) NOT NULL, "description" text, "type" text NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "sourceAccountId" integer, "destinationAccountId" integer, "userId" integer, CONSTRAINT "FK_605baeb040ff0fae995404cea37" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_6e328d7823e68db7cb5ac7abc67" FOREIGN KEY ("destinationAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION, CONSTRAINT "FK_c83ba3ecd15481a4bae9a09f76b" FOREIGN KEY ("sourceAccountId") REFERENCES "account" ("id") ON DELETE NO ACTION ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "transaction"("id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId") SELECT "id", "amount", "description", "type", "createdAt", "sourceAccountId", "destinationAccountId", "userId" FROM "temporary_transaction"`);
        await queryRunner.query(`DROP TABLE "temporary_transaction"`);
        await queryRunner.query(`DROP TABLE "category"`);
    }

}

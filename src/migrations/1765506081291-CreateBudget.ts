import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBudget1765506081291 implements MigrationInterface {
    name = 'CreateBudget1765506081291'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "budget" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "year" integer NOT NULL, "month" integer NOT NULL, "amount" integer NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "categoryId" integer, "userId" integer)`);
        await queryRunner.query(`CREATE INDEX "IDX_19cf10abf34100070c49e8ee35" ON "budget" ("userId", "year", "month") `);
        await queryRunner.query(`DROP INDEX "IDX_19cf10abf34100070c49e8ee35"`);
        await queryRunner.query(`CREATE TABLE "temporary_budget" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "year" integer NOT NULL, "month" integer NOT NULL, "amount" integer NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "categoryId" integer, "userId" integer, CONSTRAINT "FK_4aeadf37446801c8f4d2d26441b" FOREIGN KEY ("categoryId") REFERENCES "category" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_8ed65c868c97a5fb471d85efb01" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_budget"("id", "year", "month", "amount", "createdAt", "updatedAt", "categoryId", "userId") SELECT "id", "year", "month", "amount", "createdAt", "updatedAt", "categoryId", "userId" FROM "budget"`);
        await queryRunner.query(`DROP TABLE "budget"`);
        await queryRunner.query(`ALTER TABLE "temporary_budget" RENAME TO "budget"`);
        await queryRunner.query(`CREATE INDEX "IDX_19cf10abf34100070c49e8ee35" ON "budget" ("userId", "year", "month") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "IDX_19cf10abf34100070c49e8ee35"`);
        await queryRunner.query(`ALTER TABLE "budget" RENAME TO "temporary_budget"`);
        await queryRunner.query(`CREATE TABLE "budget" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "year" integer NOT NULL, "month" integer NOT NULL, "amount" integer NOT NULL, "createdAt" datetime NOT NULL DEFAULT (datetime('now')), "updatedAt" datetime NOT NULL DEFAULT (datetime('now')), "categoryId" integer, "userId" integer)`);
        await queryRunner.query(`INSERT INTO "budget"("id", "year", "month", "amount", "createdAt", "updatedAt", "categoryId", "userId") SELECT "id", "year", "month", "amount", "createdAt", "updatedAt", "categoryId", "userId" FROM "temporary_budget"`);
        await queryRunner.query(`DROP TABLE "temporary_budget"`);
        await queryRunner.query(`CREATE INDEX "IDX_19cf10abf34100070c49e8ee35" ON "budget" ("userId", "year", "month") `);
        await queryRunner.query(`DROP INDEX "IDX_19cf10abf34100070c49e8ee35"`);
        await queryRunner.query(`DROP TABLE "budget"`);
    }

}

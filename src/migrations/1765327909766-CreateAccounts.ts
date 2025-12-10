import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAccounts1765327909766 implements MigrationInterface {
    name = 'CreateAccounts1765327909766'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "account" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "currency" varchar NOT NULL DEFAULT ('UAH'), "balance" decimal(10,2) NOT NULL DEFAULT (0), "userId" integer)`);
        await queryRunner.query(`CREATE TABLE "temporary_account" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "currency" varchar NOT NULL DEFAULT ('UAH'), "balance" decimal(10,2) NOT NULL DEFAULT (0), "userId" integer, CONSTRAINT "FK_60328bf27019ff5498c4b977421" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION)`);
        await queryRunner.query(`INSERT INTO "temporary_account"("id", "title", "currency", "balance", "userId") SELECT "id", "title", "currency", "balance", "userId" FROM "account"`);
        await queryRunner.query(`DROP TABLE "account"`);
        await queryRunner.query(`ALTER TABLE "temporary_account" RENAME TO "account"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "account" RENAME TO "temporary_account"`);
        await queryRunner.query(`CREATE TABLE "account" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "currency" varchar NOT NULL DEFAULT ('UAH'), "balance" decimal(10,2) NOT NULL DEFAULT (0), "userId" integer)`);
        await queryRunner.query(`INSERT INTO "account"("id", "title", "currency", "balance", "userId") SELECT "id", "title", "currency", "balance", "userId" FROM "temporary_account"`);
        await queryRunner.query(`DROP TABLE "temporary_account"`);
        await queryRunner.query(`DROP TABLE "account"`);
    }

}

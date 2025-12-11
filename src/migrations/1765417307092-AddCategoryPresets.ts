import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCategoryPresets1765417307092 implements MigrationInterface {
    name = 'AddCategoryPresets1765417307092'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "category_preset" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "title" varchar NOT NULL, "transactionType" text NOT NULL DEFAULT ('EXPENSE'))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "category_preset"`);
    }

}

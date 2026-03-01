import { MigrationInterface, QueryRunner } from 'typeorm';

export class Raffles1730000000003 implements MigrationInterface {
  name = 'Raffles1730000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "raffles" (
        "id" SERIAL NOT NULL,
        "drawAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "participants" jsonb NOT NULL DEFAULT '[]',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_raffles" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "raffles"`);
  }
}

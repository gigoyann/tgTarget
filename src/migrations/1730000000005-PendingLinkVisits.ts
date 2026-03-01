import { MigrationInterface, QueryRunner } from 'typeorm';

export class PendingLinkVisits1730000000005 implements MigrationInterface {
  name = 'PendingLinkVisits1730000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN "pendingLinkVisits" jsonb
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN "pendingLinkVisits"
    `);
  }
}

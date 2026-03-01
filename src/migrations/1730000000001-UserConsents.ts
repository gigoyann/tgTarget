import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserConsents1730000000001 implements MigrationInterface {
  name = 'UserConsents1730000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      ADD COLUMN "policyAcceptedAt" TIMESTAMP WITH TIME ZONE,
      ADD COLUMN "broadcastConsentAt" TIMESTAMP WITH TIME ZONE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "users"
      DROP COLUMN "policyAcceptedAt",
      DROP COLUMN "broadcastConsentAt"
    `);
  }
}

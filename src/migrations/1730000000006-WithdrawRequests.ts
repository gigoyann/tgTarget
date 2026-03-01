import { MigrationInterface, QueryRunner } from 'typeorm';

export class WithdrawRequests1730000000006 implements MigrationInterface {
  name = 'WithdrawRequests1730000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "withdraw_requests" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "amount" decimal(12,2) NOT NULL,
        "wallet" varchar(512),
        "status" varchar(32) NOT NULL DEFAULT 'pending',
        "processedAt" TIMESTAMP,
        "processedByAdminId" integer,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_withdraw_requests" PRIMARY KEY ("id"),
        CONSTRAINT "FK_withdraw_requests_userId" FOREIGN KEY ("userId")
          REFERENCES "users"("id"),
        CONSTRAINT "FK_withdraw_requests_processedByAdminId" FOREIGN KEY ("processedByAdminId")
          REFERENCES "users"("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_withdraw_requests_userId" ON "withdraw_requests" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_withdraw_requests_status" ON "withdraw_requests" ("status")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_withdraw_requests_status"`);
    await queryRunner.query(`DROP INDEX "IDX_withdraw_requests_userId"`);
    await queryRunner.query(`DROP TABLE "withdraw_requests"`);
  }
}

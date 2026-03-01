import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1730000000000 implements MigrationInterface {
  name = 'InitialSchema1730000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."tasks_type_enum" AS ENUM(
        'view_channel',
        'subscribe',
        'click_link'
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "telegramId" varchar(64) NOT NULL,
        "username" varchar(255),
        "firstName" varchar(255),
        "balance" decimal(12,2) NOT NULL DEFAULT 0,
        "completedTasks" jsonb NOT NULL DEFAULT '[]',
        "referralCode" varchar(32) NOT NULL,
        "referredById" integer,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_users_telegramId" UNIQUE ("telegramId"),
        CONSTRAINT "UQ_users_referralCode" UNIQUE ("referralCode"),
        CONSTRAINT "PK_users" PRIMARY KEY ("id"),
        CONSTRAINT "FK_users_referredById" FOREIGN KEY ("referredById")
          REFERENCES "users"("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "tasks" (
        "id" SERIAL NOT NULL,
        "type" "public"."tasks_type_enum" NOT NULL,
        "link" varchar(2048) NOT NULL,
        "reward" decimal(10,2) NOT NULL,
        "completionCount" integer NOT NULL DEFAULT 0,
        "completionLimit" integer,
        "isActive" boolean NOT NULL DEFAULT true,
        "title" varchar(512),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tasks" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "tasks"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."tasks_type_enum"`);
  }
}

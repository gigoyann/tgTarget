import { MigrationInterface, QueryRunner } from 'typeorm';

export class Gifts1730000000004 implements MigrationInterface {
  name = 'Gifts1730000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "gifts" (
        "id" SERIAL NOT NULL,
        "name" varchar(255) NOT NULL,
        "priceStars" decimal(12,2) NOT NULL,
        "description" text,
        "imageUrl" varchar(2048),
        "isActive" boolean NOT NULL DEFAULT true,
        "sortOrder" integer NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_gifts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "gift_orders" (
        "id" SERIAL NOT NULL,
        "userId" integer NOT NULL,
        "giftId" integer NOT NULL,
        "status" varchar(16) NOT NULL DEFAULT 'pending',
        "recipientTelegramId" varchar(64),
        "sentAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_gift_orders" PRIMARY KEY ("id"),
        CONSTRAINT "FK_gift_orders_userId" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_gift_orders_giftId" FOREIGN KEY ("giftId") REFERENCES "gifts"("id") ON DELETE CASCADE
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "gift_orders"`);
    await queryRunner.query(`DROP TABLE "gifts"`);
  }
}

import { MigrationInterface, QueryRunner } from 'typeorm';

export class Posts1730000000002 implements MigrationInterface {
  name = 'Posts1730000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "posts" (
        "id" SERIAL NOT NULL,
        "title" varchar(512) NOT NULL,
        "excerpt" text NOT NULL,
        "imageUrl" varchar(2048) NOT NULL,
        "badge" varchar(32) NOT NULL DEFAULT 'Новость',
        "isPublished" boolean NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_posts" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "posts"`);
  }
}

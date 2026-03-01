import { DataSource, DataSourceOptions } from 'typeorm';

// Для CLI (migration:generate, migration:run) загружаем .env вручную
import { config } from 'dotenv';
config();

export function typeOrmConfig(): DataSourceOptions {
  return {
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'tg_target',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    migrations: [__dirname + '/../migrations/*{.ts,.js}'],
    synchronize: false,
    logging: process.env.NODE_ENV === 'development',
  };
}

const dataSource = new DataSource(typeOrmConfig());
export default dataSource;

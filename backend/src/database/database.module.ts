import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfigService } from '../config/app-config.service';
import { buildDataSourceOptions } from './database-options';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) =>
        buildDataSourceOptions({
          DATABASE_PATH: config.get('DATABASE_PATH'),
          DATABASE_MIGRATIONS_RUN: config.get('DATABASE_MIGRATIONS_RUN'),
          DATABASE_LOGGING: config.get('DATABASE_LOGGING'),
        }),
    }),
  ],
})
export class DatabaseModule {}

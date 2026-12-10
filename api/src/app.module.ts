import { Module } from '@nestjs/common';
import { DbModule } from './db/db.module.js';
import { SeasonsModule } from './seasons/seasons.module.js';

// Root module: just wires the feature modules together.
@Module({
  imports: [DbModule, SeasonsModule],
})
export class AppModule {}

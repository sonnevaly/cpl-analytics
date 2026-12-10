import { Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { SeasonsService } from './seasons.service.js';

// A controller maps URLs to methods. A "pipe" checks/converts input before it reaches the
// method: ParseIntPipe turns "15" into 15 and answers 400 Bad Request for "abc".
//
//   GET /seasons                         → list of seasons
//   GET /seasons/15/standings            → league table
//   GET /seasons/15/results?limit=20&offset=0
@Controller('seasons')
export class SeasonsController {
  constructor(private readonly seasons: SeasonsService) {}

  @Get()
  list() {
    return this.seasons.list();
  }

  @Get(':id/standings')
  standings(@Param('id', ParseIntPipe) id: number) {
    return this.seasons.standings(id);
  }

  @Get(':id/results')
  results(
    @Param('id', ParseIntPipe) id: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
  ) {
    // Clamp so nobody can ask for a million rows at once.
    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const safeOffset = Math.max(offset, 0);
    return this.seasons.results(id, safeLimit, safeOffset);
  }
}

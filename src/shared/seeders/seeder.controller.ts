/* eslint-disable prettier/prettier */
import { Controller, Get } from '@nestjs/common';
import { SeederService } from './seeder.service';
import { ApiTags } from '@nestjs/swagger';

@Controller('seeder')
@ApiTags('seeder')
export class SeederController {
 constructor(private readonly seederService: SeederService) {}
 @Get('run')
 async run() {
  this.seederService.run();
 }
}

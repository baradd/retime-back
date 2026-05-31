import { ApiProperty } from "@nestjs/swagger";
import { IsString } from "class-validator";

export class UserGeneralReportDto {
    @IsString()
    @ApiProperty()
    dateFrom: string;
   
    @IsString()
    @ApiProperty()
    dateTo: string;
}
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

/**
 * One raw CSV row, parsed client-side (papaparse, header:true). Every cell is an
 * optional string — the service interprets/validates and reports per-row errors,
 * so a single malformed row never fails the whole batch.
 */
export class ImportQuestionRowDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() format?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() category?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() level?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() part?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() hizb?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() quarter?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() surah?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() text_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() text_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option1_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option1_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option2_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option2_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option3_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option3_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option4_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option4_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option5_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option5_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option6_ar?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() option6_en?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() correct?: string;
}

export class BulkImportQuestionsDto {
  @ApiProperty({ type: [ImportQuestionRowDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(2000)
  @ValidateNested({ each: true })
  @Type(() => ImportQuestionRowDto)
  items!: ImportQuestionRowDto[];
}

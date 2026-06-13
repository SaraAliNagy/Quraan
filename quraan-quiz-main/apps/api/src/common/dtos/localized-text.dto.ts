import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LocalizedTextDto {
  @ApiProperty({ description: 'Arabic text value' })
  @IsString()
  @IsNotEmpty()
  ar!: string;

  @ApiProperty({ description: 'English text value' })
  @IsString()
  @IsNotEmpty()
  en!: string;
}

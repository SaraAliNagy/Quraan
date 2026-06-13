import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class UpdateCapabilityDto {
  @ApiPropertyOptional({ description: 'Capability name', minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ description: 'Capability description', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({
    description: 'Capability slug (module.action format)',
    example: 'users.read',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(super|[a-z]+(?:-[a-z]+)*(?:\.[a-z]+(?:-[a-z]+)*)+)$/)
  slug?: string;
}

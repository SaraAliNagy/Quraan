import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class UpdateUserAddressDto {
  @ApiPropertyOptional({ description: 'City' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @ApiPropertyOptional({ description: 'District' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  district?: string;

  @ApiPropertyOptional({ description: 'Street' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  street?: string;

  @ApiPropertyOptional({ description: 'Building' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  building?: string;

  @ApiPropertyOptional({ description: 'Floor' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  floor?: string;

  @ApiPropertyOptional({ description: 'Apartment' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  apartment?: string;

  @ApiPropertyOptional({ description: 'Landmark' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  landmark?: string;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ description: 'User full name', minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({
    description: 'Phone number in E.164 format',
    example: '+201234567890',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone?: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'Role ID' })
  @IsOptional()
  @IsMongoId()
  roleId?: string;

  @ApiPropertyOptional({ description: 'Is user account active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ type: UpdateUserAddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpdateUserAddressDto)
  address?: UpdateUserAddressDto;
}

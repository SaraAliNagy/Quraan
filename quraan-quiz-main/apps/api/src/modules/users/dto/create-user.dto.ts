import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateUserAddressDto {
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

export class CreateUserDto {
  @ApiProperty({ description: 'User full name', minLength: 2, maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiProperty({
    description: 'Phone number in E.164 format',
    example: '+201234567890',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\+[1-9]\d{7,14}$/)
  phone?: string;

  @ApiProperty({ description: 'Email address' })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ description: 'Raw password — min 6 chars, at least one letter and one number', minLength: 6 })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/, { message: 'Password must be at least 6 characters and contain at least one letter and one number.' })
  password!: string;

  @ApiProperty({ description: 'Role ID' })
  @IsMongoId()
  roleId!: string;

  @ApiPropertyOptional({ type: CreateUserAddressDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateUserAddressDto)
  address?: CreateUserAddressDto;
}

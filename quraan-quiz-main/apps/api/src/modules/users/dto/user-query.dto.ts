import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { BaseQueryOptionsDto } from '@/common';

export class UserQueryDto extends BaseQueryOptionsDto {
  @IsString()
  @IsOptional()
  roleId?: string;

  @IsOptional()
  @Type(() => String)
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return undefined;
  })
  @IsBoolean()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  country?: string;
}

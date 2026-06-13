import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class AdminResetPasswordDto {
  @ApiProperty({ description: 'New password — min 6 chars, at least one letter and one number', minLength: 6 })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  @Matches(/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/, {
    message: 'Password must be at least 6 characters and contain at least one letter and one number.',
  })
  newPassword!: string;
}

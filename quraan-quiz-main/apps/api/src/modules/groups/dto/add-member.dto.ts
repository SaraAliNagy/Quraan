import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class AddMemberDto {
  @ApiProperty({
    description: 'Email address or phone number of an existing user to add.',
    example: 'user@example.com',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  identifier!: string;
}

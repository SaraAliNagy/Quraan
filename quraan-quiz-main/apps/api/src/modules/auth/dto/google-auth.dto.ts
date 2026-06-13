import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class GoogleAuthDto {
  @ApiProperty({
    description: 'Google OAuth2 access token obtained from the Sign-In popup',
    example: 'ya29.a0AfH6SM...',
  })
  @IsString()
  @IsNotEmpty()
  accessToken!: string;
}

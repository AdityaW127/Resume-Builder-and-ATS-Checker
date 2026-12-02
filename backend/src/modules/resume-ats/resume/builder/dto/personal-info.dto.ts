import { IsEmail, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class PersonalInfoDto {
  @IsOptional() @IsString() @MaxLength(150)
  fullName?: string;

  @IsOptional() @IsEmail() @MaxLength(150)
  email?: string;

  @IsOptional() @IsString() @MaxLength(30)
  phone?: string;

  @IsOptional() @IsString() @MaxLength(150)
  location?: string;

  @IsOptional() @IsUrl() @MaxLength(300)
  linkedinUrl?: string;

  @IsOptional() @IsUrl() @MaxLength(300)
  githubUrl?: string;

  @IsOptional() @IsString() @MaxLength(3000)
  summary?: string;
}

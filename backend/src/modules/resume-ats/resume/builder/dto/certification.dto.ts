import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsDate, IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateCertificationDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsOptional() @IsString() @MaxLength(200)
  issuer?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  issueDate?: Date;

  @IsOptional() @IsUrl() @MaxLength(300)
  credentialUrl?: string;
}

export class UpdateCertificationDto extends PartialType(CreateCertificationDto) {}

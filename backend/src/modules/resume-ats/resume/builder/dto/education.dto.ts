import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsDate, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateEducationDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  institution: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  degree: string;

  @IsOptional() @IsString() @MaxLength(200)
  field?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  startDate?: Date;

  @IsOptional() @Type(() => Date) @IsDate()
  endDate?: Date;

  @IsOptional() @IsString() @MaxLength(5000)
  description?: string;
}

export class UpdateEducationDto extends PartialType(CreateEducationDto) {}

import { PartialType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateExperienceDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  company: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  position: string;

  @IsOptional() @IsString() @MaxLength(200)
  location?: string;

  @IsOptional() @Type(() => Date) @IsDate()
  startDate?: Date;

  @IsOptional() @Type(() => Date) @IsDate()
  endDate?: Date;

  @IsOptional() @IsBoolean()
  isCurrent?: boolean;

  @IsOptional() @IsString() @MaxLength(5000)
  description?: string;
}

export class UpdateExperienceDto extends PartialType(CreateExperienceDto) {}

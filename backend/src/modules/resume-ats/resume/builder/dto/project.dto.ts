import { PartialType } from '@nestjs/mapped-types';
import { IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateProjectDto {
  @IsString() @IsNotEmpty() @MaxLength(200)
  name: string;

  @IsOptional() @IsString() @MaxLength(5000)
  description?: string;

  /** Comma-separated, e.g. "NestJS, PostgreSQL, React" */
  @IsOptional() @IsString() @MaxLength(500)
  technologies?: string;

  @IsOptional() @IsUrl() @MaxLength(300)
  projectUrl?: string;
}

export class UpdateProjectDto extends PartialType(CreateProjectDto) {}

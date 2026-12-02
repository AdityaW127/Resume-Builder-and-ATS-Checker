import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ExportResumeDto {
  /** Optional override; defaults to the resume's selected template. */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  templateId?: string;
}

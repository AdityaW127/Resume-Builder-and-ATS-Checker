import { Transform } from 'class-transformer';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CheckUploadDto {
  /** id returned by POST /ats/resumes/upload */
  @IsUUID()
  fileId: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(50, { message: 'jobDescription must be at least 50 characters' })
  @MaxLength(20000)
  jobDescription: string;
}

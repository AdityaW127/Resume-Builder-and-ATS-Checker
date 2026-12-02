import { PartialType } from '@nestjs/mapped-types';
import { ResumeStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { CreateResumeDto } from './create-resume.dto';

export class UpdateResumeDto extends PartialType(CreateResumeDto) {
  @IsOptional()
  @IsEnum(ResumeStatus)
  status?: ResumeStatus;
}

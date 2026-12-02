import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PersonalInfoDto } from './personal-info.dto';

export class CreateResumeDto extends PersonalInfoDto {
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  templateId?: string;
}

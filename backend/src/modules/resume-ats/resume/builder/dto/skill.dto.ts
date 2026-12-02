import { PartialType } from '@nestjs/mapped-types';
import { SkillType } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSkillDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  skillName: string;

  @IsOptional() @IsEnum(SkillType)
  skillType?: SkillType;
}

export class UpdateSkillDto extends PartialType(CreateSkillDto) {}

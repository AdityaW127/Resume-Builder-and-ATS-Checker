import { Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../core/auth/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import type { AuthUser } from '../../../core/auth/jwt.strategy';
import { ResumeSectionsService } from './builder/resume-sections.service';
import { ReorderDto } from './builder/dto/reorder.dto';
import { CreateEducationDto, UpdateEducationDto } from './builder/dto/education.dto';
import { CreateExperienceDto, UpdateExperienceDto } from './builder/dto/experience.dto';
import { CreateProjectDto, UpdateProjectDto } from './builder/dto/project.dto';
import { CreateSkillDto, UpdateSkillDto } from './builder/dto/skill.dto';
import { CreateCertificationDto, UpdateCertificationDto } from './builder/dto/certification.dto';

/**
 * POST   /resumes/:id/<section>              add an entry
 * PATCH  /resumes/:id/<section>/reorder      body: { ids: [...] }  (declared BEFORE :entryId on purpose)
 * PATCH  /resumes/:id/<section>/:entryId     update an entry
 * DELETE /resumes/:id/<section>/:entryId     remove an entry
 */
@UseGuards(JwtAuthGuard)
@Controller('resumes/:id')
export class ResumeSectionsController {
  constructor(private readonly sections: ResumeSectionsService) {}


  // -- education --
  @Post('education')
  addEducation(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateEducationDto) {
    return this.sections.add(user.userId, id, 'education', dto);
  }

  @Patch('education/reorder')
  reorderEducation(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.sections.reorder(user.userId, id, 'education', dto.ids);
  }

  @Patch('education/:entryId')
  updateEducation(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateEducationDto,
  ) {
    return this.sections.update(user.userId, id, 'education', entryId, dto);
  }

  @Delete('education/:entryId')
  removeEducation(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.sections.remove(user.userId, id, 'education', entryId);
  }

  // -- experience --
  @Post('experience')
  addExperience(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateExperienceDto) {
    return this.sections.add(user.userId, id, 'experience', dto);
  }

  @Patch('experience/reorder')
  reorderExperience(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.sections.reorder(user.userId, id, 'experience', dto.ids);
  }

  @Patch('experience/:entryId')
  updateExperience(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateExperienceDto,
  ) {
    return this.sections.update(user.userId, id, 'experience', entryId, dto);
  }

  @Delete('experience/:entryId')
  removeExperience(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.sections.remove(user.userId, id, 'experience', entryId);
  }

  // -- projects --
  @Post('projects')
  addProjects(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateProjectDto) {
    return this.sections.add(user.userId, id, 'projects', dto);
  }

  @Patch('projects/reorder')
  reorderProjects(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.sections.reorder(user.userId, id, 'projects', dto.ids);
  }

  @Patch('projects/:entryId')
  updateProjects(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.sections.update(user.userId, id, 'projects', entryId, dto);
  }

  @Delete('projects/:entryId')
  removeProjects(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.sections.remove(user.userId, id, 'projects', entryId);
  }

  // -- skills --
  @Post('skills')
  addSkills(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateSkillDto) {
    return this.sections.add(user.userId, id, 'skills', dto);
  }

  @Patch('skills/reorder')
  reorderSkills(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.sections.reorder(user.userId, id, 'skills', dto.ids);
  }

  @Patch('skills/:entryId')
  updateSkills(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateSkillDto,
  ) {
    return this.sections.update(user.userId, id, 'skills', entryId, dto);
  }

  @Delete('skills/:entryId')
  removeSkills(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.sections.remove(user.userId, id, 'skills', entryId);
  }

  // -- certifications --
  @Post('certifications')
  addCertifications(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateCertificationDto) {
    return this.sections.add(user.userId, id, 'certifications', dto);
  }

  @Patch('certifications/reorder')
  reorderCertifications(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReorderDto) {
    return this.sections.reorder(user.userId, id, 'certifications', dto.ids);
  }

  @Patch('certifications/:entryId')
  updateCertifications(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateCertificationDto,
  ) {
    return this.sections.update(user.userId, id, 'certifications', entryId, dto);
  }

  @Delete('certifications/:entryId')
  removeCertifications(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
  ) {
    return this.sections.remove(user.userId, id, 'certifications', entryId);
  }
}

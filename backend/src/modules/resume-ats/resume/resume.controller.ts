import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../core/auth/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import type { AuthUser } from '../../../core/auth/jwt.strategy';
import { ResumeService } from './resume.service';
import { CreateResumeDto } from './builder/dto/create-resume.dto';
import { UpdateResumeDto } from './builder/dto/update-resume.dto';
import { ExportResumeDto } from './export/dto/export-resume.dto';

@UseGuards(JwtAuthGuard)
@Controller('resumes')
export class ResumeController {
  constructor(private readonly resumes: ResumeService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateResumeDto) {
    return this.resumes.create(user.userId, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.resumes.list(user.userId);
  }

  /** Declared before ':id' so "templates" is not parsed as a resume id. */
  @Get('templates')
  templates() {
    return this.resumes.listTemplates();
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.get(user.userId, id);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateResumeDto) {
    return this.resumes.update(user.userId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.remove(user.userId, id);
  }

  @Get(':id/versions')
  listVersions(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.listVersions(user.userId, id);
  }

  @Post(':id/versions')
  createVersion(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.resumes.createVersion(user.userId, id);
  }

  @Post(':id/export')
  @HttpCode(200)
  async export(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ExportResumeDto) {
    const { buffer, filename } = await this.resumes.export(user.userId, id, dto?.templateId);
    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
    });
  }
}

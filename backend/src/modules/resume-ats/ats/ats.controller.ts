import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../../core/auth/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import type { AuthUser } from '../../../core/auth/jwt.strategy';
import { AtsService } from './ats.service';
import type { IncomingFile } from './parser/file-validator';
import { CheckResumeDto } from './reports/dto/check-resume.dto';
import { CheckUploadDto } from './reports/dto/check-upload.dto';
import { AtsReportService } from './reports/ats-report.service';

// Multer's hard ceiling is generous on purpose: the real 5 MB rule is enforced in validateUpload()
// so oversized files get a controlled 422 instead of a generic 413.
const UPLOAD_HARD_LIMIT = 20 * 1024 * 1024;

@UseGuards(JwtAuthGuard)
@Controller('ats')
export class AtsController {
  constructor(
    private readonly ats: AtsService,
    private readonly reports: AtsReportService,
  ) {}

  @Post('resumes/upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: UPLOAD_HARD_LIMIT, files: 1 } }))
  upload(@CurrentUser() user: AuthUser, @UploadedFile() file: IncomingFile) {
    return this.ats.upload(user.userId, file);
  }

  @Post('check')
  check(@CurrentUser() user: AuthUser, @Body() dto: CheckUploadDto) {
    return this.ats.checkUpload(user.userId, dto);
  }

  @Post('check/resume/:resumeId')
  checkResume(
    @CurrentUser() user: AuthUser,
    @Param('resumeId', ParseUUIDPipe) resumeId: string,
    @Body() dto: CheckResumeDto,
  ) {
    return this.ats.checkResume(user.userId, resumeId, dto);
  }

  @Get('reports')
  list(@CurrentUser() user: AuthUser, @Query('resumeId', new ParseUUIDPipe({ optional: true })) resumeId?: string) {
    return this.reports.list(user.userId, resumeId);
  }

  @Get('reports/:id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reports.get(user.userId, id);
  }

  @Delete('reports/:id')
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.reports.remove(user.userId, id);
  }
}

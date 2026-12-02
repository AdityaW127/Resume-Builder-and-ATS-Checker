import { Module } from '@nestjs/common';
import { ResumeModule } from './resume/resume.module';
import { AtsModule } from './ats/ats.module';

@Module({ imports: [ResumeModule, AtsModule] })
export class ResumeAtsModule {}

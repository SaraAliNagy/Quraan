import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponseDto } from '@/common';
import { SYSTEM_CAPABILITIES } from '@/common/constants/iam.constant';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { BulkImportQuestionsDto } from './dto/bulk-import-questions.dto';
import { CreateQuestionDto } from './dto/create-question.dto';
import { QuestionQueryDto } from './dto/question-query.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { QuestionsService } from './questions.service';

@ApiTags('Questions')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  @Capabilities(
    SYSTEM_CAPABILITIES.QUESTIONS_LIST,
    SYSTEM_CAPABILITIES.QUESTIONS_READ,
  )
  @ApiOperation({ summary: 'List questions' })
  @ApiResponse({ status: 200, description: 'Questions retrieved successfully' })
  findAll(@Query() query: QuestionQueryDto) {
    return this.questionsService.findAll(query);
  }

  @Get('export')
  @Capabilities(
    SYSTEM_CAPABILITIES.QUESTIONS_LIST,
    SYSTEM_CAPABILITIES.QUESTIONS_READ,
  )
  @ApiOperation({ summary: 'Export questions as CSV (honors the same filters)' })
  @ApiResponse({ status: 200, description: 'CSV file' })
  async export(
    @Query() query: QuestionQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const csv = await this.questionsService.exportCsv(query);
    const filename = `questions-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  }

  @Get(':id')
  @Capabilities(SYSTEM_CAPABILITIES.QUESTIONS_READ)
  @ApiOperation({ summary: 'Get question by ID' })
  @ApiResponse({ status: 200, description: 'Question retrieved successfully' })
  async findOne(@Param('id') id: string) {
    const question = await this.questionsService.findOne(id);
    return BaseResponseDto.success(question, 'questions.get.success');
  }

  @Post()
  @Capabilities('questions.create')
  @ApiOperation({ summary: 'Create question' })
  @ApiResponse({ status: 201, description: 'Question created successfully' })
  async create(@Body() dto: CreateQuestionDto) {
    const question = await this.questionsService.create(dto);
    return BaseResponseDto.success(question, 'questions.create.success');
  }

  @Post('bulk-import')
  @Capabilities('questions.create')
  @ApiOperation({ summary: 'Bulk-create questions from parsed CSV rows' })
  @ApiResponse({ status: 201, description: 'Bulk import processed' })
  async bulkImport(@Body() dto: BulkImportQuestionsDto) {
    const result = await this.questionsService.bulkImport(dto.items);
    return BaseResponseDto.success(result, 'questions.create.success');
  }

  @Patch(':id')
  @Capabilities('questions.update')
  @ApiOperation({ summary: 'Update question' })
  @ApiResponse({ status: 200, description: 'Question updated successfully' })
  async update(@Param('id') id: string, @Body() dto: UpdateQuestionDto) {
    const question = await this.questionsService.update(id, dto);
    return BaseResponseDto.success(question, 'questions.update.success');
  }

  @Delete(':id')
  @Capabilities('questions.delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete question' })
  @ApiResponse({ status: 200, description: 'Question deleted successfully' })
  async remove(@Param('id') id: string) {
    const question = await this.questionsService.remove(id);
    return BaseResponseDto.success(question, 'questions.delete.success');
  }

  @Post(':id/restore')
  @Capabilities('questions.restore')
  @ApiOperation({ summary: 'Restore question' })
  @ApiResponse({ status: 200, description: 'Question restored successfully' })
  async restore(@Param('id') id: string) {
    const question = await this.questionsService.restore(id);
    return BaseResponseDto.success(question, 'questions.restore.success');
  }
}

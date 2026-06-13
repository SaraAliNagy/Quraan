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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BaseResponseDto } from '@/common';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { Public } from '@/modules/auth/decorators/public.decorator';
import { CreateQuestionTypeDto } from './dto/create-question-type.dto';
import { QuestionTypeQueryDto } from './dto/question-type-query.dto';
import { UpdateQuestionTypeDto } from './dto/update-question-type.dto';
import { QuestionTypesService } from './question-types.service';

@ApiTags('Question Types')
@ApiBearerAuth('JWT-auth')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('question-types')
export class QuestionTypesController {
  constructor(private readonly questionTypesService: QuestionTypesService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'List question types (public).',
    description:
      'Public endpoint exposing question type labels consumed by the quiz filter UI. Returns only bilingual labels — no sensitive data.',
  })
  @ApiResponse({
    status: 200,
    description: 'Question types retrieved successfully',
  })
  findAll(@Query() query: QuestionTypeQueryDto) {
    return this.questionTypesService.findAll(query);
  }

  @Get(':id')
  @Capabilities('question-types.read')
  @ApiOperation({ summary: 'Get question type by ID' })
  @ApiResponse({
    status: 200,
    description: 'Question type retrieved successfully',
  })
  async findOne(@Param('id') id: string) {
    const questionType = await this.questionTypesService.findOne(id);
    return BaseResponseDto.success(questionType, 'questionTypes.get.success');
  }

  @Post()
  @Capabilities('question-types.create')
  @ApiOperation({ summary: 'Create question type' })
  @ApiResponse({
    status: 201,
    description: 'Question type created successfully',
  })
  async create(@Body() dto: CreateQuestionTypeDto) {
    const questionType = await this.questionTypesService.create(dto);
    return BaseResponseDto.success(
      questionType,
      'questionTypes.create.success',
    );
  }

  @Patch(':id')
  @Capabilities('question-types.update')
  @ApiOperation({ summary: 'Update question type' })
  @ApiResponse({
    status: 200,
    description: 'Question type updated successfully',
  })
  async update(@Param('id') id: string, @Body() dto: UpdateQuestionTypeDto) {
    const questionType = await this.questionTypesService.update(id, dto);
    return BaseResponseDto.success(
      questionType,
      'questionTypes.update.success',
    );
  }

  @Delete(':id')
  @Capabilities('question-types.delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete question type' })
  @ApiResponse({
    status: 200,
    description: 'Question type deleted successfully',
  })
  async remove(@Param('id') id: string) {
    const questionType = await this.questionTypesService.remove(id);
    return BaseResponseDto.success(
      questionType,
      'questionTypes.delete.success',
    );
  }
}

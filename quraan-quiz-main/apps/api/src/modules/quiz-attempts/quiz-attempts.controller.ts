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
  Req,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { BaseResponseDto, PaginatedResponseDto } from '@/common';
import { SYSTEM_CAPABILITIES } from '@/common/constants/iam.constant';
import { Capabilities } from '@/modules/auth/decorators/capabilities.decorator';
import { Public } from '@/modules/auth/decorators/public.decorator';
import { AuthenticatedRequest, MaybeAuthenticatedRequest } from '@/modules/auth/interfaces/authenticated-request.interface';
import { QuizAttemptsService } from './quiz-attempts.service';
import { StartQuizAttemptDto } from './dto/start-quiz-attempt.dto';
import { QuizFiltersDto } from './dto/quiz-filters.dto';
import { SaveQuizAnswersDto } from './dto/save-quiz-answers.dto';
import { SubmitWithRegistrationDto } from './dto/submit-with-registration.dto';
import { SubmitWithLoginDto } from './dto/submit-with-login.dto';
import {
  AdminQuizAttemptQueryDto,
  MyQuizAttemptQueryDto,
} from './dto/quiz-attempt-query.dto';

const COOKIE_NAME = 'qz_attempt';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

@ApiTags('Quiz Attempts')
@ApiHeader({
  name: 'x-language',
  required: false,
  description: 'Preferred response language. Supported values: en, ar. Defaults to en.',
})
@Controller('quiz-attempts')
export class QuizAttemptsController {
  constructor(
    private readonly attemptsService: QuizAttemptsService,
    private readonly configService: ConfigService,
  ) {}

  // ─── Public endpoints (anonymous + bearer) ───────────────────────────

  @Get('preview-count')
  @Public()
  @ApiOperation({
    summary: 'Preview how many questions match the given filters.',
    description: 'Used by the filter-selection UI to show a live count.',
  })
  @ApiResponse({ status: 200, description: 'Match count returned.' })
  async previewCount(@Query() filters: QuizFiltersDto) {
    console.log("req filters: ", filters);
    const count = await this.attemptsService.previewCount(filters);
    return BaseResponseDto.success({ count }, 'quizAttempts.previewCount.success');
  }

  @Post()
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Start a new quiz attempt.' })
  @ApiResponse({ status: 201, description: 'Attempt created.' })
  @ApiResponse({ status: 422, description: 'No questions match the supplied filters.' })
  async start(
    @Body() dto: StartQuizAttemptDto,
    @Req() req: MaybeAuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userId = req.user?.sub;
    const result = await this.attemptsService.start(dto.filters, { userId });

    if (result.anonymousSessionId) {
      this.setAnonymousCookie(res, result.attempt.id, result.anonymousSessionId);
    }

    return BaseResponseDto.success(
      { attempt: result.attempt, partial: result.partial },
      'quizAttempts.start.success',
    );
  }

  @Get('resume')
  @Public()
  @ApiOperation({
    summary: 'Look up an in-progress attempt for the current viewer.',
    description: 'Returns the attempt the user/anonymous session can resume, or null.',
  })
  @ApiResponse({ status: 200, description: 'Resume candidate (may be null).' })
  async resume(@Req() req: MaybeAuthenticatedRequest) {
    const ctx = this.viewerContext(req);
    const attempt = await this.attemptsService.findResume(ctx);
    return BaseResponseDto.success({ attempt }, 'quizAttempts.resume.success');
  }

  @Get('mine')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List my submitted quizzes.' })
  @ApiResponse({ status: 200, description: 'Paginated submission history.' })
  async listMine(
    @Query() query: MyQuizAttemptQueryDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const result = await this.attemptsService.listMine(req.user.sub, query);
    return PaginatedResponseDto.paginated(
      result.items,
      result.total,
      result.page,
      result.pageSize,
      'quizAttempts.listMine.success',
    );
  }

  @Get('mine/:id')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get one of my submitted quizzes (with breakdown).' })
  @ApiResponse({ status: 200, description: 'Submission detail.' })
  async getMineDetail(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    const attempt = await this.attemptsService.getMineDetail(id, req.user.sub);
    return BaseResponseDto.success(attempt, 'quizAttempts.getMine.success');
  }

  @Get('admin')
  @ApiBearerAuth('JWT-auth')
  @Capabilities(SYSTEM_CAPABILITIES.SUBMISSIONS_READ)
  @ApiOperation({ summary: 'List all submissions (admin).' })
  @ApiResponse({ status: 200, description: 'Paginated submissions.' })
  async listAdmin(@Query() query: AdminQuizAttemptQueryDto) {
    const result = await this.attemptsService.listForAdmin(query);
    return PaginatedResponseDto.paginated(
      result.items,
      result.total,
      result.page,
      result.pageSize,
      'quizAttempts.listAdmin.success',
    );
  }

  @Get('admin/:id')
  @ApiBearerAuth('JWT-auth')
  @Capabilities(SYSTEM_CAPABILITIES.SUBMISSIONS_READ)
  @ApiOperation({ summary: 'Get a submission detail (admin).' })
  @ApiResponse({ status: 200, description: 'Submission detail.' })
  async getAdminDetail(@Param('id') id: string) {
    const attempt = await this.attemptsService.getAdminDetail(id);
    return BaseResponseDto.success(attempt, 'quizAttempts.getAdmin.success');
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Hydrate an attempt by id (in-progress or submitted).' })
  @ApiResponse({ status: 200, description: 'Attempt payload.' })
  async getById(@Param('id') id: string, @Req() req: MaybeAuthenticatedRequest) {
    const ctx = this.viewerContext(req);
    const attempt = await this.attemptsService.getForTaking(id, ctx);
    return BaseResponseDto.success(attempt, 'quizAttempts.get.success');
  }

  @Patch(':id/answers')
  @Public()
  @ApiOperation({ summary: 'Save partial answers for an in-progress attempt.' })
  @ApiResponse({ status: 200, description: 'Answers saved.' })
  async saveAnswers(
    @Param('id') id: string,
    @Body() dto: SaveQuizAnswersDto,
    @Req() req: MaybeAuthenticatedRequest,
  ) {
    const ctx = this.viewerContext(req);
    const attempt = await this.attemptsService.saveAnswers(id, dto.answers ?? {}, ctx);
    return BaseResponseDto.success(attempt, 'quizAttempts.saveAnswers.success');
  }

  @Post(':id/submit')
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Submit a logged-in user attempt and grade.' })
  @ApiResponse({ status: 200, description: 'Submission recorded.' })
  @HttpCode(HttpStatus.OK)
  async submit(
    @Param('id') id: string,
    @Body() dto: SaveQuizAnswersDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const attempt = await this.attemptsService.submit(id, dto.answers, {
      userId: req.user.sub,
    });
    return BaseResponseDto.success(attempt, 'quizAttempts.submit.success');
  }

  @Post(':id/submit-anonymous')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit an anonymous attempt using the session cookie.' })
  @ApiResponse({ status: 200, description: 'Submission recorded; no user account created.' })
  async submitAnonymous(
    @Param('id') id: string,
    @Body() dto: SaveQuizAnswersDto,
    @Req() req: MaybeAuthenticatedRequest,
  ) {
    const anonymousSessionId = this.readAnonymousCookieAny(req);
    const attempt = await this.attemptsService.submitAnonymous(id, dto.answers, anonymousSessionId);
    return BaseResponseDto.success(attempt, 'quizAttempts.submit.success');
  }

  @Post(':id/submit-with-registration')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit an anonymous attempt and register the user atomically.',
  })
  @ApiResponse({ status: 200, description: 'Submission + auth tokens.' })
  async submitWithRegistration(
    @Param('id') id: string,
    @Body() dto: SubmitWithRegistrationDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookie = this.readAnonymousCookie(req, id);
    const result = await this.attemptsService.submitWithRegistration(
      id,
      dto,
      cookie,
      { ipAddress: req.ip, userAgent: req.get('user-agent') ?? undefined },
    );

    this.clearAnonymousCookie(res);
    return BaseResponseDto.success(result, 'quizAttempts.submit.success');
  }

  @Post(':id/submit-with-login')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit an anonymous attempt by logging into an existing account.',
  })
  @ApiResponse({ status: 200, description: 'Submission + auth tokens.' })
  async submitWithLogin(
    @Param('id') id: string,
    @Body() dto: SubmitWithLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookie = this.readAnonymousCookie(req, id);
    const result = await this.attemptsService.submitWithLogin(
      id,
      dto,
      cookie,
      { ipAddress: req.ip, userAgent: req.get('user-agent') ?? undefined },
    );

    this.clearAnonymousCookie(res);
    return BaseResponseDto.success(result, 'quizAttempts.submit.success');
  }

  @Delete(':id')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Abandon an in-progress attempt.' })
  @ApiResponse({ status: 200, description: 'Attempt deleted.' })
  async abandon(
    @Param('id') id: string,
    @Req() req: MaybeAuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ctx = this.viewerContext(req);
    await this.attemptsService.abandon(id, ctx);
    this.clearAnonymousCookie(res);
    return BaseResponseDto.success(null, 'quizAttempts.abandon.success');
  }

  // ─── Cookie helpers ──────────────────────────────────────────────────

  private viewerContext(req: MaybeAuthenticatedRequest): {
    userId?: string;
    anonymousSessionId?: string;
  } {
    if (req.user?.sub) {
      return { userId: req.user.sub };
    }
    const sessionId = this.readAnonymousCookieAny(req);
    return { anonymousSessionId: sessionId };
  }

  /**
   * The cookie carries `<attemptId>:<sessionId>`. Parse and verify the attempt id matches.
   * Returns the session id when valid, otherwise undefined.
   */
  private readAnonymousCookie(req: Request, expectedAttemptId: string): string | undefined {
    const raw = req.signedCookies?.[COOKIE_NAME];
    if (typeof raw !== 'string') {
      return undefined;
    }
    const sep = raw.indexOf(':');
    if (sep === -1) return undefined;
    const attemptId = raw.slice(0, sep);
    const sessionId = raw.slice(sep + 1);
    if (attemptId !== expectedAttemptId) return undefined;
    return sessionId || undefined;
  }

  private readAnonymousCookieAny(req: Request): string | undefined {
    const raw = req.signedCookies?.[COOKIE_NAME];
    if (typeof raw !== 'string') return undefined;
    const sep = raw.indexOf(':');
    if (sep === -1) return undefined;
    const sessionId = raw.slice(sep + 1);
    return sessionId || undefined;
  }

  private setAnonymousCookie(res: Response, attemptId: string, sessionId: string): void {
    const isProd = this.configService.get<string>('app.env') === 'production';
    res.cookie(COOKIE_NAME, `${attemptId}:${sessionId}`, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      signed: true,
      maxAge: COOKIE_MAX_AGE_MS,
      path: '/',
    });
  }

  private clearAnonymousCookie(res: Response): void {
    const isProd = this.configService.get<string>('app.env') === 'production';
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      signed: true,
      path: '/',
    });
  }
}

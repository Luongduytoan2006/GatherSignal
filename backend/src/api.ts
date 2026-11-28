import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Community } from './community';
import { discover } from './search';
import { verifyDevnet } from './devnet';
import { bindWallet, challengeWallet } from './wallet';

const demoIds = new Set(['member', 'friend', 'builder', 'host', 'admin']);
function fields(body: unknown, ...allowed: string[]): Record<string, unknown> {
  if (body === undefined) return {};
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).some((k) => !allowed.includes(k))
  )
    throw new BadRequestException('Dữ liệu có trường không được hỗ trợ.');
  return body as Record<string, unknown>;
}
function token(req: Request) {
  return /(?:^|;\s*)gs_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1] || '';
}
@Controller()
export class Api {
  constructor(private readonly community: Community) {}
  private actor(req: Request, role?: string) {
    const person = this.community.repo.session(token(req));
    if (!person) throw new UnauthorizedException('Hãy chọn tài khoản demo để tiếp tục.');
    if (role && person.role !== role)
      throw new ForbiddenException('Tài khoản không có quyền thực hiện thao tác này.');
    return person;
  }
  @Get('health') health() {
    return { ok: true };
  }
  @Get('state') state(@Req() req: Request) {
    return this.community.state(this.community.repo.session(token(req)));
  }
  @Post('auth/demo')
  @HttpCode(200)
  login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { persona } = fields(body, 'persona');
    if (process.env.NODE_ENV === 'production' || process.env.GS_DEMO_LOGIN === 'off')
      throw new ForbiddenException('Đăng nhập demo đã tắt.');
    if (typeof persona !== 'string' || !demoIds.has(persona))
      throw new BadRequestException('Persona không hợp lệ.');
    const p = this.community.repo.person(persona)!;
    this.community.repo.revoke(token(req));
    res.cookie('gs_session', this.community.repo.newSession(p.id), {
      httpOnly: true,
      sameSite: 'strict',
      path: '/api',
      maxAge: 8 * 3600_000,
    });
    return this.community.state(p);
  }
  @Post('auth/logout')
  @HttpCode(200)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.community.repo.revoke(token(req));
    res.clearCookie('gs_session', { path: '/api' });
    return this.community.state();
  }
  @Post('events/:id/register')
  @HttpCode(200)
  register(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = this.actor(req),
      { name, email } = fields(body, 'name', 'email');
    if (email !== undefined && (typeof email !== 'string' || email.trim().toLowerCase() !== p.email))
      throw new ForbiddenException('Email phải khớp hồ sơ đang đăng nhập.');
    if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 160))
      throw new BadRequestException('Tên đăng ký không hợp lệ.');
    return this.community.form(id, p);
  }
  @Post('events/:id/cancel')
  @HttpCode(200)
  cancel(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = this.actor(req);
    fields(body);
    return this.community.form(id, p, true);
  }
  @Get('events/:id/samples')
  samples(@Req() req: Request, @Param('id') id: string) {
    this.actor(req, 'host');
    this.community.eventScope(id);
    return this.community.samples();
  }
  @Post('events/:id/preview')
  @HttpCode(200)
  preview(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = this.actor(req, 'host');
    this.community.eventScope(id);
    return this.community.luma(fields(body, 'csv').csv, false, p);
  }
  @Post('events/:id/import')
  @HttpCode(200)
  importCsv(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = this.actor(req, 'host');
    this.community.eventScope(id);
    return this.community.luma(fields(body, 'csv').csv, true, p);
  }
  @Post('admin/grant')
  @HttpCode(200)
  grant(@Req() req: Request, @Body() body: unknown) {
    const p = this.actor(req, 'admin'),
      { personId, reason } = fields(body, 'personId', 'reason');
    if (typeof personId !== 'string') throw new BadRequestException('Thiếu hồ sơ cần xét.');
    if (
      reason !== undefined &&
      (typeof reason !== 'string' ||
        !reason.trim() ||
        reason.trim().length > 400 ||
        /[\x00-\x1f\x7f]|[^\s@]+@[^\s@]+\.[^\s@]+/.test(reason))
    )
      throw new BadRequestException(
        'Lý do công khai cần từ 1–400 ký tự, không chứa email hoặc ký tự điều khiển.',
      );
    this.community.promote(personId, p.id, typeof reason === 'string' ? reason.trim() : undefined);
    return this.community.state(p);
  }
  @Post('admin/verify')
  @HttpCode(200)
  async verify(@Req() req: Request, @Body() body: unknown) {
    const p = this.actor(req, 'admin'),
      { personId, proofAddress } = fields(body, 'personId', 'proofAddress');
    if (
      personId !== 'builder' ||
      typeof proofAddress !== 'string' ||
      !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(proofAddress)
    )
      throw new BadRequestException('Cần hồ sơ builder và địa chỉ chứng nhận SAS hợp lệ.');
    const boundWallet = this.community.repo.wallet(personId);
    if (!boundWallet)
      throw new UnprocessableEntityException(
        'Builder cần ký xác minh ví cá nhân trước khi xét chứng nhận SAS.',
      );
    try {
      await verifyDevnet(personId, proofAddress, boundWallet);
    } catch (error) {
      throw new UnprocessableEntityException(
        error instanceof Error ? error.message : 'Chưa xác minh được chứng nhận devnet.',
      );
    }
    this.community.promote(personId, p.id, undefined, proofAddress);
    return this.community.state(p);
  }
  @Post('wallet/challenge')
  @HttpCode(200)
  challenge(@Req() req: Request, @Body() body: unknown) {
    const p = this.actor(req, 'member');
    return challengeWallet(this.community.repo, p, token(req), fields(body, 'walletAddress').walletAddress);
  }
  @Post('wallet/verify')
  @HttpCode(200)
  bind(@Req() req: Request, @Body() body: unknown) {
    const p = this.actor(req, 'member'),
      { walletAddress, signature } = fields(body, 'walletAddress', 'signature');
    bindWallet(this.community.repo, p, token(req), walletAddress, signature);
    return this.community.state(p);
  }
  @Post('search')
  @HttpCode(200)
  search(@Body() body: unknown) {
    return discover(fields(body, 'query').query, this.community.state());
  }
}

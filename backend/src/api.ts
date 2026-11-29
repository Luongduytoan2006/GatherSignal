import {
  BadRequestException,
  Body,
  Controller,
  ConflictException,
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
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Community } from './community';
import { validEmail, type Person, type Store } from './database';
import { discover } from './search';
import { verifyDevnet } from './devnet';
import { passportChain } from './passport';
import { bindWallet, challengeWallet } from './wallet';

const demoIds = new Set(['member', 'friend', 'builder', 'host', 'admin']);
const passwordHash = promisify(scrypt);
function credentials(email: unknown, password: unknown) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!validEmail(normalized) || /[\x00-\x1f\x7f]/.test(normalized))
    throw new BadRequestException('Địa chỉ email không hợp lệ.');
  if (typeof password !== 'string' || password.length < 8 || password.length > 128)
    throw new BadRequestException('Mật khẩu cần từ 8 đến 128 ký tự.');
  return { email: normalized, password };
}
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
  private async actor(req: Request, role?: string) {
    const person = await this.community.repo.session(token(req));
    if (!person) throw new UnauthorizedException('Hãy đăng nhập để tiếp tục.');
    if (role && person.role !== role)
      throw new ForbiddenException('Tài khoản không có quyền thực hiện thao tác này.');
    return person;
  }
  @Get('health') health() {
    return { ok: true };
  }
  @Get('passport-demo')
  async passportDemo() {
    const chain = await passportChain();
    return chain.readPassport();
  }
  private async verifiedPassport(req: Request, body: unknown) {
    const person = await this.actor(req, 'member');
    if (person.id !== 'builder') throw new ForbiddenException('Chứng nhận mẫu này thuộc về tài khoản builder.');
    fields(body);
    try {
      const chain = await passportChain();
      const proof = await chain.readPassport();
      await chain.verifyPassport(proof);
      return { person, proof };
    } catch {
      throw new UnprocessableEntityException('CLB B không xác minh được chứng nhận mô phỏng.');
    }
  }
  @Post('passport-demo/verify')
  @HttpCode(200)
  async verifyPassport(@Req() req: Request, @Body() body: unknown) {
    const { proof } = await this.verifiedPassport(req, body);
    return { verified: true, network: proof.network, rank: proof.rank };
  }
  @Post('passport-demo/register')
  @HttpCode(200)
  async registerWithPassport(@Req() req: Request, @Body() body: unknown) {
    const { person, proof } = await this.verifiedPassport(req, body);
    return this.community.form('b', person, false, proof);
  }
  @Get('state') async state(@Req() req: Request) {
    return this.community.state(await this.community.repo.session(token(req)));
  }
  @Post('auth/demo')
  @HttpCode(200)
  demo(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { persona } = fields(body, 'persona');
    if (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || process.env.GS_DEMO_LOGIN === 'off')
      throw new ForbiddenException('Đăng nhập demo đã tắt.');
    if (typeof persona !== 'string' || !demoIds.has(persona))
      throw new BadRequestException('Persona không hợp lệ.');
    return this.startSession(req, res, async (tx) => (await tx.person(persona))!);
  }
  @Post('auth/signup')
  @HttpCode(200)
  async signup(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const input = fields(body, 'name', 'email', 'password', 'publicProfile');
    const { email, password } = credentials(input.email, input.password);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > 160 || /[\x00-\x1f\x7f]/.test(name))
      throw new BadRequestException('Tên đăng ký không hợp lệ.');
    if (input.publicProfile !== undefined && typeof input.publicProfile !== 'boolean')
      throw new BadRequestException('Tùy chọn công khai hồ sơ không hợp lệ.');
    const salt = randomBytes(16);
    const hash = (await passwordHash(password, salt, 64)) as Buffer;
    return this.startSession(req, res, async (tx) => {
      if (await tx.byEmail(email)) throw new ConflictException('Email này đã được sử dụng.');
      const id = randomUUID();
      await tx.run(
        'INSERT INTO people(id,name,email,public_name) VALUES(?,?,?,?)',
        id, name, email, input.publicProfile ? 1 : 0,
      );
      await tx.run('INSERT INTO account_passwords(person,salt,hash) VALUES(?,?,?)', id, salt, hash);
      return (await tx.person(id))!;
    });
  }
  @Post('auth/login')
  @HttpCode(200)
  async login(@Body() body: unknown, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const input = fields(body, 'email', 'password');
    const { email, password } = credentials(input.email, input.password);
    const repo = this.community.repo;
    const account = await repo.one<{ id: string; salt: Uint8Array; hash: Uint8Array }>(
      'SELECT p.id,a.salt,a.hash FROM people p JOIN account_passwords a ON a.person=p.id WHERE LOWER(p.email)=?',
      email,
    );
    const hash = (await passwordHash(password, account?.salt ?? Buffer.alloc(16), 64)) as Buffer;
    if (!account || !timingSafeEqual(hash, account.hash))
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    return this.startSession(req, res, async (tx) => (await tx.person(account.id))!);
  }
  private async startSession(req: Request, res: Response, getPerson: (tx: Store) => Promise<Person>) {
    const repo = this.community.repo;
    const { person, sessionToken } = await repo.transaction(async (tx) => {
      const person = await getPerson(tx);
      await tx.revoke(token(req));
      return { person, sessionToken: await tx.newSession(person.id) };
    });
    res.cookie('gs_session', sessionToken, {
      httpOnly: true,
      secure: process.env.VERCEL === '1',
      sameSite: 'strict',
      path: '/api',
      maxAge: 8 * 3600_000,
    });
    return this.community.state(person);
  }
  @Post('auth/logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.community.repo.revoke(token(req));
    res.clearCookie('gs_session', { path: '/api', secure: process.env.VERCEL === '1' });
    return this.community.state();
  }
  @Post('events/:id/register')
  @HttpCode(200)
  async register(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = await this.actor(req),
      { name, email } = fields(body, 'name', 'email');
    if (email !== undefined && (typeof email !== 'string' || email.trim().toLowerCase() !== p.email))
      throw new ForbiddenException('Email phải khớp hồ sơ đang đăng nhập.');
    if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 160))
      throw new BadRequestException('Tên đăng ký không hợp lệ.');
    return this.community.form(id, p);
  }
  @Post('events/:id/cancel')
  @HttpCode(200)
  async cancel(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = await this.actor(req);
    fields(body);
    return this.community.form(id, p, true);
  }
  @Get('events/:id/samples')
  async samples(@Req() req: Request, @Param('id') id: string) {
    await this.actor(req, 'host');
    await this.community.eventScope(id);
    return this.community.samples();
  }
  @Post('events/:id/preview')
  @HttpCode(200)
  async preview(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = await this.actor(req, 'host');
    await this.community.eventScope(id);
    return this.community.luma(fields(body, 'csv').csv, false, p);
  }
  @Post('events/:id/import')
  @HttpCode(200)
  async importCsv(@Req() req: Request, @Param('id') id: string, @Body() body: unknown) {
    const p = await this.actor(req, 'host');
    await this.community.eventScope(id);
    return this.community.luma(fields(body, 'csv').csv, true, p);
  }
  @Post('admin/grant')
  @HttpCode(200)
  async grant(@Req() req: Request, @Body() body: unknown) {
    const p = await this.actor(req, 'admin'),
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
    await this.community.promote(personId, p.id, typeof reason === 'string' ? reason.trim() : undefined);
    return this.community.state(p);
  }
  @Post('admin/verify')
  @HttpCode(200)
  async verify(@Req() req: Request, @Body() body: unknown) {
    const p = await this.actor(req, 'admin'),
      { personId, proofAddress } = fields(body, 'personId', 'proofAddress');
    if (
      personId !== 'builder' ||
      typeof proofAddress !== 'string' ||
      !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(proofAddress)
    )
      throw new BadRequestException('Cần hồ sơ builder và địa chỉ chứng nhận SAS hợp lệ.');
    const boundWallet = await this.community.repo.wallet(personId);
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
    await this.community.promote(personId, p.id, undefined, proofAddress);
    return this.community.state(p);
  }
  @Post('wallet/challenge')
  @HttpCode(200)
  async challenge(@Req() req: Request, @Body() body: unknown) {
    const p = await this.actor(req, 'member');
    return challengeWallet(this.community.repo, p, token(req), fields(body, 'walletAddress').walletAddress);
  }
  @Post('wallet/verify')
  @HttpCode(200)
  async bind(@Req() req: Request, @Body() body: unknown) {
    const p = await this.actor(req, 'member'),
      { walletAddress, signature } = fields(body, 'walletAddress', 'signature');
    await bindWallet(this.community.repo, p, token(req), walletAddress, signature);
    return this.community.state(p);
  }
  @Post('search')
  @HttpCode(200)
  async search(@Req() req: Request, @Body() body: unknown) {
    const { query, language = 'vi' } = fields(body, 'query', 'language');
    if (language !== 'vi' && language !== 'en')
      throw new BadRequestException('Ngôn ngữ tìm kiếm không được hỗ trợ.');
    const repo = this.community.repo;
    const actor = await repo.session(token(req));
    return discover(query, await this.community.state(), new Date(),
      async () => Boolean(actor && await repo.takeSearchQuota(actor.id)), language);
  }
}

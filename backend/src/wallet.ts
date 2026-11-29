import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { createPublicKey, randomBytes, verify } from 'node:crypto';
import bs58 from 'bs58';
import { Repository, digest, type Person, type Store } from './database';

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
function publicKey(address: unknown) {
  if (typeof address !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address))
    throw new BadRequestException('Địa chỉ ví Solana không hợp lệ.');
  const bytes = bs58.decode(address);
  if (bytes.length !== 32) throw new BadRequestException('Khóa công khai Solana phải có 32 byte.');
  return createPublicKey({ key: Buffer.concat([ED25519_SPKI_PREFIX, bytes]), format: 'der', type: 'spki' });
}
async function canBind(repo: Store, actor: Person, address: string) {
  if (actor.role !== 'member') throw new ForbiddenException('Chỉ hồ sơ thành viên được liên kết ví.');
  const existing = await repo.wallet(actor.id);
  if (existing && existing !== address) throw new ConflictException('Hồ sơ này đã xác minh một ví khác.');
  const owner = await repo.one<{ person: string }>('SELECT person FROM wallet_links WHERE address=?', address);
  if (owner && owner.person !== actor.id) throw new ConflictException('Ví đã liên kết với hồ sơ khác.');
}
export async function challengeWallet(repo: Repository, actor: Person, session: string, address: unknown) {
  publicKey(address);
  const wallet = address as string;
  await canBind(repo, actor, wallet);
  const expires = Date.now() + 5 * 60_000;
  const expiresAt = new Date(expires).toISOString();
  const message = [
    'GatherSignal localhost — xác minh quyền sở hữu ví Solana',
    'Account: ' + actor.id,
    'Wallet: ' + wallet,
    'Nonce: ' + randomBytes(32).toString('hex'),
    'Expires: ' + expiresAt,
    'This message only links your wallet to this local GatherSignal profile.',
  ].join('\n');
  await repo.run(
    `INSERT INTO wallet_challenges(session,address,message,expires) VALUES(?,?,?,?)
    ON CONFLICT(session) DO UPDATE SET address=excluded.address,message=excluded.message,expires=excluded.expires`,
    digest(session),
    wallet,
    message,
    expires,
  );
  return { message, expiresAt };
}
export async function bindWallet(
  repo: Repository,
  actor: Person,
  session: string,
  address: unknown,
  signature: unknown,
) {
  const key = publicKey(address),
    wallet = address as string;
  if (typeof signature !== 'string' || !/^[A-Za-z0-9+/]{86}==$/.test(signature))
    throw new BadRequestException('Chữ ký phải dùng định dạng Base64 của 64 byte.');
  const sessionId = digest(session);
  await repo.transaction(async (tx) => {
    await canBind(tx, actor, wallet);
    const challenge = await tx.one<{ address: string; message: string; expires: number }>(
      'SELECT * FROM wallet_challenges WHERE session=?',
      sessionId,
    );
    if (!challenge || challenge.expires <= Date.now() || challenge.address !== wallet)
      throw new BadRequestException('Yêu cầu ký đã hết hạn hoặc không khớp phiên.');
    if (!verify(null, Buffer.from(challenge.message, 'utf8'), key, Buffer.from(signature, 'base64')))
      throw new ForbiddenException('Chữ ký ví không hợp lệ.');
    await tx.run('DELETE FROM wallet_challenges WHERE session=?', sessionId);
    await tx.run(
      'INSERT INTO wallet_links(person,address,verified_at) VALUES(?,?,?) ON CONFLICT(person) DO NOTHING',
      actor.id,
      wallet,
      Date.now(),
    );
  });
}

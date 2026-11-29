import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Repository, digest, type Person, type Store } from './database';
import { parseGuests, type GuestRow } from './luma';
import type { SimulatedPassport } from './passport';

type ProfileRow = Person & {
  wallet_address: string | null;
  review_reason: string | null;
  reviewed_at: string | null;
};

function profile(p: ProfileRow) {
  return {
    id: p.id,
    name: p.name,
    role: p.role,
    topics: ['Solana'],
    score: (p.base + p.bonus) / 10,
    baseScore: p.base / 10,
    attendanceBonus: p.bonus / 10,
    credential: p.credential,
    proofAddress: p.signature,
    walletAddress: p.wallet_address,
    reviewReason: p.review_reason,
    reviewedAt: p.reviewed_at,
  };
}
type RegistrationRow = {
  event: string;
  person: string;
  name: string;
  public_name: number;
  proof_address: string | null;
  weight: number;
  checked: number;
  status: string;
};
@Injectable()
export class Community implements OnModuleInit, OnModuleDestroy {
  readonly repo = new Repository();
  onModuleInit() {
    return this.repo.ready;
  }
  onModuleDestroy() {
    return this.repo.close();
  }
  state(actor?: Person) {
    return this.repo.transaction((tx) => this.readState(tx, actor), 'read');
  }
  private async readState(tx: Store, actor?: Person) {
    const profiles = await tx.list<ProfileRow>(
      `SELECT p.*, w.address AS wallet_address, r.reason AS review_reason, r.reviewed_at
       FROM people p LEFT JOIN wallet_links w ON w.person=p.id LEFT JOIN reviews r ON r.person=p.id
       WHERE p.public_name=1 OR p.id=? ORDER BY p.id`,
      actor?.id ?? '',
    );
    const people = profiles.filter((p) => p.public_name).map(profile);
    const current = profiles.find((p) => p.id === actor?.id);
    const events = await tx.events();
    const rows = await tx.list<RegistrationRow>(
      `SELECT r.*,p.name,p.public_name,s.address AS proof_address
       FROM registrations r JOIN people p ON p.id=r.person
       LEFT JOIN simulated_registration_proofs s ON s.event=r.event AND s.person=r.person
       ORDER BY p.name,p.id`,
    );
    const byEvent = new Map<string, RegistrationRow[]>();
    for (const row of rows) {
      const existing = byEvent.get(row.event);
      if (existing) existing.push(row);
      else byEvent.set(row.event, [row]);
    }
    const imports = await tx.list<{ event: string; at: string }>(
      'SELECT event, MAX(created_at) AS at FROM imports GROUP BY event',
    );
    const lastImported = new Map(imports.map(({ event, at }) => [event, at]));
    const cards = events.map((event) => {
      const rows = byEvent.get(event.id) ?? [];
      const active = rows.filter((r) => r.status === 'approved');
      const registrations = rows
        .filter((r) => (r.public_name && r.status === 'approved') || r.person === actor?.id)
        .map((r) => ({
          personId: r.person,
          name: r.name,
          weight: r.weight / 10,
          checkedIn: !!r.checked,
          status: r.status,
          proofNetwork: r.proof_address ? 'simulation' as const : null,
          proofAddress: r.proof_address,
        }));
      return {
        ...event,
        heat: active.reduce((sum, r) => sum + r.weight, 0) / 10,
        registrationCount: active.length,
        checkInCount: active.filter((r) => r.checked).length,
        registrations,
        lastImportedAt: lastImported.get(event.id) ?? null,
      };
    });
    return {
      events: cards,
      people,
      demoEnabled: process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1' && process.env.GS_DEMO_LOGIN !== 'off',
      currentUser: current ? { ...profile(current), email: current.email } : null,
    };
  }
  async promote(id: string, reviewer: string, reason?: string, proof?: string) {
    if (id !== 'builder') throw new BadRequestException('Mốc này dành cho hồ sơ builder đã chọn.');
    await this.repo.transaction(async (tx) => {
      const p = (await tx.person(id))!;
      if (p.credential === 'devnet') {
        if (proof && p.signature !== proof) throw new ConflictException('Hồ sơ đã liên kết chứng nhận khác.');
        return;
      }
      await tx.run(
        `UPDATE people SET base=550,bonus=?,credential=?,signature=? WHERE id=?`,
        p.base === 550 ? p.bonus : 0,
        proof ? 'devnet' : 'demo',
        proof || null,
        id,
      );
      const defaultReason = proof
        ? 'Đã đối chiếu chứng nhận SAS mốc 55 với ví Solana của builder.'
        : 'Duyệt mốc 55 để minh họa cách hai CLB dùng chung điểm ảnh hưởng Solana trong bản demo.';
      await tx.run(
        'INSERT INTO reviews(person,reviewer,reason,reviewed_at) VALUES(?,?,?,?) ON CONFLICT(person) DO NOTHING',
        id,
        reviewer,
        reason || defaultReason,
        new Date().toISOString(),
      );
    });
  }
  private async creditAttendance(tx: Store, event: string, id: string) {
    const awarded = await tx.run('INSERT INTO attendance(event,person) VALUES(?,?) ON CONFLICT(event,person) DO NOTHING', event, id);
    if (awarded.changes) await tx.run('UPDATE people SET bonus=CASE WHEN bonus<9 THEN bonus+1 ELSE bonus END WHERE id=?', id);
  }
  async form(event: string, actor: Person, cancel = false, passport?: SimulatedPassport) {
    await this.repo.transaction(async (tx) => {
      if (!await tx.one("SELECT 1 FROM events WHERE id=? AND source='form'", event))
        throw new NotFoundException('Không tìm thấy biểu mẫu đăng ký cho sự kiện này.');
      const previous = await tx.registration(event, actor.id);
      if (cancel) {
        if (previous?.status === 'approved') {
          await tx.run("UPDATE registrations SET status='cancelled' WHERE event=? AND person=?", event, actor.id);
          await tx.run('DELETE FROM simulated_registration_proofs WHERE event=? AND person=?', event, actor.id);
        }
        return;
      }
      if (previous?.status === 'approved') {
        if (passport && !await tx.one(
          'SELECT 1 FROM simulated_registration_proofs WHERE event=? AND person=? AND address=? AND signature=?',
          event, actor.id, passport.address, passport.signature,
        )) throw new ConflictException('Bạn đã đăng ký. Hãy hủy lượt đăng ký hiện tại trước khi sử dụng chứng nhận.');
        return;
      }
      const p = (await tx.person(actor.id))!;
      await tx.run(
        `INSERT INTO registrations(event,person,status,weight) VALUES(?,?,'approved',?)
        ON CONFLICT(event,person) DO UPDATE SET status='approved',weight=excluded.weight`,
        event,
        p.id,
        (passport ? passport.rank * 10 : p.base) + p.bonus,
      );
      if (passport) await tx.run(
        'INSERT INTO simulated_registration_proofs(event,person,address,signature) VALUES(?,?,?,?)',
        event, p.id, passport.address, passport.signature,
      );
    });
    return this.state(actor);
  }
  async samples() {
    const encode = (v: string) => '"' + v.replace(/"/g, '""') + '"';
    const line = (name: string, email: string, checked: boolean, date: string) =>
      [name, email, 'approved', checked ? 'true' : 'false', date].map(encode).join(',');
    const basic = (await this.repo.person('member'))!,
      friend = (await this.repo.person('friend'))!,
      featured = (await this.repo.person('builder'))!;
    const header = 'name,email,approval_status,checked_in,updated_at';
    const initial = [
      header,
      line(basic.name, basic.email, false, '2026-11-28T01:00:00Z'),
      line(friend.name, friend.email, false, '2026-11-28T01:00:00Z'),
    ].join('\n');
    return {
      initial,
      builder: initial + '\n' + line(featured.name, featured.email, false, '2026-11-28T02:00:00Z'),
      checkin: initial + '\n' + line(featured.name, featured.email, true, '2026-12-05T03:00:00Z'),
    };
  }
  private async applyGuest(tx: Store, r: GuestRow) {
    let person = await tx.byEmail(r.email);
    if (!person) {
      const id = randomUUID();
      await tx.run('INSERT INTO people(id,name,email) VALUES(?,?,?)', id, r.name, r.email);
      person = (await tx.person(id))!;
    }
    const previous = await tx.registration('a', person.id);
    if (previous) {
      const changed = previous.status !== r.status;
      const stale = previous.source_time !== null && (r.updated === null || r.updated < previous.source_time);
      const conflict = changed && previous.source_time !== null && r.updated === previous.source_time;
      const backwards =
        changed &&
        r.updated === null &&
        (previous.status === 'cancelled' || (previous.status === 'approved' && r.status === 'pending'));
      if (stale || backwards || conflict) {
        r.action = 'stale';
        return;
      }
      if (
        !changed &&
        (!r.checkedIn || previous.checked || r.status !== 'approved') &&
        (r.updated === null || previous.source_time === r.updated)
      ) {
        r.action = 'unchanged';
        return;
      }
    }
    const weight =
      r.status !== 'approved'
        ? 0
        : previous?.status === 'approved'
          ? previous.weight
          : person.base + person.bonus;
    const checked = Boolean(previous?.checked) || (r.checkedIn && r.status === 'approved');
    await tx.run(
      `INSERT INTO registrations(event,person,status,weight,checked,source_time) VALUES('a',?,?,?,?,?)
      ON CONFLICT(event,person) DO UPDATE SET status=excluded.status,weight=excluded.weight,
      checked=excluded.checked,source_time=COALESCE(excluded.source_time,registrations.source_time)`,
      person.id,
      r.status,
      weight,
      Number(checked),
      r.updated,
    );
    if (checked) await this.creditAttendance(tx, 'a', person.id);
    r.action = previous ? 'updated' : 'created';
  }
  async luma(csv: unknown, commit: boolean, actor: Person) {
    const rows = parseGuests(csv);
    const hash = digest(csv as string);
    // Preview uses the same import transaction and rolls it back after calculating the projection.
    const result = await this.repo.transaction(async (tx) => {
      const seen = await tx.one('SELECT 1 FROM imports WHERE event=? AND digest=?', 'a', hash);
      const errors = rows.filter((r) => r.error).length;
      if (errors && commit)
        throw new BadRequestException({ message: 'CSV có dòng lỗi. Chưa nhập dòng nào.', rows, errors });
      if (!errors) {
        for (const row of rows) {
          if (seen) row.action = 'unchanged';
          else await this.applyGuest(tx, row);
        }
      }
      const projected = (await this.readState(tx, actor)).events.find((event) => event.id === 'a')!;
      if (commit && !seen)
        await tx.run(
          "INSERT INTO imports(event,digest,created_at) VALUES('a',?,?)",
          hash,
          new Date().toISOString(),
        );
      return {
        rows,
        projectedHeat: projected.heat,
        summary: {
          total: rows.length,
          approved: rows.filter((r) => !r.error && r.status === 'approved').length,
          cancelled: rows.filter((r) => !r.error && r.status === 'cancelled').length,
          checkedIn: rows.filter((r) => !r.error && r.status === 'approved' && r.checkedIn).length,
          ignored: rows.filter((r) => ['unchanged', 'stale'].includes(r.action)).length,
          errors,
        },
      };
    }, commit ? 'write' : 'preview');
    return { ...result, ...(commit ? { state: await this.state(actor) } : {}) };
  }
  async eventScope(id: string) {
    if (id !== 'a' || !await this.repo.one("SELECT 1 FROM events WHERE id=? AND source='luma'", id))
      throw new NotFoundException('Không tìm thấy nguồn Luma này.');
  }
}

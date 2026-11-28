import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Repository, digest, type Person } from './database';
import { parseGuests, type GuestRow } from './luma';

function profile(p: Person, repo: Repository) {
  const review = repo.one<{ reason: string; reviewed_at: string }>(
    'SELECT reason,reviewed_at FROM reviews WHERE person=?',
    p.id,
  );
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
    walletAddress: repo.wallet(p.id),
    reviewReason: review?.reason || null,
    reviewedAt: review?.reviewed_at || null,
  };
}
@Injectable()
export class Community implements OnModuleDestroy {
  readonly repo = new Repository();
  onModuleDestroy() {
    this.repo.db.close();
  }
  state(actor?: Person) {
    const people = this.repo
      .list<Person>('SELECT * FROM people WHERE public_name=1 ORDER BY id')
      .map((p) => profile(p, this.repo));
    const current = actor && this.repo.person(actor.id);
    const cards = this.repo.events().map((event) => {
      const rows = this.repo.list<{
        person: string;
        name: string;
        public_name: number;
        role: string;
        weight: number;
        checked: number;
        status: string;
      }>(
        `SELECT r.*,p.name,p.public_name,p.role FROM registrations r JOIN people p ON p.id=r.person
         WHERE r.event=? ORDER BY p.name, p.id`,
        event.id,
      );
      const active = rows.filter((r) => r.status === 'approved');
      const registrations = rows
        .filter((r) => (r.public_name && r.status === 'approved') || r.person === actor?.id)
        .map((r) => ({
          personId: r.person,
          name: r.name,
          weight: r.weight / 10,
          checkedIn: !!r.checked,
          status: r.status,
        }));
      const last = this.repo.one<{ at: string }>(
        'SELECT MAX(created_at) AS at FROM imports WHERE event=?',
        event.id,
      );
      return {
        ...event,
        heat: active.reduce((sum, r) => sum + r.weight, 0) / 10,
        registrationCount: active.length,
        checkInCount: active.filter((r) => r.checked).length,
        registrations,
        lastImportedAt: last?.at || null,
      };
    });
    return {
      events: cards,
      people,
      demoEnabled: process.env.NODE_ENV !== 'production' && process.env.GS_DEMO_LOGIN !== 'off',
      currentUser: current ? { ...profile(current, this.repo), email: current.email } : null,
    };
  }
  promote(id: string, reviewer: string, reason?: string, proof?: string) {
    if (id !== 'builder') throw new BadRequestException('Mốc này dành cho hồ sơ builder đã chọn.');
    this.repo.transaction(() => {
      const p = this.repo.person(id)!;
      if (p.credential === 'devnet') {
        if (proof && p.signature !== proof) throw new ConflictException('Hồ sơ đã liên kết chứng nhận khác.');
        return;
      }
      this.repo.run(
        `UPDATE people SET base=550,bonus=?,credential=?,signature=? WHERE id=?`,
        p.base === 550 ? p.bonus : 0,
        proof ? 'devnet' : 'demo',
        proof || null,
        id,
      );
      const defaultReason = proof
        ? 'Đã đối chiếu chứng nhận SAS mốc 55 với ví Solana của builder.'
        : 'Duyệt mốc 55 để minh họa cách hai CLB dùng chung điểm ảnh hưởng Solana trong bản demo.';
      this.repo.run(
        'INSERT OR IGNORE INTO reviews(person,reviewer,reason,reviewed_at) VALUES(?,?,?,?)',
        id,
        reviewer,
        reason || defaultReason,
        new Date().toISOString(),
      );
    });
  }
  creditAttendance(event: string, id: string) {
    const awarded = this.repo.run('INSERT OR IGNORE INTO attendance(event,person) VALUES(?,?)', event, id);
    if (awarded.changes) this.repo.run('UPDATE people SET bonus=MIN(9,bonus+1) WHERE id=?', id);
  }
  form(event: string, actor: Person, cancel = false) {
    this.repo.transaction(() => {
      if (!this.repo.one("SELECT 1 FROM events WHERE id=? AND source='form'", event))
        throw new NotFoundException('Không tìm thấy biểu mẫu đăng ký cho sự kiện này.');
      const previous = this.repo.registration(event, actor.id);
      if (cancel) {
        if (previous?.status === 'approved')
          this.repo.run("UPDATE registrations SET status='cancelled' WHERE event=? AND person=?", event, actor.id);
        return;
      }
      if (previous?.status === 'approved') return;
      const p = this.repo.person(actor.id)!;
      this.repo.run(
        `INSERT INTO registrations(event,person,status,weight) VALUES(?,?,'approved',?)
        ON CONFLICT(event,person) DO UPDATE SET status='approved',weight=excluded.weight`,
        event,
        p.id,
        p.base + p.bonus,
      );
    });
    return this.state(actor);
  }
  samples() {
    const encode = (v: string) => '"' + v.replace(/"/g, '""') + '"';
    const line = (name: string, email: string, checked: boolean, date: string) =>
      [name, email, 'approved', checked ? 'true' : 'false', date].map(encode).join(',');
    const basic = this.repo.person('member')!,
      friend = this.repo.person('friend')!,
      featured = this.repo.person('builder')!;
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
  private applyGuest(r: GuestRow) {
    let person = this.repo.byEmail(r.email);
    if (!person) {
      const id = randomUUID();
      this.repo.run('INSERT INTO people(id,name,email) VALUES(?,?,?)', id, r.name, r.email);
      person = this.repo.person(id)!;
    }
    const previous = this.repo.registration('a', person.id);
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
    this.repo.run(
      `INSERT INTO registrations(event,person,status,weight,checked,source_time) VALUES('a',?,?,?,?,?)
      ON CONFLICT(event,person) DO UPDATE SET status=excluded.status,weight=excluded.weight,
      checked=excluded.checked,source_time=COALESCE(excluded.source_time,registrations.source_time)`,
      person.id,
      r.status,
      weight,
      Number(checked),
      r.updated,
    );
    if (checked) this.creditAttendance('a', person.id);
    r.action = previous ? 'updated' : 'created';
  }
  luma(csv: unknown, commit: boolean, actor: Person) {
    const rows = parseGuests(csv);
    const hash = digest(csv as string);
    const db = this.repo;
    const result = db.transaction(() => {
      // A savepoint lets preview execute the exact import decisions against a private, reversible snapshot.
      db.db.exec('SAVEPOINT preview');
      const seen = db.one('SELECT 1 FROM imports WHERE event=? AND digest=?', 'a', hash);
      const errors = rows.filter((r) => r.error).length;
      if (errors && commit)
        throw new BadRequestException({ message: 'CSV có dòng lỗi. Chưa nhập dòng nào.', rows, errors });
      if (!errors) {
        for (const row of rows) {
          if (seen) row.action = 'unchanged';
          else this.applyGuest(row);
        }
      }
      const projected = this.state(actor).events.find((event) => event.id === 'a')!;
      if (!commit) db.db.exec('ROLLBACK TO preview');
      db.db.exec('RELEASE preview');
      if (commit && !seen)
        db.run(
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
    });
    return { ...result, ...(commit ? { state: this.state(actor) } : {}) };
  }
  eventScope(id: string) {
    if (id !== 'a' || !this.repo.one("SELECT 1 FROM events WHERE id=? AND source='luma'", id))
      throw new NotFoundException('Không tìm thấy nguồn Luma này.');
  }
}

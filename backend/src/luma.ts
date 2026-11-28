import { BadRequestException } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { validEmail } from './database';

type Status = 'approved' | 'pending' | 'cancelled';
export interface GuestRow {
  name: string;
  email: string;
  status: Status;
  checkedIn: boolean;
  updated: number | null;
  action: string;
  error?: string;
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
const statuses: Record<string, Status> = {
  approved: 'approved',
  going: 'approved',
  confirmed: 'approved',
  pending: 'pending',
  pending_approval: 'pending',
  waitlist: 'pending',
  waitlisted: 'pending',
  invited: 'pending',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  declined: 'cancelled',
  not_going: 'cancelled',
};
const checkDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}.*)?$/.test(v) && Number.isFinite(Date.parse(v));
export function parseGuests(csv: unknown): GuestRow[] {
  if (typeof csv !== 'string' || !csv.trim() || Buffer.byteLength(csv) > 500_000)
    throw new BadRequestException('CSV phải có nội dung và nhỏ hơn 500 KB.');
  let data: string[][];
  try {
    data = parse(csv, { bom: true, trim: true, skip_empty_lines: true, max_record_size: 20_000 });
  } catch {
    throw new BadRequestException('CSV sai cấu trúc. Kiểm tra dấu phẩy, số cột và dấu ngoặc kép.');
  }
  if (data.length < 2 || data.length > 2001)
    throw new BadRequestException('CSV cần từ 1 đến 2.000 dòng khách.');
  const header = data.shift()!.map(normalize);
  const col = (...names: string[]) => header.findIndex((x) => names.includes(x));
  const mail = col('email', 'email_address', 'guest_email'),
    name = col('name', 'full_name', 'guest_name');
  const status = col('approval_status', 'status', 'registration_status');
  const checked = col('checked_in_at', 'check_in_time', 'checked_in', 'check_in_status', 'check_in');
  const updated = col('updated_at', 'last_updated_at', 'last_updated');
  if (mail < 0 || status < 0 || new Set(header.filter(Boolean)).size !== header.filter(Boolean).length)
    throw new BadRequestException('CSV cần cột email và approval_status, mỗi tên cột chỉ xuất hiện một lần.');
  return data.map((r) => {
    const email = r[mail].trim().toLowerCase(),
      label = r[name]?.trim() || 'Khách';
    const mapped = statuses[normalize(r[status])];
    const flag = (r[checked] || '').trim(),
      time = (r[updated] || '').trim();
    const yes = ['true', '1', 'yes', 'checked_in'].includes(normalize(flag)) || checkDate(flag);
    const no = ['', 'false', '0', 'no', 'not_checked_in'].includes(normalize(flag));
    let error: string | undefined;
    if (!validEmail(email)) error = 'Email không hợp lệ.';
    else if (label.length > 160) error = 'Tên quá dài.';
    else if (!mapped) error = 'Trạng thái đăng ký không hợp lệ.';
    else if (!yes && !no) error = 'Trạng thái check-in không hợp lệ.';
    else if (time && !checkDate(time)) error = 'updated_at không hợp lệ.';
    return {
      email,
      name: label,
      status: mapped || 'pending',
      checkedIn: yes,
      updated: time ? Date.parse(time) : null,
      action: error ? 'invalid' : 'pending',
      ...(error ? { error } : {}),
    };
  });
}

const { DatabaseSync } = require('node:sqlite');
const { realpathSync } = require('node:fs');

// Synthetic community activity as of 28 November 2026. SQL stores scores in tenths.
const edition = 'community-showcase-2026-11-v1';
const asOf = '2026-11-28';
const showcaseTiers = new Map([
  [0, { score: 55, example: 'duy trì dự án mã nguồn mở và hướng dẫn nhiều nhóm builder' }],
  [3, { score: 25, example: 'tổ chức buổi thực hành và chia sẻ tài liệu cho cộng đồng' }],
  [5, { score: 10, example: 'hoàn thành bản mẫu và trình bày tại buổi gặp nhóm' }],
]);
const names = [
  'Mai Chi', 'Khánh Duy', 'Thảo Nguyên', 'Phúc Khang', 'Gia Nghi', 'Minh Quân', 'Bảo Trân', 'Thiên Phú', 'Yến Nhi',
  'Đức Khải', 'Hoài An', 'Hải Đăng', 'Tú Uyên', 'Quốc Bảo', 'Kim Ngân', 'Trí Dũng', 'Uyển Nhi', 'Nhật Nam',
  'Hương Giang', 'Thế Vinh', 'Thanh Thư', 'Khôi Nguyên', 'Bích Hà', 'Hoàng Lâm', 'Vân Anh', 'Đình Phong', 'Tường Vy',
  'Anh Kiệt', 'Mỹ Duyên', 'Đức Hiếu', 'Diệu Linh', 'Đăng Khoa', 'Lan Phương', 'Trường Sơn', 'Ngọc Ánh', 'Duy Khánh',
  'Thu Trang', 'Thanh Tùng', 'Hà Mi', 'Việt Cường', 'Quỳnh Như', 'Đức Huy', 'Bảo Châu', 'Vĩnh Phát', 'Trúc Ly',
];
// Slug, date, title, source, city, level, club, topics, description, number of registrations.
const catalog = [
  ['rust-circle', '2026-11-04', 'Đọc Rust cùng nhau', 'form', 'Hà Nội', 'Beginner', 'Nhóm Rust Hồ Tây', ['Rust', 'Workshop'], 'Cùng đọc một chương Rust và viết chương trình đầu tiên cho tài khoản Solana.', 23],
  ['wallet-lab', '2026-11-11', 'Phòng thử nghiệm ví Solana', 'luma', 'TP. Hồ Chí Minh', 'Intermediate', 'Saigon Wallet Lab', ['Wallet', 'UX'], 'Từng nhóm thử luồng kết nối ví, ghi lại điểm vướng và trao đổi bản thiết kế.', 19],
  ['indexer-night', '2026-11-18', 'Một tối dựng indexer', 'form', 'Đà Nẵng', 'Advanced', 'CLB Dữ liệu Sông Hàn', ['Data', 'RPC'], 'Thực hành đọc giao dịch, lưu bản ghi và theo dõi độ trễ đồng bộ.', 14],
  ['design-clinic', '2026-11-25', 'Góp ý giao diện dApp', 'luma', 'Huế', 'Beginner', 'Nhóm Sản phẩm Cố đô', ['Design', 'dApp'], 'Mang một màn hình dApp đến để cùng thử nghiệm câu chữ và thao tác.', 21],
  ['anchor-lab', '2026-12-02', 'Viết chương trình đầu tiên với Anchor', 'form', 'Đà Nẵng', 'Beginner', 'CLB Rust Miền Trung', ['Anchor', 'Rust', 'Workshop'], 'Viết một chương trình lưu lời nhắn rồi kiểm thử trên mạng cục bộ.', 16],
  ['mobile-studio', '2026-12-06', 'Xưởng ứng dụng Solana Mobile', 'luma', 'Hà Nội', 'Intermediate', 'Hà Nội Mobile Studio', ['Mobile', 'Builder'], 'Ghép luồng ký giao dịch vào bản mẫu ứng dụng điện thoại.', 18],
  ['payments-jam', '2026-12-09', 'Thử nghiệm thanh toán với Solana Pay', 'form', 'TP. Hồ Chí Minh', 'Intermediate', 'Saigon Payments Club', ['Payments', 'Workshop'], 'Dựng quầy hàng mẫu, tạo mã QR và đối chiếu trạng thái đơn thử.', 23],
  ['data-cafe', '2026-12-13', 'Cà phê dữ liệu on-chain', 'form', 'Cần Thơ', 'Beginner', 'Mekong Data Club', ['Data', 'Analytics'], 'Đọc một bảng giao dịch Solana và kể lại câu chuyện phía sau các con số.', 11],
  ['design-sprint', '2026-12-15', 'Thiết kế trải nghiệm ký giao dịch', 'luma', 'Huế', 'Intermediate', 'Nhóm Sản phẩm Cố đô', ['Design', 'Wallet'], 'Thử hai cách trình bày phí và quyền truy cập trước khi người dùng ký.', 13],
  ['frontend-lab', '2026-12-17', 'Kết nối giao diện web với ví', 'form', 'Đà Nẵng', 'Beginner', 'CLB Web Sông Hàn', ['Frontend', 'Wallet', 'Workshop'], 'Xây màn hình kết nối ví, hiển thị số dư và xử lý khi đổi tài khoản.', 17],
  ['open-source', '2026-12-19', 'Buổi sửa lỗi mã nguồn mở', 'luma', 'Hà Nội', 'Intermediate', 'Nhóm Rust Hồ Tây', ['Open Source', 'Rust'], 'Ghép nhóm tái hiện lỗi nhỏ và chuẩn bị bản đóng góp cho công cụ Solana.', 12],
  ['game-jam', '2026-12-20', 'Game jam bên bờ sông Hàn', 'luma', 'Đà Nẵng', 'Advanced', 'Đà Nẵng Game Guild', ['Gaming', 'Builder'], 'Làm thử một vòng chơi ngắn có vật phẩm trên Solana và chơi thử chéo nhóm.', 25],
  ['demo-night', '2026-12-23', 'Đêm trình diễn sản phẩm Solana', 'luma', 'TP. Hồ Chí Minh', 'Beginner', 'Saigon Builder Circle', ['Demo', 'Builder'], 'Các nhóm trình diễn sản phẩm trong năm phút và nhận góp ý từ người tham dự.', 24],
  ['year-in-review', '2026-12-27', 'Nhìn lại một năm đóng góp', 'form', 'Cần Thơ', 'Beginner', 'Mekong Builder Circle', ['Community', 'Open Source'], 'Chia sẻ bài học từ các dự án và chọn chủ đề cho nhóm học đầu năm sau.', 15],
];

function seedShowcase(path) {
  // Resolve first so a mistyped path cannot silently create an empty database.
  const db = new DatabaseSync(realpathSync(path));
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE');
    try {
      db.exec('CREATE TABLE IF NOT EXISTS showcase_seeds (edition TEXT PRIMARY KEY)');
      if (db.prepare('SELECT 1 FROM showcase_seeds WHERE edition=?').get(edition)) {
        db.exec('COMMIT');
        return { alreadySeeded: true };
      }
      const events = [];
      const insertEvent = db.prepare('INSERT INTO events(id,date,title,source,city,level,club,topics,description) VALUES(?,?,?,?,?,?,?,?,?)');
      for (const [slug, date, title, source, city, level, club, topics, description, size] of catalog) {
        const id = 'showcase-' + slug;
        insertEvent.run(id, date, title, source, city, level, club, JSON.stringify(['Solana', ...topics]), description);
        events.push({ id, date, source, size });
      }
      for (const [id, size] of [['a', 30], ['b', 26]]) {
        const event = db.prepare('SELECT id,date,source FROM events WHERE id=?').get(id);
        if (!event) throw Error('Missing default event ' + id);
        events.push({ ...event, size });
      }
      events.sort((a, b) => a.date.localeCompare(b.date));

      const people = [];
      const counts = { events: catalog.length, people: names.length, registrations: 0, attendance: 0, reviews: 0 };
      const insertPerson = db.prepare('INSERT INTO people(id,name,email,public_name,base,credential) VALUES(?,?,?,1,?,?)');
      const insertReview = db.prepare("INSERT INTO reviews(person,reviewer,reason,reviewed_at) VALUES(?,'admin',?,'2026-11-01T03:00:00Z')");
      for (const [index, name] of names.entries()) {
        const suffix = String(index + 1).padStart(2, '0');
        const id = 'showcase-member-' + suffix;
        const tier = showcaseTiers.get(index % 8);
        const base = tier ? tier.score * 10 : 10;
        insertPerson.run(id, name, 'builder-' + suffix + '@showcase.invalid', base, tier ? 'demo' : 'none');
        if (tier) {
          insertReview.run(id, 'Hồ sơ giả lập mốc ' + tier.score + ' điểm. Tình huống minh họa: ' + tier.example + '.');
          counts.reviews++;
        }
        people.push({ id, base, bonus: 0 });
      }

      const register = db.prepare('INSERT INTO registrations(event,person,status,weight,checked,source_time) VALUES(?,?,?,?,?,?)');
      const attend = db.prepare('INSERT INTO attendance(event,person) VALUES(?,?)');
      const updateBonus = db.prepare('UPDATE people SET bonus=? WHERE id=?');
      for (const [eventIndex, event] of events.entries()) {
        for (let i = 0; i < event.size; i++) {
          // Seven is coprime to the 45-person pool, giving each event distinct guests.
          const person = people[(i * 7 + eventIndex * 11) % people.length];
          const upcoming = event.date > asOf;
          let status = 'approved';
          if (i % 13 === 12) status = 'cancelled';
          else if (upcoming && i % 11 === 10) status = 'pending';
          const checked = !upcoming && status === 'approved' && (i + eventIndex) % 5 !== 0;
          const weight = status === 'approved' ? person.base + person.bonus : 0;
          let sourceTime = null;
          if (event.source === 'luma') {
            sourceTime = Date.parse((upcoming ? asOf : event.date) + 'T03:00:00Z');
          }
          register.run(event.id, person.id, status, weight, Number(checked), sourceTime);
          counts.registrations++;
          if (checked) {
            attend.run(event.id, person.id);
            person.bonus = Math.min(9, person.bonus + 1);
            updateBonus.run(person.bonus, person.id);
            counts.attendance++;
          }
        }
      }
      db.prepare('INSERT INTO showcase_seeds VALUES(?)').run(edition);
      db.exec('COMMIT');
      return counts;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } finally {
    db.close();
  }
}

module.exports = { seedShowcase };
if (require.main === module) {
  if (process.argv.length !== 3) throw Error('Usage: node seed-showcase.cjs <existing-sqlite-file>');
  console.log(JSON.stringify(seedShowcase(process.argv[2])));
}

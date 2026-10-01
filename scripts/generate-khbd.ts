import * as fs from 'fs';
import PDFDocument from 'pdfkit';

// Use built-in Helvetica which supports more characters
const doc = new PDFDocument({ margin: 50, autoFirstPage: true });

doc.pipe(fs.createWriteStream('./samples/khbd-synthetic.pdf'));

// Title
doc.fontSize(18).font('Helvetica-Bold').text('KE HOACH BAI DAY', { align: 'center' });
doc.moveDown(0.5);
doc.fontSize(12).font('Helvetica').text('Mon: Toan - Lop 3', { align: 'center' });
doc.text('Bai: Phep cong cac so trong pham vi 10 000', { align: 'center' });
doc.moveDown();

// Section 1
doc.fontSize(14).font('Helvetica-Bold').text('I. MUC TIÊU');
doc.moveDown(0.3);
doc.fontSize(11).font('Helvetica');
doc.text('1. Kien thuc: HS biet cach thuc hien phep cong cac so co bon chu so (co nho mot lan).');
doc.text('2. Ky nang: Ren HS tinh toan chinh xac, nhanh tay.');
doc.text('3. Thai do: Giao duc HS tinh can than, cham chi.');
doc.moveDown();

// Section 2
doc.fontSize(14).font('Helvetica-Bold').text('II. CHUAN BI');
doc.moveDown(0.3);
doc.fontSize(11).font('Helvetica');
doc.text('- GV: Bang phu, phan mau, bo do dung day hoc Toan.');
doc.text('- HS: Vo bai tap, bang con, phan.');
doc.moveDown();

// Section 3
doc.fontSize(14).font('Helvetica-Bold').text('III. CAC HOAT DONG DAY HOC');
doc.moveDown(0.3);

// Activity 1
doc.fontSize(12).font('Helvetica-Bold').text('Hoat dong 1: Khoi dong (5 phut)');
doc.moveDown(0.2);
doc.fontSize(11).font('Helvetica');
doc.text('GV: Goi HS len bang lam bai tap: 3456 + 1234 = ?');
doc.text('HS: 2 HS len bang lam, ca lop lam vao bang con');
doc.text('GV: Nhan xet, danh gia');
doc.text('HS: Nhan xet bai cua ban');
doc.text('GV: Gioi thieu bai moi: "Hom nay chung ta se hoc bai Phep cong cac so co bon chu so"');
doc.moveDown();

// Activity 2
doc.fontSize(12).font('Helvetica-Bold').text('Hoat dong 2: Hinh thanh kien thuc (15 phut)');
doc.moveDown(0.2);
doc.fontSize(11).font('Helvetica');
doc.text('a) GV huong dan HS thuc hien phep cong: 3526 + 2759');
doc.text('   - Dat tinh: Viet cac so cung hang thang cot voi nhau.');
doc.text('   - Tinh: 6 + 9 = 15, viet 5 nho 1.');
doc.text('           2 + 5 + 1 = 8.');
doc.text('           5 + 7 = 12, viet 2 nho 1.');
doc.text('           3 + 2 + 1 = 6.');
doc.text('   - Ket qua: 3526 + 2759 = 6285');
doc.moveDown();
doc.text('b) HS thuc hanh lam bai tap mau: 3574 + 1836 = ?');
doc.moveDown();

// Activity 3
doc.fontSize(12).font('Helvetica-Bold').text('Hoat dong 3: Luyen tap (15 phut)');
doc.moveDown(0.2);
doc.fontSize(11).font('Helvetica');
doc.text('Bai 1 (trang 106): Tinh');
doc.text('  3248 + 4757 = ?     4563 + 3428 = ?     5829 + 3625 = ?');
doc.moveDown();
doc.text('Bai 2 (trang 106): Dat tinh roi tinh');
doc.text('  3456 + 2347 = ?     7890 + 1234 = ?');
doc.moveDown();
doc.text('Bai 3 (trang 106): Giai bai toan');
doc.text('  Mot cua hang buoi sang ban duoc 3456kg gao, buoi chieu ban duoc 2789kg gao.');
doc.text('  Hoi cua hang ban duoc tat ca bao nhieu kg gao?');

// Activity 4
doc.moveDown();
doc.fontSize(12).font('Helvetica-Bold').text('Hoat dong 4: Van dung (5 phut)');
doc.moveDown(0.2);
doc.fontSize(11).font('Helvetica');
doc.text('HS ve nha lam bai tap 4, 5 trang 107.');
doc.text('Chuan bi bai: Tru cac so trong pham vi 10 000.');
doc.moveDown();

// Section 4
doc.fontSize(14).font('Helvetica-Bold').text('IV. CUNG CO - DAN DO');
doc.moveDown(0.3);
doc.fontSize(11).font('Helvetica');
doc.text('- GV nhan xet tiet hoc, tuyen duong HS tich cuc.');
doc.text('- Dan HS ve nha on lai bai, lam bai tap day du.');
doc.moveDown(2);

// Question section
doc.fontSize(12).font('Helvetica-Bold').text('Cau hoi on tap:');
doc.fontSize(11).font('Helvetica');
doc.text('1. Khi cong cac so co bon chu so, ta can luu y dieu gi?');
doc.text('2. Neu cac buoc thuc hien phep cong 3526 + 2759.');
doc.text('3. Muon kiem tra ket qua phep cong, ta co the lam the nao?');

// Footer
doc.moveDown(3);
doc.fontSize(10).font('Helvetica-Oblique').text('Nguoi soan: GV', { align: 'right' });
doc.text('Ngay soan: .../.../2024', { align: 'right' });

doc.end();
console.log('Generated: ./samples/khbd-synthetic.pdf');

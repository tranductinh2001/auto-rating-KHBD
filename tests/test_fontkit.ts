import fs from 'fs';
import path from 'path';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

async function testFont() {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const fontBytes = fs.readFileSync(path.join(__dirname, '../public/fonts/arial.ttf'));
  const font = await doc.embedFont(fontBytes);

  const page = doc.addPage([595, 842]);
  const text = 'Thẩm định Kế hoạch bài dạy - Đầy đủ dấu ngữ điệu tiếng Việt: sắc, huyền, hỏi, ngã, nặng (á, à, ả, ã, ạ, â, ê, ô, ơ, ư, đ).';
  page.drawText(text, {
    x: 50,
    y: 750,
    size: 14,
    font,
    color: rgb(0.1, 0.2, 0.4),
  });

  const pdfBytes = await doc.save();
  fs.writeFileSync(path.join(__dirname, '../scratch_font_test.pdf'), Buffer.from(pdfBytes));
  console.log('Font test passed! Bytes length:', pdfBytes.length);
}

testFont().catch(console.error);

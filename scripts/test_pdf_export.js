const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

function toAscii(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^\x20-\x7E\n\r\t]/g, '');
}

async function testExport() {
  const filePath = path.join(__dirname, '..', 'giáo án demo.pdf');
  const fileBytes = fs.readFileSync(filePath);

  const pdfDoc = await PDFDocument.load(fileBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  console.log(`Original PDF pages: ${pdfDoc.getPageCount()}`);

  // Test drawing highlight and badge on page 1
  const page1 = pdfDoc.getPage(0);
  const { width, height } = page1.getSize();

  // Test coordinate: bbox top-down: y = 50, height = 40
  const topY = 50;
  const h = 40;
  const pdfY = height - (topY + h);

  page1.drawRectangle({
    x: 50,
    y: pdfY,
    width: width - 100,
    height: h,
    color: rgb(1, 0.9, 0.8),
    opacity: 0.4,
    borderColor: rgb(0.9, 0.4, 0.1),
    borderWidth: 1.5,
  });

  // Draw badge
  page1.drawRectangle({
    x: width - 85,
    y: pdfY + h - 16,
    width: 32,
    height: 16,
    color: rgb(0.9, 0.4, 0.1),
  });

  page1.drawText('#1', {
    x: width - 78,
    y: pdfY + h - 13,
    size: 10,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  // Insert summary report page at the start
  const summaryPage = pdfDoc.insertPage(0, [595, 842]);
  summaryPage.drawRectangle({
    x: 0,
    y: 780,
    width: 595,
    height: 62,
    color: rgb(0.12, 0.23, 0.54),
  });

  summaryPage.drawText(toAscii('BAO CAO THAM DINH KE HOACH BAI DAY (CONG VAN 5512)'), {
    x: 35,
    y: 805,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  summaryPage.drawText(toAscii('He thong danh gia & chi diem su pham tu dong'), {
    x: 35,
    y: 790,
    size: 9,
    font: font,
    color: rgb(0.85, 0.9, 1),
  });

  const modifiedBytes = await pdfDoc.save();
  const outputPath = path.join(__dirname, '..', 'outputs', 'test_annotated.pdf');
  if (!fs.existsSync(path.dirname(outputPath))) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  }
  fs.writeFileSync(outputPath, modifiedBytes);
  console.log(`Annotated PDF exported successfully: ${outputPath} (${modifiedBytes.length} bytes)`);
}

testExport().catch(console.error);

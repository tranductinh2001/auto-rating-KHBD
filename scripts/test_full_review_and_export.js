const fs = require('fs');
const path = require('path');
const { exportAnnotatedPDF } = require('../src/lib/pdf-export/exporter');

async function testFullReviewAndExport() {
  console.log('--- BẮT ĐẦU KIỂM THỬ TOÀN DIỆN: TỌA ĐỘ CHUẨN XÁC & XUẤT FILE PDF GẮN NHẬN XÉT ---');

  const pdfPath = path.join(__dirname, '..', 'giáo án demo.pdf');
  const pdfBuffer = fs.readFileSync(pdfPath);
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('file', blob, 'giáo án demo.pdf');

  // 1. Tải lên
  console.log('1. Tải lên giáo án demo.pdf...');
  const uploadRes = await fetch('http://localhost:3000/api/upload', {
    method: 'POST',
    body: formData,
  });
  const uploadData = await uploadRes.json();
  if (!uploadData.success) {
    throw new Error('Upload failed: ' + uploadData.error);
  }
  const document = uploadData.document;
  console.log(`✓ Đã phân tích tài liệu: ${document.pages.length} trang, ${document.paragraphs.length} đoạn văn bản`);

  // Kiểm tra tọa độ paragraphs: phải có y từ trên xuống (top-down)
  console.log('\n2. Kiểm tra tọa độ paragraphs:');
  const sampleParagraphs = document.paragraphs.slice(0, 4);
  sampleParagraphs.forEach(p => {
    console.log(`   [${p.id}] Trang ${p.page}, y: ${p.bbox.y.toFixed(1)}pt, height: ${p.bbox.height.toFixed(1)}pt - "${p.text.substring(0, 35)}..."`);
  });

  // 2. Thẩm định
  console.log('\n3. Gọi API thẩm định /api/analyze...');
  const analyzeRes = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document }),
  });
  const analyzeData = await analyzeRes.json();
  if (!analyzeData.success) {
    throw new Error('Analyze failed: ' + analyzeData.error);
  }

  const reviews = analyzeData.reviews || [];
  const annotations = analyzeData.annotations || [];
  console.log(`✓ Thẩm định hoàn tất: ${reviews.length} nhận xét sư phạm, ${annotations.length} vị trí đánh dấu`);

  console.log('\n4. Kiểm tra vị trí đánh dấu (annotations):');
  annotations.slice(0, 5).forEach((a, idx) => {
    const rev = reviews.find(r => r.reviewId === a.reviewId);
    console.log(`   #${idx + 1} [Trang ${a.page}] bbox: (x=${a.bbox.x.toFixed(1)}, y=${a.bbox.y.toFixed(1)}, w=${a.bbox.width.toFixed(1)}, h=${a.bbox.height.toFixed(1)})`);
    console.log(`      Nhận xét: "${rev?.message?.substring(0, 60)}..."`);
  });

  // 3. Xuất file PDF kèm nhận xét
  console.log('\n5. Xuất file PDF có đính kèm nhận xét & highlight...');
  const arrayBuffer = pdfBuffer.buffer.slice(
    pdfBuffer.byteOffset,
    pdfBuffer.byteOffset + pdfBuffer.byteLength
  );

  const exportedBytes = await exportAnnotatedPDF(
    arrayBuffer,
    document,
    reviews,
    annotations,
    { includeCoverReport: true, includeMarginBadges: true, includeCalloutBubbles: true }
  );

  const outDir = path.join(__dirname, '..', 'outputs');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const outFile = path.join(outDir, 'Giao_An_Demo_Da_Tham_Dinh.pdf');
  fs.writeFileSync(outFile, exportedBytes);

  console.log(`✓ Đã tạo thành công file PDF kèm đánh giá: ${outFile}`);
  console.log(`   Dung lượng: ${(exportedBytes.length / (1024 * 1024)).toFixed(2)} MB`);
  console.log('--- HOÀN TẤT THÀNH CÔNG ---');
}

testFullReviewAndExport().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});

import fs from 'fs';
import path from 'path';
import { exportAnnotatedPDF } from '../src/lib/pdf-export/exporter';
import { DocumentIR } from '../src/types/document';
import { Review } from '../src/types/review';
import { Annotation } from '../src/types/annotation';

async function testExporter() {
  console.log('Testing exportAnnotatedPDF directly from TypeScript...');

  const pdfPath = path.resolve(__dirname, '../samples/khbd-synthetic.pdf');
  const pdfBuffer = fs.readFileSync(pdfPath).buffer;

  const mockDocument: DocumentIR = {
    documentId: 'doc_test',
    metadata: {
      filename: 'Giao-An-Lop-3-Thuc-Te.pdf',
      pageCount: 2,
      fileSize: pdfBuffer.byteLength,
      hash: 'abc',
    },
    pages: [
      { pageNumber: 1, width: 595, height: 842, rotation: 0 },
      { pageNumber: 2, width: 595, height: 842, rotation: 0 },
    ],
    sections: [
      {
        sectionId: 'sec_01',
        title: 'I. Yêu cầu cần đạt',
        level: 1,
        startParagraphId: 'p_1',
        endParagraphId: 'p_2',
        startPage: 1,
        endPage: 1,
      },
    ],
    paragraphs: [
      {
        id: 'p_1',
        page: 1,
        text: 'I. YÊU CẦU CẦN ĐẠT: Năng lực giải quyết vấn đề toán học',
        type: 'heading_1',
        bbox: { x: 50, y: 80, width: 450, height: 25 },
      },
    ],
    tables: [],
    activities: [
      {
        activityId: 'act_01',
        title: 'Hoạt động 1: Khởi động',
        type: 'khoi_dong',
        duration: '5 phút',
        startParagraphId: 'p_1',
        endParagraphId: 'p_1',
        startPage: 1,
        endPage: 1,
        teacherActionIds: [],
        studentActionIds: [],
        productIds: [],
      },
    ],
    semanticLabels: [],
    reviews: [],
    annotations: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockReviews: Review[] = [
    {
      reviewId: 'rev_01',
      ruleId: 'RULE_01',
      targetId: 'p_1',
      targetType: 'paragraph',
      severity: 'ERROR',
      type: 'COMPLIANCE',
      message: 'Mục tiêu phẩm chất chưa nêu rõ hành vi cụ thể của học sinh.',
      suggestion: 'Bổ sung yêu cầu: Có ý thức rèn luyện tính cẩn thận, chính xác khi thực hiện phép tính.',
      confidence: 0.95,
      createdAt: new Date().toISOString(),
    },
    {
      reviewId: 'rev_02',
      ruleId: 'RULE_03',
      targetId: 'act_01',
      targetType: 'activity',
      severity: 'WARNING',
      type: 'COMPLIANCE',
      message: 'Hoạt động khởi động thiếu kết nối chuyển giao nhiệm vụ sang bài mới.',
      suggestion: 'Thiết kế câu hỏi tình huống thực tế tạo tình huống có vấn đề.',
      confidence: 0.9,
      createdAt: new Date().toISOString(),
    },
  ];

  const mockAnnotations: Annotation[] = [
    {
      annotationId: 'ann_01',
      type: 'highlight',
      reviewId: 'rev_01',
      targetId: 'p_1',
      targetType: 'paragraph',
      page: 1,
      bbox: { x: 50, y: 80, width: 450, height: 25 },
      color: '#FFEBEE',
      opacity: 0.35,
      comments: [
        {
          id: 'c1',
          author: 'AI Reviewer',
          content: mockReviews[0].message,
          createdAt: new Date().toISOString(),
        },
      ],
      resolved: false,
    },
    {
      annotationId: 'ann_02',
      type: 'highlight',
      reviewId: 'rev_02',
      targetId: 'act_01',
      targetType: 'activity',
      page: 1,
      bbox: { x: 50, y: 110, width: 450, height: 25 },
      color: '#FFF3E0',
      opacity: 0.35,
      comments: [
        {
          id: 'c2',
          author: 'AI Reviewer',
          content: mockReviews[1].message,
          createdAt: new Date().toISOString(),
        },
      ],
      resolved: false,
    },
  ];

  const exportedBytes = await exportAnnotatedPDF(
    pdfBuffer,
    mockDocument,
    mockReviews,
    mockAnnotations,
    {
      includeCoverReport: true,
      includeMarginBadges: true,
      includeCalloutBubbles: true,
    }
  );

  console.log(`Exported PDF size: ${exportedBytes.length} bytes`);
  const outputPath = path.resolve(__dirname, '../scratch_export_result.pdf');
  fs.writeFileSync(outputPath, Buffer.from(exportedBytes));
  console.log(`Saved output to ${outputPath}`);
  console.log('PDF EXPORT VERIFICATION PASSED! ✅');
}

testExporter().catch((err) => {
  console.error('Export failed:', err);
  process.exit(1);
});

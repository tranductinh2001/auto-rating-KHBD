import { detectLessonPlanSections, buildSectionEvaluationPrompt } from '../src/lib/pdf-parser/section-detector';
import { DocumentIR, Paragraph } from '../src/types/document';
import { DEFAULT_EVALUATION_POLICY } from '../src/types/section-config';

describe('Lesson Plan Section Detector & Targeted Evaluation', () => {
  const createMockDocument = (paragraphs: Array<{ id: string; text: string; page: number }>): DocumentIR => ({
    documentId: 'doc_test_01',
    metadata: {
      filename: 'giao_an_toan.pdf',
      pageCount: 2,
      fileSize: 1024,
      hash: 'hash_test',
    },
    pages: [
      { pageNumber: 1, width: 595, height: 842, rotation: 0 },
      { pageNumber: 2, width: 595, height: 842, rotation: 0 },
    ],
    sections: [],
    paragraphs: paragraphs.map((p) => ({
      id: p.id,
      text: p.text,
      page: p.page,
      type: 'paragraph',
      bbox: { x: 50, y: 100, width: 495, height: 20 },
    })),
    tables: [],
    activities: [
      {
        activityId: 'act_01',
        title: 'Hoạt động 1: Mở đầu',
        type: 'khoi_dong',
        startParagraphId: 'p_03',
        endParagraphId: 'p_03',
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
  });

  it('should detect present sections and segment paragraphs accurately', () => {
    const doc = createMockDocument([
      { id: 'p_01', text: 'I. MỤC TIÊU BÀI DẠY', page: 1 },
      { id: 'p_02', text: '1. Kiến thức: Học sinh tính được chu vi hình chữ nhật.', page: 1 },
      { id: 'p_03', text: 'II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU', page: 1 },
      { id: 'p_04', text: 'Giáo viên: Thước kẻ, máy chiếu. Học sinh: Vở bài tập.', page: 1 },
      { id: 'p_05', text: 'Hoạt động 1: Mở đầu (Khởi động)', page: 1 },
      { id: 'p_06', text: 'Giáo viên cho học sinh chơi trò chơi khởi động.', page: 1 },
      { id: 'p_07', text: 'Hoạt động 2: Hình thành kiến thức mới (Khám phá)', page: 2 },
      { id: 'p_08', text: 'Học sinh đo các cạnh của bảng con.', page: 2 },
      { id: 'p_09', text: 'Hoạt động 3: Luyện tập, thực hành', page: 2 },
      { id: 'p_10', text: 'Làm bài tập 1, 2 trang 45 SGK.', page: 2 },
    ]);

    const detected = detectLessonPlanSections(doc, DEFAULT_EVALUATION_POLICY.sections);

    const mucTieu = detected.find((s) => s.key === 'muc_tieu');
    expect(mucTieu).toBeDefined();
    expect(mucTieu?.isDetected).toBe(true);
    expect(mucTieu?.paragraphs.map((p) => p.id)).toContain('p_01');
    expect(mucTieu?.paragraphs.map((p) => p.id)).toContain('p_02');

    const thietBi = detected.find((s) => s.key === 'thiet_bi');
    expect(thietBi?.isDetected).toBe(true);
    expect(thietBi?.paragraphs.map((p) => p.id)).toContain('p_03');

    const khoiDong = detected.find((s) => s.key === 'khoi_dong');
    expect(khoiDong?.isDetected).toBe(true);

    const khamPha = detected.find((s) => s.key === 'kham_pha');
    expect(khamPha?.isDetected).toBe(true);

    const luyenTap = detected.find((s) => s.key === 'luyen_tap');
    expect(luyenTap?.isDetected).toBe(true);

    // Section 4 (Vận dụng) was omitted from mock document
    const vanDung = detected.find((s) => s.key === 'van_dung');
    expect(vanDung?.isDetected).toBe(false);
  });

  it('should build a compact section evaluation prompt with custom criteria', () => {
    const sectionConfig = DEFAULT_EVALUATION_POLICY.sections.find((s) => s.key === 'muc_tieu')!;
    const mockSection = {
      key: 'muc_tieu' as const,
      title: sectionConfig.title,
      isDetected: true,
      startPage: 1,
      endPage: 1,
      paragraphs: [
        {
          id: 'p_01',
          page: 1,
          text: 'I. Mục tiêu bài dạy: Học sinh hiểu bài và làm toán.',
          type: 'paragraph' as const,
          bbox: { x: 50, y: 100, width: 400, height: 20 },
        },
      ],
      activities: [],
      confidence: 0.95,
    };

    const prompt = buildSectionEvaluationPrompt(mockSection, sectionConfig);

    expect(prompt).toContain('BẠN ĐANG THẨM ĐỊNH RIÊNG PHẦN:');
    expect(prompt).toContain('TIÊU CHÍ ĐÁNH GIÁ RIÊNG CHO PHẦN NÀY');
    expect(prompt).toContain(sectionConfig.criteriaChecklist[0]);
    expect(prompt).toContain('[p_01]');
    expect(prompt).toContain('Học sinh hiểu bài và làm toán');
  });
});

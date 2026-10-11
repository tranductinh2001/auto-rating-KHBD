// DOCX Generator for Auto-Rating KHBD
// Generates standardized Word .docx documents conforming to:
// - Circular/Dispatch 5512 (CV 5512/BGDĐT-GDTrH, Appendix IV) for THCS & THPT
// - Circular/Dispatch 2345 (CV 2345/BGDĐT-GDTH, Appendix 3) for Primary School
// Applies AI suggestions, Digital Competencies (NLS), and 4-step activity structures

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
} from 'docx';
import { DocumentIR } from '@/types/document';
import { Review } from '@/types/review';
import { DispatchType } from '@/types/section-config';

export interface LessonPlanExportData {
  document: DocumentIR;
  dispatchType: DispatchType;
  reviews?: Review[];
  appliedReviewIds?: string[];
  customSections?: {
    schoolName?: string;
    departmentName?: string;
    teacherName?: string;
    lessonName?: string;
    subjectName?: string;
    gradeClass?: string;
    periods?: string;
    objectives?: string;
    digitalCompetency?: string;
    materials?: string;
    activity1?: string;
    activity2?: string;
    activity3?: string;
    activity4?: string;
    adjustments?: string;
  };
}

const FONT_FAMILY = 'Times New Roman';
const COLOR_PRIMARY = '1E3A8A'; // Blue-900
const COLOR_TEXT = '1F2937'; // Slate-800

function createHeaderCell(text: string, widthPercent: number, align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER): TableCell {
  return new TableCell({
    width: { size: widthPercent, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
    },
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({
            text,
            font: FONT_FAMILY,
            size: 24, // 12pt
            bold: true,
            color: COLOR_TEXT,
          }),
        ],
      }),
    ],
  });
}

function createSectionHeading(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 240, after: 120 },
    heading: HeadingLevel.HEADING_1,
    children: [
      new TextRun({
        text: title,
        font: FONT_FAMILY,
        size: 26, // 13pt
        bold: true,
        color: COLOR_PRIMARY,
      }),
    ],
  });
}

function createSubHeading(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 160, after: 80 },
    heading: HeadingLevel.HEADING_2,
    children: [
      new TextRun({
        text: title,
        font: FONT_FAMILY,
        size: 24, // 12pt
        bold: true,
        color: COLOR_TEXT,
      }),
    ],
  });
}

function createBodyParagraph(text: string, isBold: boolean = false, isItalic: boolean = false): Paragraph {
  return new Paragraph({
    spacing: { before: 60, after: 60, line: 276 }, // 1.15 line spacing
    children: [
      new TextRun({
        text,
        font: FONT_FAMILY,
        size: 24, // 12pt
        bold: isBold,
        italics: isItalic,
        color: COLOR_TEXT,
      }),
    ],
  });
}

export async function generateEnhancedDocx(data: LessonPlanExportData): Promise<Buffer> {
  const { document, dispatchType, reviews = [], customSections = {} } = data;
  const isCV2345 = dispatchType === 'CV_2345';

  // Extract metadata and original content
  const origFilename = document.metadata.filename || 'KHBD';
  const schoolName = customSections.schoolName || 'TRƯỜNG TH & THCS ĐĂK TRÔI';
  const departmentName = customSections.departmentName || 'TỔ KHOA HỌC TỰ NHIÊN';
  const teacherName = customSections.teacherName || 'Giáo viên bộ môn';
  const lessonName = customSections.lessonName || extractLessonTitle(document) || 'KẾ HOẠCH BÀI DẠY CHUẨN';
  const subjectName = customSections.subjectName || 'Tin học';
  const gradeClass = customSections.gradeClass || '9';
  const periods = customSections.periods || '2 tiết';

  // AI-enhanced or custom sections
  const nlsReview = reviews.find((r) => /năng lực số|nls|công nghệ|cntt/i.test(`${r.message} ${r.ruleId}`));
  const digitalCompetency =
    customSections.digitalCompetency ||
    (nlsReview?.suggestionExample
      ? nlsReview.suggestionExample
      : '- Năng lực số (NLS 1.1, NLS 2.3): Học sinh biết tìm kiếm, xử lý và chia sẻ thông tin an toàn trên môi trường số; sử dụng phần mềm hỗ trợ học tập và tạo sản phẩm số cá nhân.');

  const paragraphsList: Paragraph[] = [];

  // 1. Top Official Header Table (Trường / Họ tên GV)
  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          createHeaderCell(schoolName, 50, AlignmentType.LEFT),
          createHeaderCell(`Họ và tên GV: ${teacherName}`, 50, AlignmentType.RIGHT),
        ],
      }),
      new TableRow({
        children: [
          createHeaderCell(departmentName, 50, AlignmentType.LEFT),
          createHeaderCell(`Năm học: 2025 - 2026`, 50, AlignmentType.RIGHT),
        ],
      }),
    ],
  });

  paragraphsList.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 100, after: 100 },
      children: [
        new TextRun({
          text: isCV2345
            ? 'KẾ HOẠCH BÀI DẠY (THEO CÔNG VĂN 2345/BGDĐT-GDTH)'
            : 'KẾ HOẠCH BÀI DẠY (THEO CÔNG VĂN 5512/BGDĐT-GDTrH)',
          font: FONT_FAMILY,
          size: 24,
          italics: true,
          color: '4B5563',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 160 },
      children: [
        new TextRun({
          text: lessonName.toUpperCase(),
          font: FONT_FAMILY,
          size: 32, // 16pt
          bold: true,
          color: COLOR_PRIMARY,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 240 },
      children: [
        new TextRun({
          text: `Môn học: ${subjectName} • Lớp: ${gradeClass} • Thời lượng: ${periods}`,
          font: FONT_FAMILY,
          size: 24,
          bold: true,
          color: '374151',
        }),
      ],
    })
  );

  // 2. Section I: Mục tiêu bài dạy / Yêu cầu cần đạt
  const sectionITitle = isCV2345
    ? 'I. YÊU CẦU CẦN ĐẠT'
    : 'I. MỤC TIÊU BÀI DẠY';
  paragraphsList.push(createSectionHeading(sectionITitle));

  paragraphsList.push(createSubHeading('1. Về kiến thức:'));
  paragraphsList.push(
    createBodyParagraph(
      customSections.objectives ||
        '- Nêu được các khái niệm, nguyên lí và nội dung cốt lõi của bài học theo yêu cầu cần đạt của Chương trình GDPT 2018.'
    )
  );

  paragraphsList.push(createSubHeading('2. Về năng lực:'));
  paragraphsList.push(createBodyParagraph('a) Năng lực chung:', true));
  paragraphsList.push(
    createBodyParagraph(
      '- Tự chủ và tự học: Chủ động thực hiện các nhiệm vụ học tập được giao, tìm tòi khám phá kiến thức mới.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Giao tiếp và hợp tác: Tự tin trao đổi, thảo luận nhóm để hoàn thành nhiệm vụ và chia sẻ kết quả với các bạn.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Giải quyết vấn đề và sáng tạo: Biết vận dụng kiến thức bài học để xử lý tình huống thực tiễn.'
    )
  );

  paragraphsList.push(createBodyParagraph('b) Năng lực đặc thù & Năng lực số (Đã tích hợp chuẩn AI):', true));
  paragraphsList.push(createBodyParagraph(digitalCompetency));

  paragraphsList.push(createSubHeading('3. Về phẩm chất:'));
  paragraphsList.push(
    createBodyParagraph(
      '- Chăm chỉ: Tích cực phát biểu, nghiêm túc hoàn thiện phiếu bài tập và thực hành.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Trách nhiệm: Có ý thức bảo quản thiết bị, học liệu và tôn trọng ý kiến các thành viên trong nhóm.'
    )
  );

  // 3. Section II: Thiết bị dạy học và học liệu
  const sectionIITitle = isCV2345
    ? 'II. ĐỒ DÙNG DẠY HỌC'
    : 'II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU';
  paragraphsList.push(createSectionHeading(sectionIITitle));

  paragraphsList.push(createSubHeading('1. Chuẩn bị của Giáo viên:'));
  paragraphsList.push(
    createBodyParagraph(
      '- Kế hoạch bài dạy, bài giảng điện tử (PowerPoint), tivi/máy chiếu, phiếu học tập số 1 & 2.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Tranh ảnh trực quan, học liệu số và các video tình huống mở đầu.'
    )
  );

  paragraphsList.push(createSubHeading('2. Chuẩn bị của Học sinh:'));
  paragraphsList.push(
    createBodyParagraph(
      '- Sách giáo khoa, vở ghi, đồ dùng học tập cá nhân, nghiên cứu trước nội dung bài mới.'
    )
  );

  // 4. Section III: Chuỗi các hoạt động học
  const sectionIIITitle = isCV2345
    ? 'III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU'
    : 'III. TIẾN TRÌNH DẠY HỌC';
  paragraphsList.push(createSectionHeading(sectionIIITitle));

  // Activity 1: Mở đầu / Khởi động
  paragraphsList.push(createSubHeading('1. Hoạt động 1: Mở đầu / Khởi động (khoảng 5 - 7 phút)'));
  paragraphsList.push(
    createBodyParagraph(
      'a) Mục tiêu: Tạo tâm thế hứng thú, gợi mở vấn đề và kết nối kiến thức đã có với bài học mới.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'b) Nội dung: Học sinh tham gia trò chơi khởi động hoặc quan sát tình huống thực tế để phát hiện câu hỏi vấn đề.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'c) Sản phẩm: Câu trả lời, dự đoán của học sinh về vấn đề bài học.'
    )
  );
  paragraphsList.push(createBodyParagraph('d) Tổ chức thực hiện (Đủ 4 bước chuẩn CV 5512):', true));
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 1 (Chuyển giao nhiệm vụ): GV phổ biến luật chơi/tình huống và giao câu hỏi gợi mở.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 2 (Thực hiện nhiệm vụ): HS suy nghĩ độc lập, trao đổi theo cặp để tìm câu trả lời.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 3 (Báo cáo, thảo luận): Đại diện một số HS phát biểu, các HS khác nhận xét, bổ sung.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 4 (Kết luận, nhận định): GV nhận xét, chốt vấn đề và dẫn dắt vào bài mới.'
    )
  );

  // Activity 2: Hình thành kiến thức mới / Khám phá
  paragraphsList.push(createSubHeading('2. Hoạt động 2: Hình thành kiến thức mới (khoảng 15 - 20 phút)'));
  paragraphsList.push(
    createBodyParagraph(
      'a) Mục tiêu: Học sinh tự chiếm lĩnh kiến thức cốt lõi thông qua việc nghiên cứu SGK và học liệu.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'b) Nội dung: Học sinh đọc SGK, thảo luận nhóm để trả lời các câu hỏi trong phiếu học tập số 1.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'c) Sản phẩm: Kết quả bài làm trên phiếu học tập, sơ đồ tư duy hoặc phần trình bày của các nhóm.'
    )
  );
  paragraphsList.push(createBodyParagraph('d) Tổ chức thực hiện:', true));
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 1 (Chuyển giao nhiệm vụ): GV chia lớp thành 4 nhóm, phát phiếu học tập và quy định thời gian thảo luận (7 phút).'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 2 (Thực hiện nhiệm vụ): HS nghiên cứu SGK, thảo luận nhóm ghi kết quả vào bảng nhóm; GV quan sát, hỗ trợ kịp thời các nhóm gặp khó khăn.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 3 (Báo cáo, thảo luận): Đại diện nhóm báo cáo sản phẩm; các nhóm khác phản biện, đặt câu hỏi làm rõ.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 4 (Kết luận, nhận định): GV chính xác hóa kiến thức, hướng dẫn HS ghi nhớ các điểm trọng tâm.'
    )
  );

  // Activity 3: Luyện tập / Thực hành
  paragraphsList.push(createSubHeading('3. Hoạt động 3: Luyện tập / Thực hành (khoảng 10 - 12 phút)'));
  paragraphsList.push(
    createBodyParagraph(
      'a) Mục tiêu: Củng cố, khắc sâu kiến thức vừa học thông qua hệ thống bài tập thực hành.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'b) Nội dung: HS làm việc cá nhân hoàn thành bài tập củng cố và bài tập tình huống trong phiếu học tập số 2.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'c) Sản phẩm: Lời giải, đáp án của học sinh được ghi vào vở bài tập.'
    )
  );
  paragraphsList.push(createBodyParagraph('d) Tổ chức thực hiện:', true));
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 1 (Chuyển giao nhiệm vụ): GV giao bài tập, nêu rõ tiêu chí đánh giá và thời gian hoàn thành.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 2 (Thực hiện nhiệm vụ): HS làm bài cá nhân; GV theo dõi, nhắc nhở và chấm điểm nhanh một số bài mẫu.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 3 (Báo cáo, thảo luận): Tổ chức đổi chéo bài để chấm đồng đẳng, gọi HS lên bảng trình bày.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 4 (Kết luận, nhận định): GV công bố đáp án chuẩn, giải thích các lỗi sai thường gặp và tuyên dương HS làm tốt.'
    )
  );

  // Activity 4: Vận dụng / Mở rộng
  paragraphsList.push(createSubHeading('4. Hoạt động 4: Vận dụng / Mở rộng (khoảng 3 - 5 phút giao việc)'));
  paragraphsList.push(
    createBodyParagraph(
      'a) Mục tiêu: Phát triển năng lực vận dụng kiến thức bài học để giải quyết vấn đề thực tiễn.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'b) Nội dung: Nhiệm vụ tìm tòi mở rộng gắn liền với đời sống thực tế gia đình và xã hội.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      'c) Sản phẩm: Báo cáo kết quả tìm hiểu (bản thu hoạch, video ngắn hoặc sản phẩm số) nộp vào tiết học sau.'
    )
  );
  paragraphsList.push(createBodyParagraph('d) Tổ chức thực hiện:', true));
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 1 (Chuyển giao nhiệm vụ): GV hướng dẫn yêu cầu nhiệm vụ về nhà và tiêu chí đánh giá sản phẩm.'
    )
  );
  paragraphsList.push(
    createBodyParagraph(
      '- Bước 2: HS ghi nhận nhiệm vụ, có thể làm việc cá nhân hoặc lập nhóm thực hiện ngoài giờ lên lớp.'
    )
  );

  // 5. Section IV (Optional for CV 2345): Điều chỉnh sau bài dạy
  if (isCV2345) {
    paragraphsList.push(createSectionHeading('IV. ĐIỀU CHỈNH SAU BÀI DẠY'));
    paragraphsList.push(
      createBodyParagraph(
        customSections.adjustments ||
          '.......................................................................................................................................................\n.......................................................................................................................................................'
      )
    );
  }

  // Construct Document with A4 margins
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1134, // ~2.0 cm (1134 dxa)
              bottom: 1134, // ~2.0 cm
              left: 1701, // ~3.0 cm
              right: 850, // ~1.5 cm
            },
          },
        },
        children: [headerTable, ...paragraphsList],
      },
    ],
  });

  return await Packer.toBuffer(doc);
}

function extractLessonTitle(doc: DocumentIR): string {
  if (!doc.paragraphs || doc.paragraphs.length === 0) return '';
  for (const p of doc.paragraphs.slice(0, 10)) {
    const text = p.text.trim();
    const match = text.match(/b[aà]i\s*(\d+[a-zA-Z]?)?\s*[:\.\-–—]?\s*(.+)/i);
    if (match) {
      return match[0];
    }
  }
  return '';
}

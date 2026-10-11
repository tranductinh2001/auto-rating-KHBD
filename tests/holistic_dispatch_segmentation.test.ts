import { DocumentIR, Paragraph } from '../src/types/document';
import { detectLessonPlanSections } from '../src/lib/pdf-parser/section-detector';
import { evaluateAllRules, findActivityProcessAnchor, findLastActivityAnchor, findMaterialAnchor, findObjectiveAnchor } from '../src/lib/rules/evaluator';
import { getEnabledRules } from '../src/lib/rules/registry';
import {
  POLICY_CV5512_STANDARD,
  POLICY_CV2345_TIEU_HOC,
  loadPolicyForDispatch,
  savePolicyForDispatch,
} from '../src/types/section-config';

describe('Holistic Lesson Plan Segmentation & Dual Dispatch Evaluation', () => {
  // Test Case 1: Multi-page lesson plan where Page 1 has ONLY objectives & equipment,
  // and activity organization is situated on later pages (Page 2 and 3/last page).
  test('User Bug Fix: Page 1 with objectives must NOT be falsely flagged with missing activity errors when activities exist on later/last pages', () => {
    const mockDocument: DocumentIR = {
      documentId: 'doc_multipage_001',
      metadata: {
        filename: 'GiaoAn_HinhHoc_Lop7.pdf',
        pageCount: 3,
        fileSize: 102400,
        hash: 'hash123',
      },
      pages: [
        { pageNumber: 1, width: 595, height: 842, rotation: 0 },
        { pageNumber: 2, width: 595, height: 842, rotation: 0 },
        { pageNumber: 3, width: 595, height: 842, rotation: 0 },
      ],
      sections: [],
      paragraphs: [
        // Page 1: Only Header, I. Mục tiêu, II. Thiết bị
        {
          id: 'p_0001',
          page: 1,
          type: 'paragraph',
          text: 'TRƯỜNG THCS NGUYỄN DU - TỔ TOÁN - TIN. KẾ HOẠCH BÀI DẠY MÔN TOÁN 7',
          bbox: { x: 50, y: 50, width: 500, height: 20 },
        },
        {
          id: 'p_0002',
          page: 1,
          type: 'heading_1',
          text: 'I. MỤC TIÊU BÀI HỌC',
          bbox: { x: 50, y: 80, width: 300, height: 20 },
        },
        {
          id: 'p_0003',
          page: 1,
          type: 'paragraph',
          text: '1. Về kiến thức: Học sinh nhận biết và giải thích được định lý tổng ba góc trong một tam giác.',
          bbox: { x: 50, y: 110, width: 500, height: 30 },
        },
        {
          id: 'p_0004',
          page: 1,
          type: 'paragraph',
          text: '2. Về năng lực: Năng lực tự chủ và tự học, năng lực giao tiếp và hợp tác nhóm khi thảo luận.',
          bbox: { x: 50, y: 150, width: 500, height: 30 },
        },
        {
          id: 'p_0005',
          page: 1,
          type: 'paragraph',
          text: '3. Về phẩm chất: Rèn luyện tính chăm chỉ, cẩn thận và tinh thần trách nhiệm trong học tập.',
          bbox: { x: 50, y: 190, width: 500, height: 30 },
        },
        {
          id: 'p_0006',
          page: 1,
          type: 'heading_1',
          text: 'II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU',
          bbox: { x: 50, y: 230, width: 300, height: 20 },
        },
        {
          id: 'p_0007',
          page: 1,
          type: 'paragraph',
          text: '1. Giáo viên: Máy chiếu, bài giảng PowerPoint, 6 phiếu học tập số 1.\n2. Học sinh: SGK, vở ghi, thước đo góc.',
          bbox: { x: 50, y: 260, width: 500, height: 30 },
        },

        // Page 2: III. Tiến trình dạy học -> Hoạt động 1, Hoạt động 2
        {
          id: 'p_0008',
          page: 2,
          type: 'heading_1',
          text: 'III. TIẾN TRÌNH DẠY HỌC',
          bbox: { x: 50, y: 50, width: 300, height: 20 },
        },
        {
          id: 'p_0009',
          page: 2,
          type: 'heading_2',
          text: '1. Hoạt động 1: Mở đầu / Khởi động (5 phút)',
          bbox: { x: 50, y: 80, width: 400, height: 20 },
        },
        {
          id: 'p_0010',
          page: 2,
          type: 'paragraph',
          text: 'a) Mục tiêu: Tạo tâm thế hứng thú vào bài học.\nb) Tổ chức thực hiện: GV cho học sinh tham gia trò chơi đố vui ghép góc tam giác. HS làm việc theo cặp đôi và trả lời câu hỏi.',
          bbox: { x: 50, y: 110, width: 500, height: 40 },
        },
        {
          id: 'p_0011',
          page: 2,
          type: 'heading_2',
          text: '2. Hoạt động 2: Hình thành kiến thức mới / Khám phá (18 phút)',
          bbox: { x: 50, y: 160, width: 400, height: 20 },
        },
        {
          id: 'p_0012',
          page: 2,
          type: 'paragraph',
          text: 'Bước 1: Giao nhiệm vụ: GV phát giấy vẽ hình tam giác và yêu cầu đo 3 góc.\nBước 2: HS thực hiện nhiệm vụ: Thảo luận nhóm 4, cắt ghép 3 góc.\nBước 3: Báo cáo: Đại diện nhóm dán kết quả lên bảng.\nBước 4: Kết luận: GV chốt định lý tổng 3 góc bằng 180 độ.',
          bbox: { x: 50, y: 190, width: 500, height: 60 },
        },

        // Page 3 (Last page): Hoạt động 3 Luyện tập, Hoạt động 4 Vận dụng
        {
          id: 'p_0013',
          page: 3,
          type: 'heading_2',
          text: '3. Hoạt động 3: Luyện tập / Thực hành (15 phút)',
          bbox: { x: 50, y: 50, width: 400, height: 20 },
        },
        {
          id: 'p_0014',
          page: 3,
          type: 'paragraph',
          text: 'Học sinh hoàn thành bài tập 1 và 2 trong SGK vào vở bài tập. GV quan sát và hỗ trợ học sinh.',
          bbox: { x: 50, y: 80, width: 500, height: 40 },
        },
        {
          id: 'p_0015',
          page: 3,
          type: 'heading_2',
          text: '4. Hoạt động 4: Vận dụng / Mở rộng (7 phút)',
          bbox: { x: 50, y: 130, width: 400, height: 20 },
        },
        {
          id: 'p_0016',
          page: 3,
          type: 'paragraph',
          text: 'Vận dụng tính góc của mái nhà trong thực tế đời sống. Học sinh viết bài thu hoạch ngắn.',
          bbox: { x: 50, y: 160, width: 500, height: 40 },
        },
      ],
      tables: [],
      activities: [], // Notice: pdf parser extracted 0 explicit activity IRs (e.g. from plain text/docx converted)
      semanticLabels: [],
      reviews: [],
      annotations: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Holistic Section Detection Check
    const detectedSections = detectLessonPlanSections(mockDocument, POLICY_CV5512_STANDARD.sections);
    
    const secKhoiDong = detectedSections.find((s) => s.key === 'khoi_dong');
    const secKhamPha = detectedSections.find((s) => s.key === 'kham_pha');
    const secLuyenTap = detectedSections.find((s) => s.key === 'luyen_tap');
    const secVanDung = detectedSections.find((s) => s.key === 'van_dung');

    expect(secKhoiDong).toBeDefined();
    expect(secKhoiDong?.isDetected).toBe(true);
    expect(secKhoiDong?.startPage).toBe(2); // Page 2, NOT Page 1!

    expect(secKhamPha).toBeDefined();
    expect(secKhamPha?.isDetected).toBe(true);
    expect(secKhamPha?.startPage).toBe(2);

    expect(secLuyenTap).toBeDefined();
    expect(secLuyenTap?.isDetected).toBe(true);
    expect(secLuyenTap?.startPage).toBe(3); // On last page (page 3)

    expect(secVanDung).toBeDefined();
    expect(secVanDung?.isDetected).toBe(true);
    expect(secVanDung?.startPage).toBe(3); // On last page (page 3)

    // 2. Holistic Rule Evaluation Check
    const ruleResults = evaluateAllRules(mockDocument, [], getEnabledRules());
    
    // Ensure that NO activity issues target p_0001 (Page 1)
    const activityResult = ruleResults.find((r) => r.ruleId === 'activity_001');
    expect(activityResult).toBeDefined();
    expect(activityResult?.pass).toBe(true); // Activities exist on page 2 and 3!

    for (const res of ruleResults) {
      for (const issue of res.issues) {
        if (/hoạt động|khoi_dong|kham_pha|luyen_tap|van_dung|gv_action|hs_action/i.test(issue.message)) {
          expect(issue.targetId).not.toBe('p_0001');
        }
      }
    }

    // 3. Anchors test
    const processAnchor = findActivityProcessAnchor(mockDocument);
    expect(processAnchor).toBe('p_0008'); // 'III. TIẾN TRÌNH DẠY HỌC' on Page 2!
    
    const lastAnchor = findLastActivityAnchor(mockDocument);
    expect(lastAnchor).toBe('p_0016'); // End of document on Page 3!
  });

  // Test Case 2: Tiểu học (Công văn 2345/BGDĐT) Detection & Persistence
  test('CV 2345 (Tiểu Học) Phụ lục 3 structure detection and separate policy persistence', () => {
    const mockTieuHocDoc: DocumentIR = {
      documentId: 'doc_tieuhoc_001',
      metadata: {
        filename: 'GiaoAn_Toan3_CV2345.pdf',
        pageCount: 2,
        fileSize: 50000,
        hash: 'hash456',
      },
      pages: [
        { pageNumber: 1, width: 595, height: 842, rotation: 0 },
        { pageNumber: 2, width: 595, height: 842, rotation: 0 },
      ],
      sections: [],
      paragraphs: [
        {
          id: 'p_01',
          page: 1,
          type: 'heading_1',
          text: '1. YÊU CẦU CẦN ĐẠT',
          bbox: { x: 50, y: 50, width: 300, height: 20 },
        },
        {
          id: 'p_02',
          page: 1,
          type: 'paragraph',
          text: 'Học sinh thực hiện được phép nhân số có hai chữ số với số có một chữ số.',
          bbox: { x: 50, y: 80, width: 500, height: 30 },
        },
        {
          id: 'p_03',
          page: 1,
          type: 'heading_1',
          text: '2. ĐỒ DÙNG DẠY HỌC',
          bbox: { x: 50, y: 120, width: 300, height: 20 },
        },
        {
          id: 'p_04',
          page: 1,
          type: 'paragraph',
          text: 'Giáo viên: Bảng phụ, bộ thẻ số. Học sinh: Bảng con, SGK Toán 3.',
          bbox: { x: 50, y: 150, width: 500, height: 30 },
        },
        {
          id: 'p_05',
          page: 2,
          type: 'heading_1',
          text: '3. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU',
          bbox: { x: 50, y: 50, width: 400, height: 20 },
        },
        {
          id: 'p_06',
          page: 2,
          type: 'heading_2',
          text: 'Hoạt động Mở đầu: Khởi động, kết nối',
          bbox: { x: 50, y: 80, width: 400, height: 20 },
        },
        {
          id: 'p_07',
          page: 2,
          type: 'paragraph',
          text: 'Hát bài hát vui nhộn và ôn lại bảng nhân 2.',
          bbox: { x: 50, y: 110, width: 500, height: 20 },
        },
        {
          id: 'p_08',
          page: 2,
          type: 'heading_2',
          text: 'Hoạt động Hình thành kiến thức mới (Khám phá)',
          bbox: { x: 50, y: 140, width: 400, height: 20 },
        },
        {
          id: 'p_09',
          page: 2,
          type: 'heading_2',
          text: 'Hoạt động Luyện tập, thực hành',
          bbox: { x: 50, y: 180, width: 400, height: 20 },
        },
        {
          id: 'p_10',
          page: 2,
          type: 'heading_2',
          text: 'Hoạt động Vận dụng, trải nghiệm',
          bbox: { x: 50, y: 220, width: 400, height: 20 },
        },
        {
          id: 'p_11',
          page: 2,
          type: 'heading_1',
          text: '4. ĐIỀU CHỈNH SAU BÀI DẠY',
          bbox: { x: 50, y: 260, width: 300, height: 20 },
        },
        {
          id: 'p_12',
          page: 2,
          type: 'paragraph',
          text: 'Học sinh thao tác bảng con tốt, một số em cần rèn thêm cách nhớ khi nhân.',
          bbox: { x: 50, y: 290, width: 500, height: 20 },
        },
      ],
      tables: [],
      activities: [],
      semanticLabels: [],
      reviews: [],
      annotations: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const detected = detectLessonPlanSections(mockTieuHocDoc, POLICY_CV2345_TIEU_HOC.sections);

    const mucTieuSec = detected.find((s) => s.key === 'muc_tieu');
    const thietBiSec = detected.find((s) => s.key === 'thiet_bi');
    const dieuChinhSec = detected.find((s) => s.key === 'dieu_chinh');

    expect(mucTieuSec?.isDetected).toBe(true);
    expect(mucTieuSec?.startPage).toBe(1);

    expect(thietBiSec?.isDetected).toBe(true);
    expect(thietBiSec?.startPage).toBe(1);

    expect(dieuChinhSec?.isDetected).toBe(true);
    expect(dieuChinhSec?.startPage).toBe(2);

    // Verify storage functions
    const cv5512Policy = loadPolicyForDispatch('CV_5512');
    const cv2345Policy = loadPolicyForDispatch('CV_2345');

    expect(cv5512Policy.dispatchType).toBe('CV_5512');
    expect(cv2345Policy.dispatchType).toBe('CV_2345');
    expect(cv2345Policy.sections.some((s) => s.key === 'dieu_chinh')).toBe(true);
  });

  // Test Case 4: User Bug Fix - 3-page lesson plan where "Đồ dùng dạy học" is situated on Page 2
  // Must NOT report missing equipment on Page 1, and hover/target must NEVER point to lesson title (p_0001)
  test('User Bug Fix: Equipment on Page 2 must be detected on Page 2, never reported missing on Page 1, and never hover onto lesson title (p_0001)', () => {
    const mock3PageDoc: DocumentIR = {
      documentId: 'doc_page2_materials',
      metadata: {
        filename: 'GiaoAn_Toan4_HinhBinhHanh.docx',
        pageCount: 3,
        fileSize: 85000,
        hash: 'hash_toan4',
      },
      pages: [
        { pageNumber: 1, width: 595, height: 842, rotation: 0 },
        { pageNumber: 2, width: 595, height: 842, rotation: 0 },
        { pageNumber: 3, width: 595, height: 842, rotation: 0 },
      ],
      sections: [],
      paragraphs: [
        // Page 1: Lesson Title (đầu bài) & Objectives (Yêu cầu cần đạt)
        {
          id: 'p_0001',
          page: 1,
          type: 'heading_1',
          text: 'TRƯỜNG TIỂU HỌC NGUYỄN TRÃI - KẾ HOẠCH BÀI DẠY MÔN TOÁN LỚP 4: BÀI 20: HÌNH BÌNH HÀNH',
          bbox: { x: 50, y: 50, width: 500, height: 25 },
        },
        {
          id: 'p_0002',
          page: 1,
          type: 'heading_1',
          text: 'I. YÊU CẦU CẦN ĐẠT (MỤC TIÊU)',
          bbox: { x: 50, y: 85, width: 350, height: 20 },
        },
        {
          id: 'p_0003',
          page: 1,
          type: 'paragraph',
          text: '1. Năng lực đặc thù: Nhận biết được hình bình hành, hai cặp cạnh đối diện song song và bằng nhau.',
          bbox: { x: 50, y: 115, width: 500, height: 25 },
        },
        {
          id: 'p_0004',
          page: 1,
          type: 'paragraph',
          text: '2. Năng lực chung: Năng lực tự chủ, tự học; giao tiếp và hợp tác nhóm khi thảo luận.',
          bbox: { x: 50, y: 145, width: 500, height: 25 },
        },
        {
          id: 'p_0005',
          page: 1,
          type: 'paragraph',
          text: '3. Phẩm chất: Chăm chỉ thực hành, trách nhiệm trong các nhiệm vụ học tập tập thể.',
          bbox: { x: 50, y: 175, width: 500, height: 25 },
        },

        // Page 2: II. ĐỒ DÙNG DẠY HỌC (Material on Page 2!) & Process start
        {
          id: 'p_0006',
          page: 2,
          type: 'heading_1',
          text: 'II. ĐỒ DÙNG DẠY HỌC',
          bbox: { x: 50, y: 50, width: 300, height: 20 },
        },
        {
          id: 'p_0007',
          page: 2,
          type: 'paragraph',
          text: '1. Giáo viên: Máy tính, tivi kết nối mạng, các mô hình hình bình hành trực quan, phiếu học tập A4.',
          bbox: { x: 50, y: 75, width: 500, height: 30 },
        },
        {
          id: 'p_0008',
          page: 2,
          type: 'paragraph',
          text: '2. Học sinh: SGK, vở bài tập, thước kẻ có vạch chia, bút chì, giấy thủ công kéo cắt.',
          bbox: { x: 50, y: 110, width: 500, height: 30 },
        },
        {
          id: 'p_0009',
          page: 2,
          type: 'heading_1',
          text: 'III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU',
          bbox: { x: 50, y: 150, width: 350, height: 20 },
        },
        {
          id: 'p_0010',
          page: 2,
          type: 'heading_2',
          text: '1. Hoạt động 1: Mở đầu / Khởi động (5 phút)',
          bbox: { x: 50, y: 175, width: 350, height: 20 },
        },
        {
          id: 'p_0011',
          page: 2,
          type: 'paragraph',
          text: 'Giáo viên tổ chức trò chơi Đố bạn nhận diện các hình đã học (hình chữ nhật, hình vuông). Học sinh hào hứng tham gia.',
          bbox: { x: 50, y: 200, width: 500, height: 30 },
        },

        // Page 3: Activity 2, Activity 3, Activity 4
        {
          id: 'p_0012',
          page: 3,
          type: 'heading_2',
          text: '2. Hoạt động 2: Hình thành kiến thức mới / Khám phá (15 phút)',
          bbox: { x: 50, y: 50, width: 400, height: 20 },
        },
        {
          id: 'p_0013',
          page: 3,
          type: 'paragraph',
          text: 'Học sinh quan sát mô hình khung hình, nhận xét đặc điểm các cạnh. Giáo viên kết luận định nghĩa hình bình hành.',
          bbox: { x: 50, y: 75, width: 500, height: 30 },
        },
        {
          id: 'p_0014',
          page: 3,
          type: 'heading_2',
          text: '3. Hoạt động 3: Luyện tập, thực hành (12 phút)',
          bbox: { x: 50, y: 110, width: 400, height: 20 },
        },
        {
          id: 'p_0015',
          page: 3,
          type: 'paragraph',
          text: 'Học sinh làm Bài tập 1 và Bài tập 2 trong SGK vào vở. Giáo viên quan sát, giúp đỡ học sinh lúng túng.',
          bbox: { x: 50, y: 135, width: 500, height: 30 },
        },
        {
          id: 'p_0016',
          page: 3,
          type: 'heading_2',
          text: '4. Hoạt động 4: Vận dụng, trải nghiệm (8 phút)',
          bbox: { x: 50, y: 170, width: 400, height: 20 },
        },
        {
          id: 'p_0017',
          page: 3,
          type: 'paragraph',
          text: 'Học sinh tìm các đồ vật thực tế có dạng hình bình hành trong lớp học và ở gia đình.',
          bbox: { x: 50, y: 195, width: 500, height: 30 },
        },
      ],
      tables: [],
      activities: [],
      semanticLabels: [],
      reviews: [],
      annotations: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Run section detection
    const detected = detectLessonPlanSections(mock3PageDoc, POLICY_CV2345_TIEU_HOC.sections);

    const thietBiSec = detected.find((s) => s.key === 'thiet_bi');
    const mucTieuSec = detected.find((s) => s.key === 'muc_tieu');

    // Objectives should be on Page 1
    expect(mucTieuSec?.isDetected).toBe(true);
    expect(mucTieuSec?.startPage).toBe(1);

    // CRITICAL ASSERTION: Equipment is on Page 2, NOT missing, NOT on Page 1!
    expect(thietBiSec).toBeDefined();
    expect(thietBiSec?.isDetected).toBe(true);
    expect(thietBiSec?.startPage).toBe(2);
    expect(thietBiSec?.endPage).toBe(2);
    expect(thietBiSec?.headingParagraphId).toBe('p_0006');
    expect(thietBiSec?.paragraphs.map((p) => p.id)).toContain('p_0006');
    expect(thietBiSec?.paragraphs.map((p) => p.id)).toContain('p_0007');
    expect(thietBiSec?.paragraphs.map((p) => p.id)).toContain('p_0008');

    // 2. Test findMaterialAnchor: MUST return Page 2 paragraph, NEVER p_0001 (lesson title)!
    const materialAnchor = findMaterialAnchor(mock3PageDoc);
    expect(materialAnchor).toBe('p_0006');
    expect(materialAnchor).not.toBe('p_0001');

    // 3. Test findObjectiveAnchor: MUST return p_0002 or objective paragraph, NEVER p_0001 (title)!
    const objectiveAnchor = findObjectiveAnchor(mock3PageDoc);
    expect(objectiveAnchor).toBe('p_0002');
    expect(objectiveAnchor).not.toBe('p_0001');

    // 4. Test evaluateAllRules: Equipment rule should evaluate properly with NO issues pointing to p_0001
    const rules = getEnabledRules();
    const results = evaluateAllRules(mock3PageDoc, [], rules);

    const matResult = results.find((r) => r.ruleId === 'material_001');
    expect(matResult).toBeDefined();
    expect(matResult?.score).toBe(10); // Has both digital (tivi, may tinh) and handouts (phieu hoc tap, mo hinh)
    expect(matResult?.pass).toBe(true);

    // Verify that NO rule issues in the entire result point to p_0001
    for (const res of results) {
      for (const issue of res.issues) {
        if (/đồ dùng|thiết bị|học liệu|hoạt động/i.test(issue.message)) {
          expect(issue.targetId).not.toBe('p_0001');
        }
      }
    }
  });

  // Test Case 5: Missing Equipment Edge Case - When equipment is truly absent
  // Anchor must point after objectives, NEVER to lesson title (p_0001)!
  test('Edge Case: Truly missing equipment must anchor after objectives, NEVER to lesson title (p_0001)', () => {
    const mockDocWithoutEquipment: DocumentIR = {
      documentId: 'doc_no_equipment',
      metadata: {
        filename: 'GiaoAn_KhongThietBi.docx',
        pageCount: 2,
        fileSize: 45000,
        hash: 'hash_no_eq',
      },
      pages: [
        { pageNumber: 1, width: 595, height: 842, rotation: 0 },
        { pageNumber: 2, width: 595, height: 842, rotation: 0 },
      ],
      sections: [],
      paragraphs: [
        {
          id: 'p_0001',
          page: 1,
          type: 'heading_1',
          text: 'TRƯỜNG THCS BÀI 1: TẬP HỢP',
          bbox: { x: 50, y: 50, width: 500, height: 25 },
        },
        {
          id: 'p_0002',
          page: 1,
          type: 'heading_1',
          text: 'I. MỤC TIÊU BÀI DẠY',
          bbox: { x: 50, y: 85, width: 350, height: 20 },
        },
        {
          id: 'p_0003',
          page: 1,
          type: 'paragraph',
          text: '1. Kiến thức: Học sinh nắm được khái niệm tập hợp, phần tử của tập hợp.',
          bbox: { x: 50, y: 115, width: 500, height: 25 },
        },
        {
          id: 'p_0004',
          page: 1,
          type: 'paragraph',
          text: '2. Năng lực và phẩm chất: Rèn luyện tư duy logic và tính tự giác.',
          bbox: { x: 50, y: 145, width: 500, height: 25 },
        },
        {
          id: 'p_0005',
          page: 2,
          type: 'heading_1',
          text: 'III. TIẾN TRÌNH DẠY HỌC',
          bbox: { x: 50, y: 50, width: 350, height: 20 },
        },
      ],
      tables: [],
      activities: [],
      semanticLabels: [],
      reviews: [],
      annotations: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const anchor = findMaterialAnchor(mockDocWithoutEquipment);
    // Anchor should point right after objectives (e.g. p_0004 or p_0005), NEVER p_0001!
    expect(anchor).not.toBe('p_0001');
    expect(['p_0004', 'p_0005']).toContain(anchor);
  });
});

'use client';

import { useState, useCallback, useMemo } from 'react';
import { DocumentIR } from '@/types/document';
import { Review } from '@/types/review';
import { DispatchType } from '@/types/section-config';
import {
  Sparkles,
  Download,
  RotateCcw,
  CheckCircle,
  FileText,
  Sliders,
  ChevronDown,
  ChevronUp,
  Award,
  Layers,
  Edit3,
  Save,
  BookOpen,
} from 'lucide-react';

interface LessonPlanEditorProps {
  document: DocumentIR;
  reviews: Review[];
  dispatchType: DispatchType;
  onSwitchToViewer: () => void;
}

export default function LessonPlanEditor({
  document,
  reviews,
  dispatchType,
  onSwitchToViewer,
}: LessonPlanEditorProps) {
  const isCV2345 = dispatchType === 'CV_2345';

  // Extract initial lesson title
  const initialLessonName = useMemo(() => {
    for (const p of document.paragraphs.slice(0, 10)) {
      const match = p.text.match(/b[aà]i\s*(\d+[a-zA-Z]?)?\s*[:\.\-–—]?\s*(.+)/i);
      if (match) return match[0];
    }
    return document.metadata.filename?.replace(/\.[^/.]+$/, '') || 'KẾ HOẠCH BÀI DẠY CHUẨN';
  }, [document]);

  // Editor states
  const [schoolName, setSchoolName] = useState('TRƯỜNG TH & THCS ĐĂK TRÔI');
  const [departmentName, setDepartmentName] = useState('TỔ KHOA HỌC TỰ NHIÊN');
  const [teacherName, setTeacherName] = useState('Giáo viên bộ môn');
  const [lessonName, setLessonName] = useState(initialLessonName);
  const [subjectName, setSubjectName] = useState('Tin học');
  const [gradeClass, setGradeClass] = useState('9');
  const [periods, setPeriods] = useState('2 tiết');

  // Content sections
  const [objectivesKnowledge, setObjectivesKnowledge] = useState(
    '- Nêu được các khái niệm, quy tắc và kiến thức trọng tâm của bài học theo yêu cầu cần đạt của Chương trình GDPT 2018.'
  );
  const [objectivesCompetency, setObjectivesCompetency] = useState(
    '- Năng lực tự chủ và tự học: Tự giác tìm tòi, nghiên cứu SGK và tài liệu học tập.\n- Năng lực giao tiếp và hợp tác: Tích cực thảo luận nhóm, biết lắng nghe và phản biện tích cực.'
  );
  const [objectivesNLS, setObjectivesNLS] = useState(
    '- Năng lực số (NLS 1.1, NLS 2.3): Biết tìm kiếm, chọn lọc và chia sẻ thông tin an toàn trên không gian số; sử dụng thiết bị và phần mềm tạo sản phẩm học tập số cá nhân.'
  );
  const [objectivesQualities, setObjectivesQualities] = useState(
    '- Chăm chỉ, có trách nhiệm với nhiệm vụ học tập của nhóm và bảo vệ thiết bị, đồ dùng học tập.'
  );

  const [teacherMaterials, setTeacherMaterials] = useState(
    '- Kế hoạch bài dạy, bài giảng điện tử (PowerPoint), tivi/máy chiếu, phiếu học tập số 1 & 2.'
  );
  const [studentMaterials, setStudentMaterials] = useState(
    '- Sách giáo khoa, vở ghi, đồ dùng học tập cá nhân, nghiên cứu trước nội dung bài mới.'
  );

  // 4 Activities
  const [act1Title, setAct1Title] = useState('Hoạt động 1: Mở đầu / Khởi động (khoảng 5 - 7 phút)');
  const [act1Content, setAct1Content] = useState(
    'a) Mục tiêu: Kích hoạt kiến thức nền tảng, tạo tâm thế hào hứng và dẫn nhập vào bài mới.\nb) Nội dung: Tham gia trò chơi khởi động hoặc giải quyết tình huống xuất phát.\nc) Sản phẩm: Câu trả lời, phương án dự đoán của học sinh.\nd) Tổ chức thực hiện: Đủ 4 bước (Chuyển giao nhiệm vụ -> Thực hiện -> Báo cáo thảo luận -> Kết luận nhận định).'
  );

  const [act2Title, setAct2Title] = useState('Hoạt động 2: Hình thành kiến thức mới / Khám phá (khoảng 15 - 20 phút)');
  const [act2Content, setAct2Content] = useState(
    'a) Mục tiêu: Học sinh tự chiếm lĩnh kiến thức trọng tâm của bài qua nghiên cứu học liệu.\nb) Nội dung: Đọc SGK, làm việc nhóm hoàn thành phiếu học tập số 1.\nc) Sản phẩm: Bảng kết quả bài làm của các nhóm trên giấy A0 hoặc phiếu học tập.\nd) Tổ chức thực hiện: Giáo viên giao nhiệm vụ và quan sát hỗ trợ; các nhóm báo cáo và nhận xét lẫn nhau; giáo viên chuẩn hóa kiến thức.'
  );

  const [act3Title, setAct3Title] = useState('Hoạt động 3: Luyện tập / Thực hành (khoảng 10 - 12 phút)');
  const [act3Content, setAct3Content] = useState(
    'a) Mục tiêu: Củng cố, khắc sâu kiến thức và rèn luyện kĩ năng vận dụng.\nb) Nội dung: Làm bài tập củng cố và bài tập tình huống trong phiếu học tập số 2.\nc) Sản phẩm: Đáp án, lời giải của học sinh trong vở ghi.\nd) Tổ chức thực hiện: Làm bài cá nhân, đổi chéo chấm đồng đẳng; giáo viên chốt đáp án mẫu.'
  );

  const [act4Title, setAct4Title] = useState('Hoạt động 4: Vận dụng / Mở rộng (khoảng 3 - 5 phút)');
  const [act4Content, setAct4Content] = useState(
    'a) Mục tiêu: Vận dụng kiến thức bài học để giải quyết vấn đề thực tế trong đời sống.\nb) Nội dung: Nhiệm vụ tìm tòi mở rộng gắn liền với đời sống thực tế gia đình và xã hội.\nc) Sản phẩm: Bài thu hoạch hoặc sản phẩm số nộp vào tiết sau.\nd) Tổ chức thực hiện: Hướng dẫn giao việc về nhà và tiêu chí đánh giá.'
  );

  const [isExporting, setIsExporting] = useState(false);
  const [isAiApplied, setIsAiApplied] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // Apply all AI recommendations
  const handleApplyAllAI = useCallback(() => {
    // 1. Objectives with NLS
    const nlsReview = reviews.find((r) => /năng lực số|nls|công nghệ|cntt/i.test(`${r.message} ${r.ruleId}`));
    if (nlsReview?.suggestionExample) {
      setObjectivesNLS(nlsReview.suggestionExample);
    } else {
      setObjectivesNLS(
        '- Năng lực số (NLS 1.1, NLS 2.3, NLS 5.2): Học sinh sử dụng phần mềm và thiết bị số an toàn, khai thác học liệu số để giải quyết nhiệm vụ bài học và trình bày sản phẩm số.'
      );
    }

    // 2. Scan activity reviews
    const actReviews = reviews.filter((r) =>
      /hoạt động|tiến trình|khởi động|khám phá|luyện tập|vận dụng|4 bước|nhiệm vụ/i.test(
        `${r.message} ${r.ruleId}`
      )
    );

    if (actReviews.length > 0) {
      const bestSuggestion = actReviews.find((r) => r.suggestionExample)?.suggestionExample;
      if (bestSuggestion) {
        setAct2Content((prev) => prev + `\n\n[Đề xuất chuẩn hóa 4 bước của AI]:\n` + bestSuggestion);
      }
    }

    setIsAiApplied(true);
    setNotification('⚡ Đã áp dụng toàn bộ đề xuất của AI vào Kế hoạch bài dạy!');
    setTimeout(() => setNotification(null), 3500);
  }, [reviews]);

  // Export DOCX
  const handleExportDocx = useCallback(async () => {
    setIsExporting(true);
    try {
      const exportPayload = {
        document,
        dispatchType,
        customSections: {
          schoolName,
          departmentName,
          teacherName,
          lessonName,
          subjectName,
          gradeClass,
          periods,
          objectives: objectivesKnowledge,
          digitalCompetency: `${objectivesCompetency}\n\n${objectivesNLS}`,
          materials: `GV: ${teacherMaterials}\nHS: ${studentMaterials}`,
          activity1: `${act1Title}\n${act1Content}`,
          activity2: `${act2Title}\n${act2Content}`,
          activity3: `${act3Title}\n${act3Content}`,
          activity4: `${act4Title}\n${act4Content}`,
        },
      };

      const res = await fetch('/api/export-docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exportPayload),
      });

      if (!res.ok) {
        throw new Error('Không thể tạo file Word từ máy chủ');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      const cleanFn = (document.metadata.filename || 'KHBD').replace(/\.[^/.]+$/, '');
      a.download = `${cleanFn}_ChuanHoa_CV5512_AI.docx`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setNotification('✅ Đã tải xuống file Word (.docx) chuẩn Bộ Giáo Dục!');
      setTimeout(() => setNotification(null), 3500);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Xuất file Word thất bại');
    } finally {
      setIsExporting(false);
    }
  }, [
    document,
    dispatchType,
    schoolName,
    departmentName,
    teacherName,
    lessonName,
    subjectName,
    gradeClass,
    periods,
    objectivesKnowledge,
    objectivesCompetency,
    objectivesNLS,
    teacherMaterials,
    studentMaterials,
    act1Title,
    act1Content,
    act2Title,
    act2Content,
    act3Title,
    act3Content,
    act4Title,
    act4Content,
  ]);

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden">
      {/* Top Action Bar */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={onSwitchToViewer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
          >
            <span>← Quay Lại Bản Gốc / Thẩm Định</span>
          </button>
          <div className="h-4 w-px bg-slate-200"></div>
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-indigo-600" />
            <h2 className="font-extrabold text-slate-800 text-sm">
              Giao Diện Soạn Thảo & Áp Dụng AI Vào Giáo Án
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {isCV2345 ? 'Chuẩn CV 2345 (Tiểu Học)' : 'Chuẩn CV 5512 (THCS & THPT)'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {notification && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 animate-fade-in">
              {notification}
            </span>
          )}

          <button
            onClick={handleApplyAllAI}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 ${
              isAiApplied
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-700 hover:to-violet-700 shadow-indigo-500/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAiApplied ? 'Đã Áp Dụng Đề Xuất AI' : '⚡ Áp Dụng Toàn Bộ Đề Xuất AI'}</span>
          </button>

          <button
            onClick={handleExportDocx}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
          >
            {isExporting ? (
              <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{isExporting ? 'Đang Tạo Word...' : '📥 Tải File Word (.docx) Đã Chuẩn Hoá'}</span>
          </button>
        </div>
      </div>

      {/* Main Form Content */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 max-w-5xl mx-auto w-full">
        {/* Banner */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-xs">
                Chế độ Tự Động Chuẩn Hóa & Tích Hợp Sư Phạm AI
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                Tất cả các lỗi thiếu sót theo Công văn {isCV2345 ? '2345' : '5512'} (như thiếu mục tiêu Năng Lực Số, thiếu 4 bước tổ chức hoạt động) đã được phát hiện từ bước thẩm định và sẵn sàng chèn tự động vào bài soạn dưới đây.
              </p>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <span className="text-[10px] text-slate-500 font-semibold block">Đề xuất phát hiện</span>
            <span className="text-base font-extrabold text-blue-700">{reviews.length} gợi ý</span>
          </div>
        </div>

        {/* 1. Header Information */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              Thông Tin Khung Kế Hoạch Bài Dạy (Phụ Lục IV)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Trường học</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tổ chuyên môn</label>
              <input
                type="text"
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Họ tên giáo viên</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên bài dạy</label>
              <input
                type="text"
                value={lessonName}
                onChange={(e) => setLessonName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Môn học / Lớp</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className="w-2/3 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <input
                  type="text"
                  value={gradeClass}
                  onChange={(e) => setGradeClass(e.target.value)}
                  className="w-1/3 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="Lớp"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Thời lượng (Số tiết)</label>
              <input
                type="text"
                value={periods}
                onChange={(e) => setPeriods(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Section I: Objectives */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">
                I. Mục Tiêu Bài Dạy (Yêu Cầu Cần Đạt)
              </h3>
            </div>
            <button
              onClick={() => {
                setObjectivesNLS(
                  '- Năng lực số (NLS 1.1, NLS 2.3, NLS 5.2): Biết tìm kiếm, xử lý và tạo sản phẩm số học tập an toàn trên môi trường mạng.'
                );
              }}
              className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors"
            >
              + Chèn Chuẩn Năng Lực Số (NLS)
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">1. Về kiến thức:</label>
            <textarea
              rows={2}
              value={objectivesKnowledge}
              onChange={(e) => setObjectivesKnowledge(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">2. Về năng lực (Chung):</label>
            <textarea
              rows={2}
              value={objectivesCompetency}
              onChange={(e) => setObjectivesCompetency(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-indigo-700 mb-1">
              ⭐ Năng lực đặc thù & Năng Lực Số (NLS) do AI tích hợp:
            </label>
            <textarea
              rows={2}
              value={objectivesNLS}
              onChange={(e) => setObjectivesNLS(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-indigo-300 bg-indigo-50/30 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">3. Về phẩm chất:</label>
            <textarea
              rows={2}
              value={objectivesQualities}
              onChange={(e) => setObjectivesQualities(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* 3. Section II: Materials */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Layers className="w-4 h-4 text-violet-600" />
            <h3 className="font-bold text-slate-800 text-sm">
              II. Thiết Bị Dạy Học Và Học Liệu (Đồ Dùng Dạy Học)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">1. Chuẩn bị của Giáo viên:</label>
              <textarea
                rows={3}
                value={teacherMaterials}
                onChange={(e) => setTeacherMaterials(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">2. Chuẩn bị của Học sinh:</label>
              <textarea
                rows={3}
                value={studentMaterials}
                onChange={(e) => setStudentMaterials(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* 4. Section III: 4 Activities */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">
                III. Tiến Trình Dạy Học (Chuỗi 4 Hoạt Động Chuẩn CV 5512 / 2345)
              </h3>
            </div>
            <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
              Mỗi hoạt động đủ 4 bước tổ chức
            </span>
          </div>

          {/* Activity 1 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <input
              type="text"
              value={act1Title}
              onChange={(e) => setAct1Title(e.target.value)}
              className="w-full font-bold text-xs text-slate-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200"
            />
            <textarea
              rows={4}
              value={act1Content}
              onChange={(e) => setAct1Content(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Activity 2 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <input
              type="text"
              value={act2Title}
              onChange={(e) => setAct2Title(e.target.value)}
              className="w-full font-bold text-xs text-slate-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200"
            />
            <textarea
              rows={4}
              value={act2Content}
              onChange={(e) => setAct2Content(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Activity 3 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <input
              type="text"
              value={act3Title}
              onChange={(e) => setAct3Title(e.target.value)}
              className="w-full font-bold text-xs text-slate-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200"
            />
            <textarea
              rows={4}
              value={act3Content}
              onChange={(e) => setAct3Content(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Activity 4 */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
            <input
              type="text"
              value={act4Title}
              onChange={(e) => setAct4Title(e.target.value)}
              className="w-full font-bold text-xs text-slate-800 bg-white px-3 py-1.5 rounded-lg border border-slate-200"
            />
            <textarea
              rows={4}
              value={act4Content}
              onChange={(e) => setAct4Content(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Bottom Download Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="font-bold text-xs text-slate-800">
              Hoàn Tất Chỉnh Sửa & Chuẩn Hoá
            </p>
            <p className="text-[11px] text-slate-500">
              Tải file Word (.docx) định dạng Times New Roman, căn lề chuẩn A4 sẵn sàng in hoặc gửi ban giám hiệu.
            </p>
          </div>
          <button
            onClick={handleExportDocx}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
          >
            {isExporting ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{isExporting ? 'Đang Xuất File...' : '📥 Tải File Word (.docx) Đã Áp Dụng AI'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

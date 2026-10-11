'use client';

import { useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { DocumentIR } from '@/types/document';
import { Review, RubricEvaluation } from '@/types/review';
import { Annotation } from '@/types/annotation';
import { SemanticLabel } from '@/types/ai';
import UploadZone from '@/components/upload/UploadZone';
import ReviewPanel, { ReviewPanelTab } from '@/components/review-panel/ReviewPanel';
import PageList from '@/components/sidebar/PageList';
import EvaluationConfigModal from '@/components/config-modal/EvaluationConfigModal';
import {
  DEFAULT_EVALUATION_POLICY,
  EvaluationPolicyConfig,
  loadActivePolicyFromStorage,
  saveActivePolicyToStorage,
  loadPolicyForDispatch,
  setActiveDispatchType,
} from '@/types/section-config';
import {
  FileText,
  Sparkles,
  Upload,
  Download,
  Printer,
  X,
  Award,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  BookOpen,
  Sliders,
  BarChart3,
  GraduationCap,
  School,
  Edit3,
} from 'lucide-react';

const PDFViewer = dynamic(() => import('@/components/pdf-viewer/PDFViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 h-full min-h-[400px] flex items-center justify-center bg-slate-50 text-slate-400 text-xs font-medium">
      <div className="flex flex-col items-center gap-2">
        <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
        <span>Đang nạp trình hiển thị tài liệu...</span>
      </div>
    </div>
  ),
});

const LessonPlanEditor = dynamic(() => import('@/components/editor/LessonPlanEditor'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 h-full min-h-[400px] flex items-center justify-center bg-slate-50 text-slate-400 text-xs font-medium">
      <div className="flex flex-col items-center gap-2">
        <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span>Đang nạp trình soạn thảo giáo án...</span>
      </div>
    </div>
  ),
});

export default function HomePage() {
  const [viewMode, setViewMode] = useState<'viewer' | 'editor'>('viewer');
  const [document, setDocument] = useState<DocumentIR | null>(null);
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [semanticLabels, setSemanticLabels] = useState<SemanticLabel[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAnnotation, setSelectedAnnotation] = useState<Annotation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [activeTab, setActiveTab] = useState<ReviewPanelTab>('rubric');
  const [hoveredReviewId, setHoveredReviewId] = useState<string | null>(null);
  const [chatContext, setChatContext] = useState<{
    text: string;
    page: number;
    targetId: string;
    title?: string;
  } | null>(null);

  const [policyConfig, setPolicyConfig] = useState<EvaluationPolicyConfig>(() => {
    return loadActivePolicyFromStorage();
  });
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [detectedSectionsSummary, setDetectedSectionsSummary] = useState<Array<{
    key: string;
    title: string;
    isDetected: boolean;
    paragraphCount: number;
    activityCount: number;
    startPage: number;
    endPage: number;
  }>>([]);
  const [sectionResults, setSectionResults] = useState<any[]>([]);
  const [rubricResult, setRubricResult] = useState<RubricEvaluation | null>(null);
  const [grade, setGrade] = useState<string>('B');
  const [totalScore, setTotalScore] = useState<number>(0);
  const [maxTotalScore, setMaxTotalScore] = useState<number>(100);

  // Common analysis routine
  const analyzeParsedDocument = useCallback(
    async (parsedDocument: DocumentIR, customPolicy?: EvaluationPolicyConfig) => {
      const activePolicy = customPolicy || policyConfig;
      setProgress('Đang bóc tách từng phần và thẩm định theo Rubric 100 điểm...');
      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document: parsedDocument,
          policyConfig: activePolicy,
        }),
      });

      const analyzeResult = await analyzeResponse.json().catch(() => null);
      if (!analyzeResponse.ok || !analyzeResult?.success) {
        throw new Error(analyzeResult?.error || 'Thẩm định giáo án thất bại');
      }

      setSemanticLabels(analyzeResult.semanticLabels || []);
      setReviews(analyzeResult.reviews || []);
      setAnnotations(analyzeResult.annotations || []);
      setDetectedSectionsSummary(analyzeResult.detectedSections || []);
      setSectionResults(analyzeResult.sectionResults || []);

      if (analyzeResult.rubricResult) {
        setRubricResult(analyzeResult.rubricResult);
        setGrade(analyzeResult.rubricResult.grade || 'B');
        setTotalScore(analyzeResult.rubricResult.totalScore);
        setMaxTotalScore(analyzeResult.rubricResult.maxTotalScore || 100);
      } else {
        if (typeof analyzeResult.totalScore === 'number') {
          setTotalScore(analyzeResult.totalScore);
        }
        if (typeof analyzeResult.maxTotalScore === 'number') {
          setMaxTotalScore(analyzeResult.maxTotalScore);
        }
        if (analyzeResult.grade) {
          setGrade(analyzeResult.grade);
        }
      }

      setProgress('Hoàn tất thẩm định!');
    },
    [policyConfig]
  );

  const handleSavePolicy = useCallback(
    (newPolicy: EvaluationPolicyConfig, shouldReanalyze: boolean = true) => {
      setPolicyConfig(newPolicy);
      saveActivePolicyToStorage(newPolicy);
      if (shouldReanalyze && document) {
        analyzeParsedDocument(document, newPolicy).catch((err) => {
          setError(err instanceof Error ? err.message : 'Thẩm định thất bại');
        });
      }
    },
    [document, analyzeParsedDocument]
  );

  const handleQuickSwitchDispatch = useCallback(
    (targetType: 'CV_5512' | 'CV_2345') => {
      if (policyConfig.dispatchType === targetType) return;
      const targetPolicy = loadPolicyForDispatch(targetType);
      setPolicyConfig(targetPolicy);
      saveActivePolicyToStorage(targetPolicy);
      setActiveDispatchType(targetType);
      if (document) {
        analyzeParsedDocument(document, targetPolicy).catch((err) => {
          setError(err instanceof Error ? err.message : 'Thẩm định thất bại');
        });
      }
    },
    [policyConfig.dispatchType, document, analyzeParsedDocument]
  );

  // Upload handler
  const handleFileUpload = useCallback(
    async (file: File) => {
      setIsLoading(true);
      setError(null);
      setProgress('Đang tải lên và phân tích cấu trúc PDF...');

      try {
        // Read raw ArrayBuffer for the canvas viewer
        const rawBuffer = await file.arrayBuffer();
        setPdfData(rawBuffer);

        const uploadFormData = new FormData();
        uploadFormData.append('file', file);

        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: uploadFormData,
        });

        const uploadResult = await uploadResponse.json().catch(() => null);
        if (!uploadResponse.ok || !uploadResult?.success) {
          throw new Error(uploadResult?.error || 'Tải lên PDF thất bại');
        }

        const parsedDocument: DocumentIR = uploadResult.document;
        setDocument(parsedDocument);
        setCurrentPage(1);

        await analyzeParsedDocument(parsedDocument);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Đã có lỗi xảy ra';
        if (msg === 'Failed to fetch') {
          setError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra trình duyệt và truy cập đúng địa chỉ http://localhost:3000 (cổng :3001 đã đóng khi tắt bớt server).');
        } else {
          setError(msg);
        }
      } finally {
        setIsLoading(false);
        setTimeout(() => setProgress(''), 1500);
      }
    },
    [analyzeParsedDocument]
  );

  // Load sample demo handler
  const handleLoadSample = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setProgress('Đang nạp giáo án mẫu (Toán lớp 3)...');

    try {
      const [sampleRes, rawRes] = await Promise.all([
        fetch('/api/sample'),
        fetch('/api/sample?raw=true'),
      ]);

      if (!sampleRes.ok) {
        throw new Error('Không thể tải giáo án mẫu');
      }

      const result = await sampleRes.json();
      if (!result.success) {
        throw new Error(result.error);
      }

      const sampleDoc: DocumentIR = result.document;
      setDocument(sampleDoc);
      setCurrentPage(1);

      if (rawRes.ok) {
        const rawBuffer = await rawRes.arrayBuffer();
        setPdfData(rawBuffer);
      }

      await analyzeParsedDocument(sampleDoc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tải mẫu';
      if (msg === 'Failed to fetch') {
        setError('Không thể kết nối đến máy chủ. Vui lòng kiểm tra trình duyệt và truy cập đúng địa chỉ http://localhost:3000 (cổng :3001 đã đóng khi tắt bớt server).');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
      setTimeout(() => setProgress(''), 1500);
    }
  }, [analyzeParsedDocument]);

  const [isExporting, setIsExporting] = useState(false);

  const handleExportAnnotatedPDF = useCallback(async () => {
    if (!document) return;
    if (document.metadata.filename?.toLowerCase().endsWith('.docx')) {
      setIsExporting(true);
      try {
        const res = await fetch('/api/export-docx', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            document,
            dispatchType: policyConfig.dispatchType,
            reviews,
          }),
        });
        if (!res.ok) throw new Error('Không thể xuất file Word');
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
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Xuất file Word thất bại');
      } finally {
        setIsExporting(false);
      }
      return;
    }
    setIsExporting(true);
    try {
      let buffer = pdfData;
      if (!buffer) {
        const sampleRawRes = await fetch('/api/sample?raw=true');
        if (sampleRawRes.ok) {
          buffer = await sampleRawRes.arrayBuffer();
          setPdfData(buffer);
        }
      }

      if (!buffer) {
        throw new Error('Không tìm thấy dữ liệu PDF gốc để xuất file.');
      }

      const { exportAnnotatedPDF, downloadAnnotatedPDFBlob } = await import('@/lib/pdf-export/exporter');
      const annotatedBytes = await exportAnnotatedPDF(
        buffer,
        document,
        reviews,
        annotations
      );

      downloadAnnotatedPDFBlob(annotatedBytes, document.metadata.filename || 'KHBD.pdf');
    } catch (err) {
      console.error('Export PDF error:', err);
      setError(err instanceof Error ? err.message : 'Xuất file PDF thất bại');
    } finally {
      setIsExporting(false);
    }
  }, [document, pdfData, reviews, annotations]);

  const handleAnnotationClick = useCallback((annotation: Annotation) => {
    setSelectedAnnotation(annotation);
    setCurrentPage(annotation.page);
  }, []);

  const handleReviewClick = useCallback(
    (review: Review) => {
      const annotation = annotations.find((a) => a.reviewId === review.reviewId);
      if (annotation) {
        setSelectedAnnotation(annotation);
        setCurrentPage(annotation.page);
      }
    },
    [annotations]
  );

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    setSelectedAnnotation(null);
  }, []);

  const handleAskAI = useCallback(
    (context: { text: string; page: number; targetId: string; title?: string }) => {
      setChatContext(context);
      setActiveTab('chat');
      if (context.page && context.page !== currentPage) {
        setCurrentPage(context.page);
      }
    },
    [currentPage]
  );

  const handleResetDocument = useCallback(() => {
    setDocument(null);
    setPdfData(null);
    setReviews([]);
    setAnnotations([]);
    setSemanticLabels([]);
    setSelectedAnnotation(null);
    setHoveredReviewId(null);
    setChatContext(null);
    setRubricResult(null);
    setGrade('B');
    setTotalScore(0);
    setActiveTab('rubric');
    setError(null);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-slate-100 overflow-hidden">
      {/* Top Application Header */}
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 shadow-xs z-20">
        <div className="flex items-center justify-between">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-800 text-base tracking-tight">
                  Auto-Rating KHBD
                </span>
                <span
                  className={`hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    policyConfig.dispatchType === 'CV_2345'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  {policyConfig.dispatchType === 'CV_2345' ? 'Chuẩn CV 2345 (Tiểu Học)' : 'Chuẩn CV 5512 (THCS & THPT)'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Hệ Thống Thẩm Định & Đánh Giá Kế Hoạch Bài Dạy AI
              </p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
            {/* Quick Dispatch Switcher */}
            <div className="hidden sm:inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-300 shadow-2xs flex-shrink-0">
              <button
                type="button"
                onClick={() => handleQuickSwitchDispatch('CV_5512')}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1 ${
                  policyConfig.dispatchType !== 'CV_2345'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
                title="Đánh giá theo chuẩn Công văn 5512/BGDĐT cho cấp THCS & THPT"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>CV 5512</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickSwitchDispatch('CV_2345')}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1 ${
                  policyConfig.dispatchType === 'CV_2345'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
                title="Đánh giá theo chuẩn Công văn 2345/BGDĐT cho cấp Tiểu học"
              >
                <School className="w-3.5 h-3.5" />
                <span>CV 2345</span>
              </button>
            </div>

            <button
              onClick={() => setShowConfigModal(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 shadow-xs transition-colors flex-shrink-0"
              title={`Cấu hình đang dùng: ${policyConfig.name} - Bấm để thay đổi, lưu mẫu hoặc xuất/nhập JSON`}
            >
              <Sliders className="w-3.5 h-3.5 text-violet-600" />
              <span>Cấu Hình</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-violet-200/80 text-violet-900 font-bold max-w-[100px] truncate">
                {policyConfig.dispatchType === 'CV_2345' ? 'CV 2345' : 'CV 5512'}
              </span>
            </button>

            {!document ? (
              <button
                onClick={handleLoadSample}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 shadow-xs transition-colors flex-shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Nạp Mẫu</span>
              </button>
            ) : (
              <>
                <div className="hidden xl:flex items-center gap-1.5 mr-0.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs flex-shrink-0">
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  <span className="font-medium text-slate-700 truncate max-w-[140px]">
                    {document.metadata.filename}
                  </span>
                  <span className="text-slate-400">• {document.pages.length} trang</span>
                </div>

                {totalScore > 0 && (
                  <button
                    onClick={() => setActiveTab('rubric')}
                    className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold shadow-xs transition-colors cursor-pointer flex-shrink-0"
                    title="Nhấp để xem bảng điểm Rubric 100 điểm"
                  >
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{totalScore}/{maxTotalScore}đ ({grade})</span>
                  </button>
                )}

                <button
                  onClick={() => analyzeParsedDocument(document)}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 shadow-xs transition-colors flex-shrink-0"
                  title="Thẩm định lại theo cấu hình tiêu chí đã chọn"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span className="hidden sm:inline">Thẩm Định Lại</span>
                </button>

                <button
                  onClick={handleExportAnnotatedPDF}
                  disabled={isExporting || isLoading}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs transition-colors flex-shrink-0"
                  title="Tải file PDF đã gắn trực tiếp nhận xét và đánh dấu trên từng trang"
                >
                  {isExporting ? (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-700 border-t-transparent animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-emerald-700" />
                  )}
                  <span className="hidden lg:inline">{isExporting ? 'Đang Xuất...' : 'Tải PDF Kèm Nhận Xét'}</span>
                  <span className="lg:hidden">{isExporting ? 'Đang Xuất...' : 'Tải PDF'}</span>
                </button>

                {/* View Mode Toggle: [👁️ Thẩm Định] [✍️ Soạn & Áp Dụng AI] */}
                <div className="inline-flex rounded-lg p-0.5 bg-indigo-50 border border-indigo-200 shadow-2xs flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setViewMode('viewer')}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1 ${
                      viewMode === 'viewer'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-indigo-800 hover:text-indigo-950 hover:bg-indigo-100/60'
                    }`}
                    title="Chế độ xem thẩm định sư phạm và vị trí lỗi trên trang"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Thẩm Định</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('editor')}
                    className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-all flex items-center gap-1 ${
                      viewMode === 'editor'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-indigo-800 hover:text-indigo-950 hover:bg-indigo-100/60'
                    }`}
                    title="Chế độ soạn thảo, chuẩn hoá và áp dụng đề xuất AI vào bài dạy"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Soạn & Áp Dụng AI</span>
                  </button>
                </div>

                <button
                  onClick={() => setShowReportModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 shadow-xs transition-colors flex-shrink-0"
                  title="Xem báo cáo thẩm định tổng thể"
                >
                  <Award className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden sm:inline">Báo Cáo</span>
                </button>

                <button
                  onClick={handleResetDocument}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 shadow-xs transition-colors flex-shrink-0"
                  title="Tải lên file giáo án khác"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Tải File Khác</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 flex overflow-hidden relative">
        {!document ? (
          <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
            <UploadZone
              onFileUpload={handleFileUpload}
              onLoadSample={handleLoadSample}
              isLoading={isLoading}
              progress={progress}
              error={error}
            />
          </div>
        ) : viewMode === 'editor' ? (
          <div className="flex-1 overflow-hidden">
            <LessonPlanEditor
              document={document}
              reviews={reviews}
              dispatchType={policyConfig.dispatchType}
              onSwitchToViewer={() => setViewMode('viewer')}
            />
          </div>
        ) : (
          <>
            {/* Left Sidebar - Navigation & Outline */}
            <aside className="w-56 bg-slate-50 border-r border-slate-200 overflow-hidden flex flex-col flex-shrink-0">
              <PageList
                pages={document.pages}
                currentPage={currentPage}
                annotations={annotations}
                sections={document.sections}
                activities={document.activities}
                onPageSelect={handlePageChange}
              />
            </aside>

            {/* Center Canvas - PDF Document Viewer */}
            <div className="flex-1 overflow-hidden flex flex-col relative">
              {error && (
                <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 flex items-center justify-between text-xs text-rose-800 z-10 shadow-xs">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span className="font-medium">{error}</span>
                  </div>
                  <button
                    onClick={() => analyzeParsedDocument(document)}
                    className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold text-[11px] hover:bg-rose-700 shadow-xs transition-colors"
                  >
                    Thử Lại Thẩm Định
                  </button>
                </div>
              )}
              <div className="flex-1 overflow-hidden">
                <PDFViewer
                  document={document}
                  pdfData={pdfData}
                  annotations={annotations}
                  reviews={reviews}
                  currentPage={currentPage}
                  selectedAnnotation={selectedAnnotation}
                  hoveredReviewId={hoveredReviewId}
                  onPageChange={handlePageChange}
                  onAnnotationClick={handleAnnotationClick}
                  onLoadSample={handleLoadSample}
                  onAskAI={handleAskAI}
                  onExport={handleExportAnnotatedPDF}
                  isExporting={isExporting}
                />
              </div>
            </div>

            {/* Right Panel - AI Reviews & Evaluation */}
            <aside className="w-96 bg-white border-l border-slate-200 overflow-hidden flex flex-col flex-shrink-0 shadow-lg">
              <ReviewPanel
                reviews={reviews}
                annotations={annotations}
                document={document}
                semanticLabels={semanticLabels}
                selectedAnnotation={selectedAnnotation}
                onReviewClick={handleReviewClick}
                onAnnotationClick={handleAnnotationClick}
                isLoading={isLoading}
                onRetry={() => analyzeParsedDocument(document)}
                error={error}
                onExport={handleExportAnnotatedPDF}
                isExporting={isExporting}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                hoveredReviewId={hoveredReviewId}
                onHoverReview={setHoveredReviewId}
                chatContext={chatContext}
                onClearChatContext={() => setChatContext(null)}
                onSelectContextForChat={setChatContext}
                rubricResult={rubricResult}
                totalScore={totalScore}
                maxTotalScore={maxTotalScore}
                grade={grade}
                detectedSectionsSummary={detectedSectionsSummary}
                sectionResults={sectionResults}
              />
            </aside>
          </>
        )}
      </main>

      {/* Loading Overlay Modal */}
      {isLoading && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl border border-slate-100 flex flex-col items-center">
            <div className="spinner-gradient mb-5"></div>
            <h3 className="font-bold text-slate-800 text-base mb-1">Đang Phân Tích & Thẩm Định</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {progress || 'Vui lòng chờ trong giây lát...'}
            </p>
          </div>
        </div>
      )}

      {/* Summary Report Modal */}
      {showReportModal && document && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  Báo Cáo Thẩm Định Giáo Án (Công Văn 5512)
                </h3>
              </div>
              <button
                onClick={() => setShowReportModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-slate-700">
              {/* Document Overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Tài liệu</span>
                  <p className="font-bold text-slate-800 truncate mt-0.5">{document.metadata.filename}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Quy mô</span>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {document.pages.length} trang • {document.paragraphs.length} đoạn
                  </p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Chuỗi hoạt động</span>
                  <p className="font-bold text-slate-800 mt-0.5">{document.activities.length} hoạt động</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[10px] text-blue-600 font-semibold uppercase">Khuyến nghị</span>
                  <p className="font-bold text-blue-900 mt-0.5">{reviews.length} góp ý sư phạm</p>
                </div>
              </div>

              {/* Section Score Breakdown by Custom Policy */}
              {sectionResults && sectionResults.length > 0 && (
                <div className="p-4 bg-gradient-to-r from-blue-50/70 to-indigo-50/60 rounded-xl border border-blue-200">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-blue-600" />
                      <h4 className="font-bold text-slate-800 text-sm">
                        Kết Quả Thẩm Định Từng Phần (Tổng: {totalScore}/{maxTotalScore} điểm)
                      </h4>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-600 text-white">
                      {totalScore >= maxTotalScore * 0.8 ? 'XUẤT SẮC' : totalScore >= maxTotalScore * 0.5 ? 'ĐẠT YÊU CẦU' : 'CHƯA ĐẠT'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {sectionResults.map((sr) => (
                      <div
                        key={sr.sectionKey}
                        className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between"
                      >
                        <div>
                          <p className="font-semibold text-slate-800 text-xs">{sr.sectionTitle}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{sr.summary}</p>
                        </div>
                        <div className="text-right flex-shrink-0 ml-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sr.isDetected ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {sr.isDetected ? `${sr.score}/${sr.maxScore}đ` : 'THIẾU PHẦN'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Rubrics Checklist */}
              <div>
                <h4 className="font-bold text-slate-800 text-sm mb-2.5">
                  Đối Soát Tiêu Chuẩn Bộ Giáo Dục:
                </h4>
                <div className="space-y-2">
                  <div className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">1. Mục tiêu bài dạy</p>
                      <p className="text-[11px] text-slate-500">
                        Xác định đầy đủ về Kiến thức, Năng lực (chung & đặc thù) và Phẩm chất.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      Đạt
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">2. Chuỗi các hoạt động học</p>
                      <p className="text-[11px] text-slate-500">
                        Đủ 4 pha: Khởi động ➔ Hình thành kiến thức ➔ Luyện tập ➔ Vận dụng.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      Đạt ({document.activities.length}/4 pha)
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">3. Tiến trình từng hoạt động</p>
                      <p className="text-[11px] text-slate-500">
                        Rõ 4 bước: Chuyển giao NV ➔ Thực hiện NV ➔ Báo cáo/Thảo luận ➔ Kết luận/Nhận định.
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                      Cần lưu ý
                    </span>
                  </div>
                </div>
              </div>

              {/* Detailed Recommendations List */}
              <div>
                <h4 className="font-bold text-slate-800 text-sm mb-2.5">
                  Tổng Hợp Các Gợi Ý Cải Tiến & Đề Xuất Sửa Mẫu (CV 5512):
                </h4>
                <div className="space-y-2.5">
                  {reviews.map((rev, index) => (
                    <div key={rev.reviewId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between font-bold text-slate-800 text-xs">
                        <span className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-extrabold">
                            #{index + 1}
                          </span>
                          <span className="leading-snug">{rev.message}</span>
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">{rev.ruleId}</span>
                      </div>

                      {rev.quote && (
                        <div className="p-2 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600 italic leading-relaxed">
                          <span className="not-italic font-bold text-slate-400 text-[9px] block uppercase mb-0.5">
                            Trích đoạn trong bài dạy:
                          </span>
                          &ldquo;{rev.quote}&rdquo;
                        </div>
                      )}

                      {rev.suggestion && (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[11px] text-emerald-950 leading-relaxed">
                          <span className="font-bold text-emerald-800 block text-[10px] mb-0.5">
                            💡 Đề xuất sửa mẫu (Chuẩn 5512):
                          </span>
                          {rev.suggestion}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 flex items-center justify-end gap-2 bg-slate-50 rounded-b-2xl">
              <button
                onClick={handleExportAnnotatedPDF}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
              >
                {isExporting ? (
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{isExporting ? 'Đang Xuất PDF...' : 'Tải PDF Kèm Góp Ý'}</span>
              </button>

              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                In Báo Cáo
              </button>
              <button
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Evaluation Policy Configuration Modal */}
      <EvaluationConfigModal
        isOpen={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        policyConfig={policyConfig}
        onSavePolicy={handleSavePolicy}
        detectedSectionsSummary={detectedSectionsSummary}
        hasDocument={!!document}
      />
    </div>
  );
}

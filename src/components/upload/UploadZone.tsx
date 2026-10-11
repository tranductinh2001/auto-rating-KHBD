'use client';

import { useState, useCallback } from 'react';
import {
  UploadCloud,
  FileText,
  AlertCircle,
  Sparkles,
  CheckCircle,
  ShieldCheck,
  Zap,
  Target,
  Layers,
} from 'lucide-react';

interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  onLoadSample?: () => void;
  isLoading: boolean;
  progress: string;
  error: string | null;
}

export default function UploadZone({
  onFileUpload,
  onLoadSample,
  isLoading,
  progress,
  error,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.pdf') || lower.endsWith('.docx') || file.type === 'application/pdf') {
          onFileUpload(file);
        }
      }
    },
    [onFileUpload]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFileUpload(file);
      }
    },
    [onFileUpload]
  );

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center">
      {/* Badge Header */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-semibold uppercase tracking-wider mb-6 shadow-sm">
        <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
        <span>Hệ Thống Thẩm Định Kế Hoạch Bài Dạy AI • CV 5512 & CV 2345/BGDĐT</span>
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-800 text-center tracking-tight mb-3">
        Thẩm Định & Đánh Giá Giáo Án{' '}
        <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
          Chuẩn Sư Phạm
        </span>
      </h1>
      <p className="text-slate-600 text-center max-w-xl mb-8 text-sm sm:text-base leading-relaxed">
        Tải lên tài liệu PDF hoặc Word (.docx) giáo án của bạn để hệ thống tự động bóc tách cấu trúc, phân tích hoạt động dạy học và chỉ điểm chính xác các khuyến nghị sư phạm trên từng trang.
      </p>

      {/* Main Upload Box */}
      <div
        className={`w-full drop-zone-premium rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all ${
          isDragging ? 'active ring-4 ring-blue-400/30' : ''
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/25 flex items-center justify-center text-white transform transition-transform hover:scale-105">
            {isLoading ? (
              <div className="spinner-gradient"></div>
            ) : (
              <UploadCloud className="w-10 h-10" />
            )}
          </div>

          <div>
            <p className="text-xl font-bold text-slate-800">
              Kéo thả file PDF hoặc Word (.docx) giáo án vào đây
            </p>
            <p className="text-sm text-slate-500 mt-1">
              hoặc duyệt tìm từ máy tính của bạn
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
            <label className="cursor-pointer">
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={handleFileSelect}
                disabled={isLoading}
              />
              <span className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-medium text-sm rounded-xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg active:scale-95">
                <FileText className="w-4 h-4" />
                Chọn File Giáo Án (PDF / Word)
              </span>
            </label>

            {onLoadSample && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLoadSample();
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-xl border border-slate-300 shadow-sm transition-all hover:border-slate-400 active:scale-95"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                Dùng Thử Giáo Án Mẫu
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400 mt-2">
            <span>Hỗ trợ: PDF & Word (.docx)</span>
            <span>•</span>
            <span>Dung lượng tối đa: 100MB</span>
            <span>•</span>
            <span>Chuẩn cấu trúc CV 5512 & CV 2345</span>
          </div>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="w-full mt-4 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 shadow-sm animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-rose-800">Đã xảy ra lỗi</h4>
            <p className="text-xs text-rose-600 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Feature Cards Grid */}
      <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5 hover:shadow-md transition-shadow">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Định Vị Tọa Độ Chuẩn</h3>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              Ánh xạ nhận xét chính xác theo từng đoạn văn và ô bảng biểu trên tài liệu gốc.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5 hover:shadow-md transition-shadow">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">12 Tiêu Chí CV 5512</h3>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              Thẩm định toàn diện: Mục tiêu, Chuỗi hoạt động, Hoạt động GV - HS và Kiểm tra đánh giá.
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/80 shadow-sm flex items-start gap-3.5 hover:shadow-md transition-shadow">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Gợi Ý Sư Phạm Thực Tế</h3>
            <p className="text-xs text-slate-500 mt-1 leading-normal">
              Không chỉ báo lỗi mà còn đề xuất các phương án bổ sung, cải tiến trực tiếp cho giáo viên.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

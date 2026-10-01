'use client';

import { useState, useCallback } from 'react';
import { Upload, FileText, AlertCircle } from 'lucide-react';

interface UploadZoneProps {
  onFileUpload: (file: File) => void;
  isLoading: boolean;
  progress: string;
  error: string | null;
}

export default function UploadZone({ onFileUpload, isLoading, progress, error }: UploadZoneProps) {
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
      if (file && file.type === 'application/pdf') {
        onFileUpload(file);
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
    <div className="w-full max-w-2xl">
      <div
        className={`drop-zone rounded-xl p-12 text-center ${
          isDragging ? 'active bg-blue-50 border-blue-400' : 'bg-gray-50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
            {isLoading ? (
              <div className="spinner w-8 h-8 border-2 border-blue-500"></div>
            ) : (
              <Upload className="w-8 h-8 text-blue-500" />
            )}
          </div>

          <div>
            <p className="text-lg font-medium text-gray-700">
              Kéo thả file PDF vào đây
            </p>
            <p className="text-sm text-gray-500 mt-1">
              hoặc click để chọn file
            </p>
          </div>

          <label className="cursor-pointer">
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={handleFileSelect}
              disabled={isLoading}
            />
            <span className="inline-flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
              <FileText className="w-4 h-4 mr-2" />
              Chọn file PDF
            </span>
          </label>

          <p className="text-xs text-gray-400 mt-2">
            Hỗ trợ file PDF tối đa 10MB
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-red-700">Lỗi</p>
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}

      {progress && (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-700">{progress}</p>
        </div>
      )}
    </div>
  );
}

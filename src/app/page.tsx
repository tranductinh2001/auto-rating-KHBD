'use client';

import { useState, useCallback } from 'react';
import { DocumentIR } from '@/types/document';
import { Review } from '@/types/review';
import { Annotation } from '@/types/annotation';
import { SemanticLabel } from '@/types/ai';
import UploadZone from '@/components/upload/UploadZone';
import PDFViewer from '@/components/pdf-viewer/PDFViewer';
import ReviewPanel from '@/components/review-panel/ReviewPanel';
import PageList from '@/components/sidebar/PageList';

export default function HomePage() {
  const [document, setDocument] = useState<DocumentIR | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [semanticLabels, setSemanticLabels] = useState<SemanticLabel[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedAnnotation, setSelectedAnnotation] = useState<Annotation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string>('');

  const handleFileUpload = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);
    setProgress('Đang tải lên và phân tích PDF...');

    try {
      // Step 1: Upload and parse
      setProgress('Đang phân tích cấu trúc PDF...');
      const uploadFormData = new FormData();
      uploadFormData.append('file', file);

      const uploadResponse = await fetch('/api/upload', {
        method: 'POST',
        body: uploadFormData,
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload PDF');
      }

      const uploadResult = await uploadResponse.json();
      if (!uploadResult.success) {
        throw new Error(uploadResult.error);
      }

      const parsedDocument: DocumentIR = uploadResult.document;
      setDocument(parsedDocument);
      setCurrentPage(1);

      // Step 2: Analyze with AI
      setProgress('Đang phân loại nội dung với AI...');
      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ document: parsedDocument }),
      });

      if (!analyzeResponse.ok) {
        throw new Error('Failed to analyze document');
      }

      const analyzeResult = await analyzeResponse.json();
      if (!analyzeResult.success) {
        throw new Error(analyzeResult.error);
      }

      setSemanticLabels(analyzeResult.semanticLabels || []);
      setReviews(analyzeResult.reviews || []);
      setAnnotations(analyzeResult.annotations || []);

      setProgress('Hoàn tất!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
      setTimeout(() => setProgress(''), 2000);
    }
  }, []);

  const handleAnnotationClick = useCallback((annotation: Annotation) => {
    setSelectedAnnotation(annotation);
    setCurrentPage(annotation.page);
  }, []);

  const handleReviewClick = useCallback((review: Review) => {
    const annotation = annotations.find((a) => a.reviewId === review.reviewId);
    if (annotation) {
      setSelectedAnnotation(annotation);
      setCurrentPage(annotation.page);
    }
  }, [annotations]);

  const handlePageChange = useCallback((page: number) => {
    setCurrentPage(page);
    setSelectedAnnotation(null);
  }, []);

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">
            KHBD Lab - Đánh giá giáo án PDF
          </h1>
          {document && (
            <div className="text-sm text-gray-500">
              {document.metadata.filename} | {document.metadata.pageCount} trang
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex overflow-hidden">
        {!document ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <UploadZone
              onFileUpload={handleFileUpload}
              isLoading={isLoading}
              progress={progress}
              error={error}
            />
          </div>
        ) : (
          <>
            {/* Left sidebar - Page list */}
            <aside className="w-48 bg-gray-50 border-r border-gray-200 overflow-y-auto">
              <PageList
                pages={document.pages}
                currentPage={currentPage}
                annotations={annotations}
                onPageSelect={handlePageChange}
              />
            </aside>

            {/* Center - PDF Viewer */}
            <div className="flex-1 overflow-hidden">
              <PDFViewer
                document={document}
                annotations={annotations}
                currentPage={currentPage}
                selectedAnnotation={selectedAnnotation}
                onAnnotationClick={handleAnnotationClick}
              />
            </div>

            {/* Right sidebar - Reviews */}
            <aside className="w-80 bg-white border-l border-gray-200 overflow-y-auto">
              <ReviewPanel
                reviews={reviews}
                annotations={annotations}
                document={document}
                selectedAnnotation={selectedAnnotation}
                onReviewClick={handleReviewClick}
                onAnnotationClick={handleAnnotationClick}
              />
            </aside>
          </>
        )}
      </main>

      {/* Loading overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md text-center">
            <div className="spinner mx-auto mb-4"></div>
            <p className="text-gray-600">{progress || 'Đang xử lý...'}</p>
          </div>
        </div>
      )}
    </div>
  );
}

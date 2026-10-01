'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { DocumentIR, Paragraph } from '@/types/document';
import { Annotation } from '@/types/annotation';
import { pdfToScreen } from '@/lib/coordinate/mapper';
import { ZoomIn, ZoomOut, ChevronLeft, ChevronRight } from 'lucide-react';

interface PDFViewerProps {
  document: DocumentIR;
  annotations: Annotation[];
  currentPage: number;
  selectedAnnotation: Annotation | null;
  onAnnotationClick: (annotation: Annotation) => void;
}

export default function PDFViewer({
  document,
  annotations,
  currentPage,
  selectedAnnotation,
  onAnnotationClick,
}: PDFViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1.5);
  const [pageDimensions, setPageDimensions] = useState({ width: 0, height: 0 });
  const [textContent, setTextContent] = useState<Paragraph[]>([]);

  const pageInfo = document.pages.find((p) => p.pageNumber === currentPage);

  // Load page content
  useEffect(() => {
    if (!pageInfo) return;

    setPageDimensions({
      width: pageInfo.width * scale,
      height: pageInfo.height * scale,
    });

    // Filter paragraphs for current page
    const pageParagraphs = document.paragraphs.filter((p) => p.page === currentPage);
    setTextContent(pageParagraphs);
  }, [currentPage, pageInfo, document.paragraphs, scale]);

  const handleZoomIn = useCallback(() => {
    setScale((s) => Math.min(s + 0.25, 3));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((s) => Math.max(s - 0.25, 0.5));
  }, []);

  const handlePrevPage = useCallback(() => {
    if (currentPage > 1) {
      // Will be handled by parent via page change
    }
  }, [currentPage]);

  const handleNextPage = useCallback(() => {
    if (currentPage < document.pages.length) {
      // Will be handled by parent via page change
    }
  }, [currentPage, document.pages.length]);

  // Get annotations for current page
  const pageAnnotations = annotations.filter((a) => a.page === currentPage);

  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-200">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevPage}
            disabled={currentPage <= 1}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Trang trước"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600">
            Trang {currentPage} / {document.pages.length}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage >= document.pages.length}
            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Trang sau"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Thu nhỏ"
          >
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-sm text-gray-600 w-16 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Phóng to"
          >
            <ZoomIn className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* PDF Content */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-4"
      >
        <div
          className="relative mx-auto bg-white shadow-lg"
          style={{
            width: pageDimensions.width,
            height: pageDimensions.height,
          }}
        >
          {/* Text Content Layer */}
          <div className="absolute inset-0 overflow-hidden">
            {textContent.map((paragraph) => (
              <div
                key={paragraph.id}
                className="absolute text-black select-text"
                style={{
                  left: paragraph.bbox.x * scale,
                  top: pageDimensions.height - (paragraph.bbox.y + paragraph.bbox.height) * scale,
                  width: paragraph.bbox.width * scale,
                  height: paragraph.bbox.height * scale,
                  fontSize: (paragraph.style?.fontSize || 12) * scale,
                  fontWeight: paragraph.style?.fontWeight || 'normal',
                  textAlign: paragraph.style?.textAlign || 'left',
                  fontFamily: paragraph.style?.fontFamily || 'Times New Roman',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 2px',
                }}
              >
                <span className="whitespace-pre-wrap break-words">
                  {paragraph.text}
                </span>
              </div>
            ))}
          </div>

          {/* Annotation Layer */}
          <div className="absolute inset-0 pointer-events-none">
            {pageAnnotations.map((annotation) => {
              const isSelected = selectedAnnotation?.annotationId === annotation.annotationId;
              const screenPos = pdfToScreen(
                annotation.bbox,
                pageInfo?.height || 0,
                scale
              );

              return (
                <div
                  key={annotation.annotationId}
                  className={`absolute pointer-events-auto cursor-pointer transition-all ${
                    isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                  }`}
                  style={{
                    left: screenPos.x,
                    top: screenPos.y,
                    width: screenPos.width,
                    height: screenPos.height,
                    backgroundColor: annotation.color,
                    opacity: annotation.opacity,
                  }}
                  onClick={() => onAnnotationClick(annotation)}
                  title={annotation.comments[0]?.content || ''}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

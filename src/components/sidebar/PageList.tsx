'use client';

import { Page } from '@/types/document';
import { Annotation } from '@/types/annotation';

interface PageListProps {
  pages: Page[];
  currentPage: number;
  annotations: Annotation[];
  onPageSelect: (page: number) => void;
}

export default function PageList({
  pages,
  currentPage,
  annotations,
  onPageSelect,
}: PageListProps) {
  const getAnnotationCount = (pageNum: number) => {
    return annotations.filter((a) => a.page === pageNum).length;
  };

  return (
    <div className="p-2">
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
        Trang
      </h3>
      <div className="space-y-1">
        {pages.map((page) => {
          const annotationCount = getAnnotationCount(page.pageNumber);
          const isActive = page.pageNumber === currentPage;

          return (
            <button
              key={page.pageNumber}
              onClick={() => onPageSelect(page.pageNumber)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors relative ${
                isActive
                  ? 'bg-blue-100 text-blue-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span>Trang {page.pageNumber}</span>
              {annotationCount > 0 && (
                <span className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 text-xs font-medium bg-orange-500 text-white rounded-full">
                  {annotationCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

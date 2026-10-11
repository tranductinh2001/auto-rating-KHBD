'use client';

import { useState } from 'react';
import { Page, Section, Activity } from '@/types/document';
import { Annotation } from '@/types/annotation';
import { FileText, Layers, ListFilter, AlertTriangle, AlertCircle, Compass, ChevronRight } from 'lucide-react';

interface PageListProps {
  pages: Page[];
  currentPage: number;
  annotations: Annotation[];
  sections?: Section[];
  activities?: Activity[];
  onPageSelect: (page: number) => void;
  onActivitySelect?: (activity: Activity) => void;
}

export default function PageList({
  pages,
  currentPage,
  annotations,
  sections = [],
  activities = [],
  onPageSelect,
  onActivitySelect,
}: PageListProps) {
  const [activeTab, setActiveTab] = useState<'pages' | 'outline'>('pages');
  const [filterWithIssuesOnly, setFilterWithIssuesOnly] = useState(false);

  const getPageAnnotations = (pageNum: number) => {
    return annotations.filter((a) => a.page === pageNum);
  };

  const hasHighSeverityIssue = (pageNum: number) => {
    const pageAnnos = getPageAnnotations(pageNum);
    return pageAnnos.some((a) => a.color.includes('FFEB') || a.color.includes('FFCD'));
  };

  const displayedPages = filterWithIssuesOnly
    ? pages.filter((p) => getPageAnnotations(p.pageNumber).length > 0)
    : pages;

  return (
    <div className="h-full flex flex-col bg-slate-50/80 border-r border-slate-200">
      {/* Sidebar Header Tabs */}
      <div className="p-2 border-b border-slate-200 bg-white">
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold text-slate-600">
          <button
            onClick={() => setActiveTab('pages')}
            className={`flex-1 py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'pages'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Trang ({pages.length})
          </button>
          <button
            onClick={() => setActiveTab('outline')}
            className={`flex-1 py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'outline'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Cấu Trúc ({activities.length || sections.length})
          </button>
        </div>
      </div>

      {/* Pages Tab View */}
      {activeTab === 'pages' && (
        <>
          <div className="px-3 py-2 border-b border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
            <span>Danh sách trang</span>
            <button
              onClick={() => setFilterWithIssuesOnly(!filterWithIssuesOnly)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                filterWithIssuesOnly
                  ? 'bg-orange-100 text-orange-700'
                  : 'hover:bg-slate-200 text-slate-600'
              }`}
            >
              {filterWithIssuesOnly ? 'Tất cả trang' : 'Chỉ trang có lỗi'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {displayedPages.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Không có trang nào có nhận xét
              </div>
            ) : (
              displayedPages.map((page) => {
                const pageAnnos = getPageAnnotations(page.pageNumber);
                const count = pageAnnos.length;
                const isActive = page.pageNumber === currentPage;
                const hasCritical = hasHighSeverityIssue(page.pageNumber);

                return (
                  <button
                    key={page.pageNumber}
                    onClick={() => onPageSelect(page.pageNumber)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs transition-all relative border ${
                      isActive
                        ? 'bg-blue-50/90 border-blue-300 text-blue-900 shadow-sm ring-1 ring-blue-400/20'
                        : 'bg-white hover:bg-slate-100/80 border-slate-200/80 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center font-bold text-[11px] ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {page.pageNumber}
                        </span>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800">
                            Trang {page.pageNumber}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {page.width} × {page.height} pt
                          </span>
                        </div>
                      </div>

                      {count > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            hasCritical
                              ? 'bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-amber-100 text-amber-700 border border-amber-200'
                          }`}
                          title={`${count} nhận xét`}
                        >
                          {hasCritical ? (
                            <AlertCircle className="w-2.5 h-2.5" />
                          ) : (
                            <AlertTriangle className="w-2.5 h-2.5" />
                          )}
                          {count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Outline Tab View */}
      {activeTab === 'outline' && (
        <div className="flex-1 overflow-y-auto p-2 space-y-3">
          {/* Activities */}
          {activities.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-indigo-500" />
                <span>Hoạt Động Dạy Học</span>
              </div>
              <div className="mt-1 space-y-1">
                {activities.map((act) => (
                  <button
                    key={act.activityId}
                    onClick={() => {
                      onPageSelect(act.startPage);
                      if (onActivitySelect) onActivitySelect(act);
                    }}
                    className={`w-full text-left p-2 rounded-lg text-xs border transition-all flex items-start justify-between gap-2 ${
                      currentPage === act.startPage
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-medium'
                        : 'bg-white hover:bg-slate-100 border-slate-200/70 text-slate-700'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 truncate">
                        {act.title || act.type}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Trang {act.startPage} {act.duration ? `• ${act.duration}` : ''}
                      </p>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sections */}
          {sections.length > 0 && (
            <div>
              <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-blue-500" />
                <span>Các Phần Giáo Án</span>
              </div>
              <div className="mt-1 space-y-1">
                {sections.map((sec) => (
                  <button
                    key={sec.sectionId}
                    onClick={() => onPageSelect(sec.startPage)}
                    className="w-full text-left p-2 rounded-lg text-xs bg-white hover:bg-slate-100 border border-slate-200/70 text-slate-700 transition-all flex items-center justify-between"
                  >
                    <span className="font-medium truncate">{sec.title}</span>
                    <span className="text-[10px] text-slate-400 ml-1">T{sec.startPage}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

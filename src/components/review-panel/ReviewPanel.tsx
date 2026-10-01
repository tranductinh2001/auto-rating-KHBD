'use client';

import { useState, useMemo } from 'react';
import { DocumentIR } from '@/types/document';
import { Review } from '@/types/review';
import { Annotation } from '@/types/annotation';
import { cn } from '@/lib/utils/helper';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';

interface ReviewPanelProps {
  reviews: Review[];
  annotations: Annotation[];
  document: DocumentIR;
  selectedAnnotation: Annotation | null;
  onReviewClick: (review: Review) => void;
  onAnnotationClick: (annotation: Annotation) => void;
}

export default function ReviewPanel({
  reviews,
  annotations,
  document,
  selectedAnnotation,
  onReviewClick,
  onAnnotationClick,
}: ReviewPanelProps) {
  const [filterSeverity, setFilterSeverity] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['WARNING', 'ERROR']));

  // Group reviews by severity
  const groupedReviews = useMemo(() => {
    const groups: Record<string, Review[]> = {
      CRITICAL: [],
      ERROR: [],
      WARNING: [],
      INFO: [],
    };

    for (const review of reviews) {
      if (groups[review.severity]) {
        groups[review.severity].push(review);
      }
    }

    return groups;
  }, [reviews]);

  const toggleGroup = (severity: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(severity)) {
      newExpanded.delete(severity);
    } else {
      newExpanded.add(severity);
    }
    setExpandedGroups(newExpanded);
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
      case 'ERROR':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'INFO':
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
      case 'ERROR':
        return 'bg-red-50 border-red-200';
      case 'WARNING':
        return 'bg-orange-50 border-orange-200';
      case 'INFO':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getSeverityLabel = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return 'Nghiêm trọng';
      case 'ERROR':
        return 'Lỗi';
      case 'WARNING':
        return 'Cảnh báo';
      case 'INFO':
        return 'Thông tin';
      default:
        return severity;
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200">
        <h2 className="font-semibold text-gray-800">AI Reviews</h2>
        <p className="text-sm text-gray-500 mt-1">
          {reviews.length} nhận xét được tìm thấy
        </p>
      </div>

      {/* Review List */}
      <div className="flex-1 overflow-y-auto">
        {reviews.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <CheckCircle2 className="w-12 h-12 mx-auto mb-2 text-green-500" />
            <p>Không có vấn đề nào được phát hiện!</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {['CRITICAL', 'ERROR', 'WARNING', 'INFO'].map((severity) => {
              const groupReviews = groupedReviews[severity];
              if (!groupReviews || groupReviews.length === 0) return null;

              const isExpanded = expandedGroups.has(severity);

              return (
                <div key={severity}>
                  {/* Group Header */}
                  <button
                    onClick={() => toggleGroup(severity)}
                    className={cn(
                      'w-full px-4 py-3 flex items-center justify-between border-l-4',
                      getSeverityColor(severity).split(' ')[0],
                      getSeverityColor(severity).split(' ')[1].replace('border-', 'border-l-')
                    )}
                    style={{
                      borderLeftColor: severity === 'ERROR' || severity === 'CRITICAL' ? '#ef4444' :
                        severity === 'WARNING' ? '#f97316' : '#3b82f6'
                    }}
                  >
                    <div className="flex items-center gap-2">
                      {getSeverityIcon(severity)}
                      <span className="font-medium text-gray-700">
                        {getSeverityLabel(severity)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500">
                        {groupReviews.length}
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </div>
                  </button>

                  {/* Group Reviews */}
                  {isExpanded && (
                    <div className="divide-y divide-gray-100">
                      {groupReviews.map((review) => {
                        const annotation = annotations.find(
                          (a) => a.reviewId === review.reviewId
                        );
                        const isSelected = selectedAnnotation?.reviewId === review.reviewId;

                        return (
                          <button
                            key={review.reviewId}
                            onClick={() => {
                              onReviewClick(review);
                              if (annotation) {
                                onAnnotationClick(annotation);
                              }
                            }}
                            className={cn(
                              'w-full text-left p-4 transition-colors',
                              isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                            )}
                          >
                            <div className="flex items-start gap-2">
                              <MessageSquare className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-gray-800 line-clamp-2">
                                  {review.message}
                                </p>
                                {review.suggestion && (
                                  <p className="text-xs text-gray-500 mt-1 italic">
                                    💡 {review.suggestion}
                                  </p>
                                )}
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="text-xs text-gray-400">
                                    {review.targetId}
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    •
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    {Math.round(review.confidence * 100)}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Summary */}
      <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">Tổng quan:</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              {(groupedReviews.ERROR?.length || 0) + (groupedReviews.CRITICAL?.length || 0)}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-orange-500"></span>
              {groupedReviews.WARNING?.length || 0}
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              {groupedReviews.INFO?.length || 0}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

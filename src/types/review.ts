// Review Types

import { TargetType } from './annotation';

export type ReviewSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export type ReviewType =
  | 'MISSING_REQUIREMENT'
  | 'UNCLEAR_INSTRUCTION'
  | 'INCONSISTENT'
  | 'INCOMPLETE'
  | 'INCORRECT'
  | 'SUGGESTION'
  | 'BEST_PRACTICE'
  | 'COMPLIANCE'
  | 'FORMAT'
  | 'STYLE';

export interface Review {
  reviewId: string;
  ruleId: string;
  targetId: string;
  targetType: TargetType;
  severity: ReviewSeverity;
  type: ReviewType;
  message: string;
  suggestion?: string;
  confidence: number;
  createdAt: string;
}

export interface ReviewGroup {
  severity: ReviewSeverity;
  count: number;
  reviews: Review[];
}

export interface ReviewSummary {
  totalReviews: number;
  bySeverity: Record<ReviewSeverity, number>;
  byType: Record<ReviewType, number>;
  groups: ReviewGroup[];
}

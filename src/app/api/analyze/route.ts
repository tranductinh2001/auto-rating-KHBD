// Analyze API Route - Semantic Classification & Review

import { NextRequest, NextResponse } from 'next/server';
import { DocumentIR, SemanticLabel } from '@/types/document';
import { Review } from '@/types/review';
import { Annotation } from '@/types/annotation';
import { Rule } from '@/types/rule';
import { getBeekOneClient } from '@/lib/ai/client';
import { classifyParagraphs } from '@/lib/ai/classifier';
import { generateReview } from '@/lib/ai/reviewer';
import { resolveTarget, getAnnotationPosition } from '@/lib/coordinate/mapper';
import { getEnabledRules } from '@/lib/rules/registry';
import { logger } from '@/lib/utils/logger';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { document, options } = body as {
      document: DocumentIR;
      options?: {
        classify?: boolean;
        review?: boolean;
        rules?: Rule[];
      };
    };

    if (!document) {
      return NextResponse.json(
        { success: false, error: 'No document provided' },
        { status: 400 }
      );
    }

    const {
      classify = true,
      review = true,
      rules = getEnabledRules(),
    } = options || {};

    const errors: string[] = [];

    logger.info('Starting analysis', { documentId: document.documentId });

    // Step 1: Semantic Classification
    let semanticLabels: SemanticLabel[] = [];
    if (classify) {
      logger.info('Classifying paragraphs');
      try {
        const client = getBeekOneClient();
        semanticLabels = await classifyParagraphs(
          client,
          document.paragraphs.map((p) => ({
            id: p.id,
            text: p.text,
            page: p.page,
            type: p.type,
          }))
        );
        logger.info(`Classified ${semanticLabels.length} paragraphs`);
      } catch (error) {
        logger.error('Classification failed', error);
        errors.push(`Classification: ${(error as Error).message}`);
        // Fallback
        semanticLabels = document.paragraphs.map((p) => ({
          id: uuidv4(),
          targetId: p.id,
          targetType: 'paragraph' as const,
          label: 'UNKNOWN' as const,
          confidence: 0,
          source: 'ai' as const,
        }));
      }
    }

    // Step 2: AI Review
    let reviews: Review[] = [];
    if (review) {
      logger.info('Generating AI review');
      try {
        const client = getBeekOneClient();
        const reviewResult = await generateReview(
          client,
          {
            document,
            paragraphs: document.paragraphs,
            tables: document.tables,
            activities: document.activities,
            semanticLabels,
          },
          rules
        );
        reviews = reviewResult.reviews;
        logger.info(`Generated ${reviews.length} reviews`);
      } catch (error) {
        logger.error('Review failed', error);
        errors.push(`Review: ${(error as Error).message}`);
      }
    }

    // Step 3: Map reviews to annotations
    const annotations: Annotation[] = [];
    for (const r of reviews) {
      const resolved = resolveTarget(r.targetId, document);

      if (!resolved.found || !resolved.page || !resolved.bbox) {
        logger.warn(`Could not resolve target: ${r.targetId}`);
        continue;
      }

      const annotation: Annotation = {
        annotationId: `anno_${uuidv4().substring(0, 8)}`,
        type: 'highlight',
        reviewId: r.reviewId,
        targetId: r.targetId,
        targetType: r.targetType,
        page: resolved.page,
        bbox: resolved.bbox,
        color: getSeverityColor(r.severity),
        opacity: 0.3,
        comments: [
          {
            id: `comment_${uuidv4().substring(0, 8)}`,
            author: 'AI Reviewer',
            content: r.message,
            createdAt: new Date().toISOString(),
          },
        ],
        resolved: false,
      };

      annotations.push(annotation);
    }

    logger.info('Analysis completed', {
      semanticLabels: semanticLabels.length,
      reviews: reviews.length,
      annotations: annotations.length,
      errors: errors.length,
    });

    return NextResponse.json({
      success: true,
      semanticLabels,
      reviews,
      annotations,
      errors,
    });
  } catch (error) {
    logger.error('Analysis failed', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Analysis failed',
      },
      { status: 500 }
    );
  }
}

function getSeverityColor(severity: Review['severity']): string {
  switch (severity) {
    case 'INFO':
      return '#E3F2FD';
    case 'WARNING':
      return '#FFF3E0';
    case 'ERROR':
      return '#FFEBEE';
    case 'CRITICAL':
      return '#FFCDD2';
    default:
      return '#FFF9C4';
  }
}

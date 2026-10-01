#!/usr/bin/env npx tsx

/**
 * KHBD Lab - End-to-End Test Harness
 *
 * Usage:
 *   npx tsx scripts/test-khbd.ts ./samples/khbd.pdf
 *   npx tsx scripts/test-khbd.ts ./samples/khbd.pdf --no-ai
 */

import * as fs from 'fs';
import * as path from 'path';
import { parsePDF, extractTables, TextItem } from '../src/lib/pdf-parser/parser';
import { extractTables as extractTablesFn } from '../src/lib/pdf-parser/table';
import { resolveTarget, validateBoundingBox } from '../src/lib/coordinate/mapper';
import { DocumentIR, Paragraph, Table, TableCell, Section, Activity } from '../src/types/document';
import { SemanticLabel } from '../src/types/ai';
import { Review } from '../src/types/review';
import { Annotation } from '../src/types/annotation';

// ============================================================================
// CONFIG
// ============================================================================

const BATCH_SIZE = 30;
const MAX_RETRIES = 3;

// Colors for terminal output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
};

function log(color: keyof typeof colors, prefix: string, message: string) {
  console.log(`${colors[color]}${prefix}${colors.reset} ${message}`);
}

function logHeader(message: string) {
  console.log(`\n${colors.cyan}${'='.repeat(80)}${colors.reset}`);
  console.log(`${colors.cyan}${message}${colors.reset}`);
  console.log(`${colors.cyan}${'='.repeat(80)}${colors.reset}\n`);
}

function logStep(step: string) {
  console.log(`\n${colors.blue}▶ ${step}${colors.reset}`);
}

// ============================================================================
// TYPES
// ============================================================================

interface TestResult {
  component: string;
  result: 'PASS' | 'FAIL' | 'PARTIAL' | 'WARNING';
  message: string;
  details?: string;
}

interface TestStats {
  totalParagraphs: number;
  mappedParagraphs: number;
  totalTables: number;
  totalCells: number;
  totalSections: number;
  totalActivities: number;
  totalReviews: number;
  totalAnnotations: number;
  semanticCoverage: number;
  aiCalls: number;
  retries: number;
  latency: number;
  tokenUsage: number;
}

interface AuditReport {
  runId: string;
  timestamp: string;
  pdfFile: string;
  results: TestResult[];
  stats: TestStats;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  const args = process.argv.slice(2);
  const pdfPath = args[0];
  const skipAI = args.includes('--no-ai');

  if (!pdfPath) {
    console.error('Usage: npx tsx scripts/test-khbd.ts <pdf-path> [--no-ai]');
    process.exit(1);
  }

  const runId = `run_${Date.now()}`;
  const outputDir = path.join(process.cwd(), 'outputs', 'test', runId);

  logHeader(`KHBD LAB - END-TO-END TEST`);
  log('cyan', 'RUN ID:', runId);
  log('cyan', 'PDF:', pdfPath);
  log('cyan', 'SKIP AI:', skipAI ? 'YES' : 'NO');
  log('cyan', 'OUTPUT:', outputDir);

  // Create output directory
  fs.mkdirSync(outputDir, { recursive: true });

  const errors: string[] = [];
  const warnings: string[] = [];
  const results: TestResult[] = [];
  const stats: TestStats = {
    totalParagraphs: 0,
    mappedParagraphs: 0,
    totalTables: 0,
    totalCells: 0,
    totalSections: 0,
    totalActivities: 0,
    totalReviews: 0,
    totalAnnotations: 0,
    semanticCoverage: 0,
    aiCalls: 0,
    retries: 0,
    latency: 0,
    tokenUsage: 0,
  };

  const startTime = Date.now();

  try {
    // ========================================================================
    // STEP 1: LOAD PDF
    // ========================================================================
    logStep('STEP 1: LOAD PDF');

    if (!fs.existsSync(pdfPath)) {
      throw new Error(`PDF file not found: ${pdfPath}`);
    }

    const pdfBuffer = fs.readFileSync(pdfPath);
    const arrayBuffer = pdfBuffer.buffer.slice(
      pdfBuffer.byteOffset,
      pdfBuffer.byteOffset + pdfBuffer.byteLength
    );

    log('green', '✓', `Loaded PDF: ${pdfBuffer.length} bytes`);

    // ========================================================================
    // STEP 2: PARSE PDF
    // ========================================================================
    logStep('STEP 2: PARSE PDF');

    const parseStart = Date.now();
    const parseResult = await parsePDF(arrayBuffer);
    const document = parseResult.document;
    document.metadata.filename = path.basename(pdfPath);

    stats.totalParagraphs = document.paragraphs.length;
    stats.totalSections = document.sections.length;
    stats.totalActivities = document.activities.length;

    log('green', '✓', `Parsed ${document.pages.length} pages`);
    log('green', '✓', `Extracted ${document.paragraphs.length} paragraphs`);
    log('green', '✓', `Detected ${document.sections.length} sections`);
    log('green', '✓', `Detected ${document.activities.length} activities`);

    // Save parse result
    fs.writeFileSync(
      path.join(outputDir, '01_parse_result.json'),
      JSON.stringify(parseResult, null, 2)
    );

    // ========================================================================
    // STEP 3: VALIDATE PARAGRAPHS
    // ========================================================================
    logStep('STEP 3: VALIDATE PARAGRAPHS');

    if (document.paragraphs.length === 0) {
      results.push({
        component: 'Paragraph extraction',
        result: 'FAIL',
        message: 'No paragraphs extracted from PDF',
      });
      errors.push('STOP: No paragraphs extracted');
      await generateReport(runId, outputDir, pdfPath, results, stats, errors, warnings);
      process.exit(1);
    }

    // Validate paragraph structure
    let invalidParagraphs = 0;
    for (const p of document.paragraphs) {
      if (!p.id || !p.text || !p.bbox || !p.page) {
        invalidParagraphs++;
      }
    }

    if (invalidParagraphs === 0) {
      results.push({
        component: 'Paragraph extraction',
        result: 'PASS',
        message: `All ${document.paragraphs.length} paragraphs valid`,
      });
    } else {
      results.push({
        component: 'Paragraph extraction',
        result: 'FAIL',
        message: `${invalidParagraphs} invalid paragraphs`,
      });
    }

    // ========================================================================
    // STEP 4: PRINT PARAGRAPHS
    // ========================================================================
    logStep('STEP 4: PRINT PARAGRAPHS');

    console.log('\n--- PARAGRAPHS ---');
    for (const p of document.paragraphs) {
      console.log(`[${p.id}]`);
      console.log(`  page=${p.page}`);
      console.log(`  type=${p.type}`);
      console.log(`  bbox={x:${p.bbox.x.toFixed(1)},y:${p.bbox.y.toFixed(1)},w:${p.bbox.width.toFixed(1)},h:${p.bbox.height.toFixed(1)}}`);
      console.log(`  text="${p.text.substring(0, 80)}${p.text.length > 80 ? '...' : ''}"`);
      console.log();
    }

    // Save paragraphs
    fs.writeFileSync(
      path.join(outputDir, '02_paragraphs.json'),
      JSON.stringify(document.paragraphs, null, 2)
    );

    // ========================================================================
    // STEP 5: EXTRACT TABLES
    // ========================================================================
    logStep('STEP 5: EXTRACT TABLES');

    const tables = extractTablesFn(parseResult.textItems);
    document.tables = tables;

    stats.totalTables = tables.length;
    stats.totalCells = tables.reduce((sum, t) => sum + t.cells.length, 0);

    log('green', '✓', `Extracted ${tables.length} tables with ${stats.totalCells} cells`);

    // Print tables
    console.log('\n--- TABLES ---');
    for (const table of tables) {
      console.log(`\nTABLE ${table.tableId}`);
      console.log(`  page=${table.page}`);
      console.log(`  rows=${table.rows}, cols=${table.columns}`);
      console.log(`  bbox={x:${table.bbox.x.toFixed(1)},y:${table.bbox.y.toFixed(1)},w:${table.bbox.width.toFixed(1)},h:${table.bbox.height.toFixed(1)}}`);
      console.log('  Headers:', table.headers);

      for (const cell of table.cells.slice(0, 10)) {
        console.log(`  cell[${cell.row},${cell.column}]: "${cell.text.substring(0, 40)}${cell.text.length > 40 ? '...' : ''}"`);
      }
      if (table.cells.length > 10) {
        console.log(`  ... and ${table.cells.length - 10} more cells`);
      }
    }

    // Check for table warnings
    if (tables.length === 0) {
      warnings.push('No tables detected - PDF may contain tables that were not detected');
      results.push({
        component: 'Table extraction',
        result: 'WARNING',
        message: 'No tables detected',
        details: 'Check if PDF contains tables that should be extracted',
      });
    } else {
      results.push({
        component: 'Table extraction',
        result: 'PASS',
        message: `Extracted ${tables.length} tables`,
      });
    }

    fs.writeFileSync(
      path.join(outputDir, '03_tables.json'),
      JSON.stringify(tables, null, 2)
    );

    // ========================================================================
    // STEP 6: VALIDATE SECTIONS & ACTIVITIES
    // ========================================================================
    logStep('STEP 6: VALIDATE SECTIONS & ACTIVITIES');

    // Check section references
    let invalidSectionRefs = 0;
    const paragraphIds = new Set(document.paragraphs.map(p => p.id));

    for (const section of document.sections) {
      if (section.startParagraphId && !paragraphIds.has(section.startParagraphId)) {
        invalidSectionRefs++;
      }
      if (section.endParagraphId && !paragraphIds.has(section.endParagraphId)) {
        invalidSectionRefs++;
      }
    }

    if (invalidSectionRefs === 0) {
      results.push({
        component: 'Section detection',
        result: 'PASS',
        message: `All ${document.sections.length} sections have valid references`,
      });
    } else {
      results.push({
        component: 'Section detection',
        result: 'FAIL',
        message: `${invalidSectionRefs} invalid section references`,
      });
    }

    // Check activity references
    let invalidActivityRefs = 0;
    for (const activity of document.activities) {
      if (activity.startParagraphId && !paragraphIds.has(activity.startParagraphId)) {
        invalidActivityRefs++;
      }
      if (activity.endParagraphId && !paragraphIds.has(activity.endParagraphId)) {
        invalidActivityRefs++;
      }
    }

    if (invalidActivityRefs === 0) {
      results.push({
        component: 'Activity detection',
        result: 'PASS',
        message: `All ${document.activities.length} activities have valid references`,
      });
    } else {
      results.push({
        component: 'Activity detection',
        result: 'FAIL',
        message: `${invalidActivityRefs} invalid activity references`,
      });
    }

    fs.writeFileSync(
      path.join(outputDir, '04_sections_activities.json'),
      JSON.stringify({ sections: document.sections, activities: document.activities }, null, 2)
    );

    // ========================================================================
    // STEP 7: SKIP AI OR RUN CLASSIFICATION
    // ========================================================================
    if (skipAI) {
      logStep('STEP 7: SKIP AI (--no-ai flag)');
      warnings.push('AI classification skipped via --no-ai flag');

      // Assign UNKNOWN to all paragraphs
      document.semanticLabels = document.paragraphs.map(p => ({
        id: `label_${p.id}`,
        targetId: p.id,
        targetType: 'paragraph' as const,
        label: 'UNKNOWN' as const,
        confidence: 0,
        source: 'heuristic' as const,
      }));
      stats.semanticCoverage = 0;

      results.push({
        component: 'Semantic classification',
        result: 'PARTIAL',
        message: 'Skipped - AI classification not run',
      });
    } else {
      // ========================================================================
      // STEP 7: SEMANTIC CLASSIFICATION (AI)
      // ========================================================================
      logStep('STEP 7: SEMANTIC CLASSIFICATION (AI)');

      try {
        const { BeekOneClient } = await import('../src/lib/ai/client');
        const { classifyParagraphs } = await import('../src/lib/ai/classifier');

        const apiKey = process.env.BEE_API_KEY;
        if (!apiKey) {
          throw new Error('BEE_API_KEY not set');
        }

        const client = new BeekOneClient(apiKey);
        const aiStart = Date.now();

        const semanticLabels = await classifyParagraphs(
          client,
          document.paragraphs.map(p => ({
            id: p.id,
            text: p.text,
            page: p.page,
            type: p.type,
          })),
          BATCH_SIZE
        );

        const aiEnd = Date.now();
        stats.latency += (aiEnd - aiStart);
        stats.aiCalls++;

        document.semanticLabels = semanticLabels;

        // Calculate coverage
        const labeledIds = new Set(semanticLabels.map(l => l.targetId));
        let covered = 0;
        for (const p of document.paragraphs) {
          if (labeledIds.has(p.id)) covered++;
        }
        stats.semanticCoverage = (covered / document.paragraphs.length) * 100;
        stats.mappedParagraphs = covered;

        // Print semantic report
        console.log('\n--- SEMANTIC LABELS ---');
        const labelCounts: Record<string, number> = {};
        for (const label of semanticLabels) {
          console.log(`${label.targetId} → ${label.label} (${(label.confidence * 100).toFixed(0)}%)`);
          labelCounts[label.label] = (labelCounts[label.label] || 0) + 1;
        }

        console.log('\n--- SEMANTIC STATISTICS ---');
        for (const [label, count] of Object.entries(labelCounts).sort()) {
          console.log(`  ${label}: ${count}`);
        }

        if (stats.semanticCoverage >= 100) {
          results.push({
            component: 'Semantic coverage',
            result: 'PASS',
            message: `${stats.semanticCoverage.toFixed(1)}% coverage`,
          });
        } else if (stats.semanticCoverage >= 80) {
          results.push({
            component: 'Semantic coverage',
            result: 'PARTIAL',
            message: `${stats.semanticCoverage.toFixed(1)}% coverage (below 100%)`,
          });
        } else {
          results.push({
            component: 'Semantic coverage',
            result: 'FAIL',
            message: `${stats.semanticCoverage.toFixed(1)}% coverage (below 80%)`,
          });
          errors.push(`Semantic coverage ${stats.semanticCoverage.toFixed(1)}% is below acceptable threshold`);
        }

        results.push({
          component: 'Semantic classification',
          result: 'PASS',
          message: `Classified ${semanticLabels.length} paragraphs`,
        });

        fs.writeFileSync(
          path.join(outputDir, '05_semantic_labels.json'),
          JSON.stringify(semanticLabels, null, 2)
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`AI Classification failed: ${message}`);
        results.push({
          component: 'Semantic classification',
          result: 'FAIL',
          message: `Error: ${message}`,
        });

        // Assign UNKNOWN as fallback
        document.semanticLabels = document.paragraphs.map(p => ({
          id: `label_${p.id}`,
          targetId: p.id,
          targetType: 'paragraph' as const,
          label: 'UNKNOWN' as const,
          confidence: 0,
          source: 'fallback' as const,
        }));
      }
    }

    // ========================================================================
    // STEP 8: RULE REVIEW (AI)
    // ========================================================================
    if (!skipAI) {
      logStep('STEP 8: RULE REVIEW (AI)');

      try {
        const { generateReview } = await import('../src/lib/ai/reviewer');
        const { getEnabledRules } = await import('../src/lib/rules/registry');

        const { BeekOneClient } = await import('../src/lib/ai/client');
        const apiKey = process.env.BEE_API_KEY;

        if (apiKey) {
          const client = new BeekOneClient(apiKey);
          const rules = getEnabledRules();

          const reviewResult = await generateReview(
            client,
            {
              document,
              paragraphs: document.paragraphs,
              tables: document.tables,
              activities: document.activities,
              semanticLabels: document.semanticLabels,
            },
            rules
          );

          document.reviews = reviewResult.reviews;
          stats.totalReviews = reviewResult.reviews.length;

          console.log('\n--- REVIEWS ---');
          for (const review of reviewResult.reviews.slice(0, 20)) {
            console.log(`[${review.reviewId}] ${review.severity}: ${review.message.substring(0, 80)}...`);
            console.log(`  targetId: ${review.targetId}`);
            if (review.suggestion) {
              console.log(`  suggestion: ${review.suggestion.substring(0, 60)}...`);
            }
          }

          results.push({
            component: 'Rule review',
            result: 'PASS',
            message: `Generated ${reviewResult.reviews.length} reviews`,
          });

          fs.writeFileSync(
            path.join(outputDir, '06_reviews.json'),
            JSON.stringify(reviewResult, null, 2)
          );
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        errors.push(`Rule review failed: ${message}`);
        results.push({
          component: 'Rule review',
          result: 'FAIL',
          message: `Error: ${message}`,
        });
      }
    }

    // ========================================================================
    // STEP 9: TARGET MAPPING & COORDINATE VALIDATION
    // ========================================================================
    logStep('STEP 9: TARGET MAPPING & COORDINATE VALIDATION');

    let mappedTargets = 0;
    let coordinateErrors = 0;

    for (const review of document.reviews) {
      const resolved = resolveTarget(review.targetId, document);

      if (resolved.found && resolved.page && resolved.bbox) {
        mappedTargets++;

        // Validate coordinate
        const pageInfo = document.pages.find(p => p.pageNumber === resolved.page);
        if (pageInfo) {
          const bboxValidation = validateBoundingBox(resolved.bbox, {
            width: pageInfo.width,
            height: pageInfo.height,
          });

          if (!bboxValidation.valid) {
            coordinateErrors++;
            errors.push(`Invalid bbox for ${review.targetId}: ${bboxValidation.errors.join(', ')}`);
          }
        }
      } else {
        errors.push(`Cannot resolve target: ${review.targetId}`);
      }
    }

    stats.totalReviews = document.reviews.length;

    if (mappedTargets === stats.totalReviews && stats.totalReviews > 0) {
      results.push({
        component: 'Target mapping',
        result: 'PASS',
        message: `${mappedTargets}/${stats.totalReviews} targets mapped`,
      });
    } else if (mappedTargets > 0) {
      results.push({
        component: 'Target mapping',
        result: 'PARTIAL',
        message: `${mappedTargets}/${stats.totalReviews} targets mapped`,
      });
    } else if (stats.totalReviews === 0) {
      results.push({
        component: 'Target mapping',
        result: 'PARTIAL',
        message: 'No reviews to map',
      });
    } else {
      results.push({
        component: 'Target mapping',
        result: 'FAIL',
        message: `${mappedTargets}/${stats.totalReviews} targets mapped`,
      });
    }

    if (coordinateErrors === 0) {
      results.push({
        component: 'Coordinate mapping',
        result: 'PASS',
        message: 'All coordinates valid',
      });
    } else {
      results.push({
        component: 'Coordinate mapping',
        result: 'FAIL',
        message: `${coordinateErrors} invalid coordinates`,
      });
    }

    // ========================================================================
    // STEP 10: CREATE ANNOTATIONS
    // ========================================================================
    logStep('STEP 10: CREATE ANNOTATIONS');

    document.annotations = [];

    for (const review of document.reviews) {
      const resolved = resolveTarget(review.targetId, document);

      if (resolved.found && resolved.page && resolved.bbox) {
        const annotation: Annotation = {
          annotationId: `anno_${review.reviewId}`,
          type: 'highlight',
          reviewId: review.reviewId,
          targetId: review.targetId,
          targetType: review.targetType,
          page: resolved.page,
          bbox: resolved.bbox,
          color: getSeverityColor(review.severity),
          opacity: 0.3,
          comments: [{
            id: `comment_${review.reviewId}`,
            author: 'AI Reviewer',
            content: review.message,
            createdAt: new Date().toISOString(),
          }],
          resolved: false,
        };

        document.annotations.push(annotation);
      }
    }

    stats.totalAnnotations = document.annotations.length;

    results.push({
      component: 'Annotation creation',
      result: 'PASS',
      message: `Created ${document.annotations.length} annotations`,
    });

    fs.writeFileSync(
      path.join(outputDir, '07_annotations.json'),
      JSON.stringify(document.annotations, null, 2)
    );

    // ========================================================================
    // STEP 11: FINAL DOCUMENT IR
    // ========================================================================
    logStep('STEP 11: FINAL DOCUMENT IR');

    fs.writeFileSync(
      path.join(outputDir, '08_final_document_ir.json'),
      JSON.stringify(document, null, 2)
    );

    results.push({
      component: 'Final IR',
      result: 'PASS',
      message: 'Document IR generated successfully',
    });

  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    errors.push(`Fatal error: ${message}`);
    log('red', '✗', `Fatal error: ${message}`);
  }

  // ========================================================================
  // GENERATE REPORT
  // ========================================================================
  await generateReport(runId, outputDir, pdfPath, results, stats, errors, warnings);
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'CRITICAL':
    case 'ERROR':
      return '#FFEBEE';
    case 'WARNING':
      return '#FFF3E0';
    case 'INFO':
      return '#E3F2FD';
    default:
      return '#FFF9C4';
  }
}

async function generateReport(
  runId: string,
  outputDir: string,
  pdfFile: string,
  results: TestResult[],
  stats: TestStats,
  errors: string[],
  warnings: string[]
) {
  const endTime = Date.now();
  const totalTime = endTime - Date.now();

  const passCount = results.filter(r => r.result === 'PASS').length;
  const failCount = results.filter(r => r.result === 'FAIL').length;
  const partialCount = results.filter(r => r.result === 'PARTIAL').length;
  const warningCount = results.filter(r => r.result === 'WARNING').length;

  let finalStatus = 'PASS';
  if (failCount > 0) finalStatus = 'FAIL';
  else if (partialCount > 0 || warningCount > 0) finalStatus = 'PARTIAL';

  const report = `# AUDIT REPORT - ${runId}

**Date:** ${new Date().toISOString()}
**PDF:** ${pdfFile}
**Status:** ${finalStatus}

---

## SUMMARY

| Metric | Value |
|--------|-------|
| Total Paragraphs | ${stats.totalParagraphs} |
| Mapped Paragraphs | ${stats.mappedParagraphs} |
| Semantic Coverage | ${stats.semanticCoverage.toFixed(1)}% |
| Tables | ${stats.totalTables} |
| Cells | ${stats.totalCells} |
| Sections | ${stats.totalSections} |
| Activities | ${stats.totalActivities} |
| Reviews | ${stats.totalReviews} |
| Annotations | ${stats.totalAnnotations} |
| AI Calls | ${stats.aiCalls} |
| Retries | ${stats.retries} |
| Latency | ${stats.latency}ms |
| Token Usage | ${stats.tokenUsage} |

---

## COMPONENT RESULTS

| Component | Result | Message |
|-----------|--------|---------|
${results.map(r => `| ${r.component} | ${r.result} | ${r.message} |`).join('\n')}

---

## ERRORS

${errors.length === 0 ? '_No errors_' : errors.map(e => `- ${e}`).join('\n')}

---

## WARNINGS

${warnings.length === 0 ? '_No warnings_' : warnings.map(w => `- ${w}`).join('\n')}

---

## FINAL STATUS

**${finalStatus}**

${failCount > 0 ? `\n⚠️ ${failCount} components failed` : ''}
${partialCount > 0 ? `\n⚡ ${partialCount} components partially passed` : ''}
${warningCount > 0 ? `\n⚠️ ${warningCount} components have warnings` : ''}

---

_Generated by KHBD Lab Test Harness_
`;

  fs.writeFileSync(path.join(outputDir, 'AUDIT_REPORT.md'), report);

  // Print summary
  logHeader('TEST SUMMARY');
  console.log(`\n${colors.white}RESULTS:${colors.reset}`);
  for (const r of results) {
    const color = r.result === 'PASS' ? 'green' : r.result === 'FAIL' ? 'red' : 'yellow';
    log(color, `[${r.result}]`, r.component);
    log('reset', '', `  ${r.message}`);
  }

  console.log(`\n${colors.white}STATISTICS:${colors.reset}`);
  console.log(`  Paragraphs: ${stats.totalParagraphs}`);
  console.log(`  Tables: ${stats.totalTables} (${stats.totalCells} cells)`);
  console.log(`  Sections: ${stats.totalSections}`);
  console.log(`  Activities: ${stats.totalActivities}`);
  console.log(`  Semantic Coverage: ${stats.semanticCoverage.toFixed(1)}%`);
  console.log(`  Reviews: ${stats.totalReviews}`);
  console.log(`  Annotations: ${stats.totalAnnotations}`);

  if (errors.length > 0) {
    console.log(`\n${colors.red}ERRORS:${colors.reset}`);
    for (const e of errors) {
      console.log(`  - ${e}`);
    }
  }

  if (warnings.length > 0) {
    console.log(`\n${colors.yellow}WARNINGS:${colors.reset}`);
    for (const w of warnings) {
      console.log(`  - ${w}`);
    }
  }

  logHeader(`FINAL: ${finalStatus}`);
  console.log(`Report saved to: ${outputDir}\n`);

  process.exit(finalStatus === 'FAIL' ? 1 : 0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});

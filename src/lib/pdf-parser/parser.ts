// PDF Parser

import { DocumentIR, Paragraph, Table, TableCell, Section, Page, BoundingBox } from '@/types/document';
import { v4 as uuidv4 } from 'uuid';

export interface ParseResult {
  document: DocumentIR;
  rawText: string;
  textItems: TextItem[];
}

export interface TextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
  transform: number[];
}

export interface PDFPageInfo {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
}

// Text item grouping configuration
const GROUPING_CONFIG = {
  lineGapThreshold: 12, // PDF points - gap between lines in same paragraph
  indentThreshold: 25, // PDF points - significant indent for new paragraph
  minParagraphLength: 2, // minimum characters
};

// Heading detection patterns
const HEADING_PATTERNS = [
  // Roman numerals: I., II., III.
  /^(I{1,3}|IV|V|VI{0,3})\.\s+(.+)/i,
  // Letters: A., B., C.
  /^[A-Z]\.\s+(.+)/i,
  // Numbers: 1., 2., 3.
  /^\d+\.\s+(.+)/,
  // Vietnamese sections
  /^(I\.\s*[^\n]+|II\.\s*[^\n]+|III\.\s*[^\n]+|IV\.\s*[^\n]+)/i,
];

// Activity detection patterns
// Use explicit alternatives to handle Vietnamese diacritics properly
const ACTIVITY_PATTERNS = [
  // "Hoat dong 1: Khoi dong" or "Hoạt động 1: Khởi động" - with activity number
  /^(?:hoat|hoạt)\s*(?:dong|động|đong)\s*\.?\s*\d+\s*[:\-]?\s*/i,
  // "Hoạt động: Khởi động" - with colon
  /^(?:hoat|hoạt)\s*(?:dong|động|đong)\s*[:]/i,
  // Standalone activity types
  /^(?:khoi|khởi|khỏi)\s*(?:dong|động|đong)/i,
  /^(?:hinh|hình)\s*(?:thanh|thành)\s*(?:kien|kién|kiến|kiên)\s*(?:thuc|thức|thucc)/i,
  /^(?:luyen|luyện)\s*(?:tap|tập)/i,
  /^(?:van|vận)\s*(?:dung|dụng)/i,
  /^(?:on|ôn)\s*(?:tap|tập)/i,
];

export async function parsePDF(arrayBuffer: ArrayBuffer): Promise<ParseResult> {
  // Dynamically import pdfjs-dist
  const pdfjsLib = await import('pdfjs-dist');

  // Set worker source - use local worker for Node.js compatibility
  // For browser, use CDN. For Node.js, use node_modules path
  if (typeof window === 'undefined') {
    // Node.js environment - use the worker from node_modules
    const path = await import('path');
    const workerPath = path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.js');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;
  } else {
    // Browser environment - use CDN
    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
  }

  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdfDocument = await loadingTask.promise;

  const pages: Page[] = [];
  const allTextItems: TextItem[] = [];
  let rawText = '';

  // Extract page info and text content
  for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
    const page = await pdfDocument.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });

    pages.push({
      pageNumber: pageNum,
      width: viewport.width,
      height: viewport.height,
      rotation: viewport.rotation,
    });

    const textContent = await page.getTextContent();

    for (const item of textContent.items) {
      if ('str' in item && 'transform' in item) {
        const text = item.str.trim();
        if (!text) continue;

        const transform = item.transform;
        const width = 'width' in item ? (item.width as number) : 0;
        const height = 'height' in item ? (item.height as number) : 0;

        // PDF Y is from bottom, convert to top-left for consistency
        const y = viewport.height - transform[5];

        allTextItems.push({
          text,
          x: transform[4],
          y,
          width,
          height: Math.max(height, 10),
          page: pageNum,
          transform,
        });

        rawText += text + ' ';
      }
    }

    rawText += '\n--- Page ' + pageNum + ' ---\n';
  }

  // Group text items into paragraphs
  const paragraphs = groupIntoParagraphs(allTextItems, pages);

  // Detect sections
  const sections = detectSections(paragraphs);

  // Detect activities
  const activities = detectActivities(paragraphs, sections);

  // Build DocumentIR
  const document: DocumentIR = {
    documentId: uuidv4(),
    metadata: {
      filename: 'uploaded.pdf',
      pageCount: pdfDocument.numPages,
      fileSize: arrayBuffer.byteLength,
      hash: await computeHash(arrayBuffer),
    },
    pages,
    sections,
    paragraphs,
    tables: [], // Tables will be extracted separately
    activities,
    semanticLabels: [],
    reviews: [],
    annotations: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return { document, rawText, textItems: allTextItems };
}

function groupIntoParagraphs(textItems: TextItem[], pages: Page[]): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const { lineGapThreshold, indentThreshold, minParagraphLength } = GROUPING_CONFIG;

  // Sort by page, then by Y (top to bottom), then by X (left to right)
  const sorted = [...textItems].sort((a, b) => {
    if (a.page !== b.page) return a.page - b.page;
    const yDiff = a.y - b.y;
    if (Math.abs(yDiff) > lineGapThreshold) return a.y - b.y;
    return a.x - b.x;
  });

  let currentParagraph: TextItem[] = [];
  let lastY: number | null = null;
  let lastX: number | null = null;
  let lastPage: number | null = null;

  for (const item of sorted) {
    const isNewPage = lastPage !== null && item.page !== lastPage;
    const yDiff = lastY !== null ? Math.abs(item.y - lastY) : 0;
    const xDiff = lastX !== null ? Math.abs(item.x - lastX) : 0;

    // Check for new paragraph conditions
    const isLargeGap = yDiff > lineGapThreshold;
    const isLargeIndent = isLargeGap && xDiff > indentThreshold && currentParagraph.length > 0;
    const isSignificantJump = isLargeGap && xDiff > indentThreshold * 2;

    if ((isNewPage && currentParagraph.length > 0) || isLargeGap || isLargeIndent || isSignificantJump) {
      // Save current paragraph
      if (currentParagraph.length > 0) {
        paragraphs.push(createParagraphFromItems(currentParagraph, paragraphs.length));
      }
      currentParagraph = [];
    }

    currentParagraph.push(item);
    lastY = item.y;
    lastX = item.x;
    lastPage = item.page;
  }

  // Add last paragraph
  if (currentParagraph.length > 0) {
    paragraphs.push(createParagraphFromItems(currentParagraph, paragraphs.length));
  }

  return paragraphs;
}

function createParagraphFromItems(items: TextItem[], index: number): Paragraph {
  const page = items[0].page;
  const minX = Math.min(...items.map((i) => i.x));
  const maxX = Math.max(...items.map((i) => i.x + i.width));
  const minY = Math.min(...items.map((i) => i.y));
  const maxY = Math.max(...items.map((i) => i.y + i.height));

  const text = items.map((i) => i.text).join(' ');
  const type = detectParagraphType(text);

  return {
    id: `p_${String(index + 1).padStart(4, '0')}`,
    page,
    text,
    type,
    bbox: {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
    },
  };
}

function detectParagraphType(text: string): Paragraph['type'] {
  const trimmed = text.trim();

  // Check for heading patterns
  for (const pattern of HEADING_PATTERNS) {
    if (pattern.test(trimmed)) {
      if (pattern.source.includes('I{1,3}|IV|V|VI')) {
        return 'heading_1';
      }
      if (/^[A-Z]\./i.test(trimmed)) {
        return 'heading_2';
      }
      return 'heading_3';
    }
  }

  // Check for short lines (likely headers/captions)
  if (trimmed.length < 50 && /^[A-ZÀ-ỹ]/.test(trimmed)) {
    return 'heading_3';
  }

  // Check for footer patterns
  if (/^\d+\s*\/+\s*\d+$/.test(trimmed) || /^trang\s+\d+$/i.test(trimmed)) {
    return 'footer';
  }

  // Check for list items
  if (/^[•\-\*\d\.)]+\s/.test(trimmed)) {
    return 'list_item';
  }

  return 'paragraph';
}

function detectSections(paragraphs: Paragraph[]): Section[] {
  const sections: Section[] = [];
  let currentSection: Section | null = null;

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    const isHeading = p.type.startsWith('heading_');

    if (isHeading) {
      // Close previous section
      if (currentSection) {
        currentSection.endParagraphId = paragraphs[i - 1]?.id || null;
      }

      // Start new section
      const level = p.type === 'heading_1' ? 1 : p.type === 'heading_2' ? 2 : 3;
      currentSection = {
        sectionId: `section_${String(sections.length + 1).padStart(2, '0')}`,
        title: p.text,
        level,
        startParagraphId: p.id,
        endParagraphId: null,
        startPage: p.page,
        endPage: p.page,
      };
      sections.push(currentSection);
    } else if (currentSection) {
      currentSection.endPage = p.page;
    }
  }

  // Close last section
  if (currentSection) {
    currentSection.endParagraphId = paragraphs[paragraphs.length - 1]?.id || null;
  }

  return sections;
}

function detectActivities(
  paragraphs: Paragraph[],
  sections: Section[]
): DocumentIR['activities'] {
  const activities: DocumentIR['activities'] = [];
  let currentActivity: DocumentIR['activities'][0] | null = null;

  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    const text = p.text.toLowerCase();

    // Check for activity patterns
    let isActivityStart = false;
    let activityType: DocumentIR['activities'][0]['type'] = 'unknown';
    let activityTitle = '';

    for (const pattern of ACTIVITY_PATTERNS) {
      const match = text.match(pattern);
      if (match) {
        isActivityStart = true;
        activityTitle = p.text;

        // Determine activity type
        if (text.includes('khởi') || text.includes('khoi')) {
          activityType = 'khoi_dong';
        } else if (text.includes('hình') || text.includes('hinh')) {
          activityType = 'hinh_thanh_kien_thuc';
        } else if (text.includes('luyện') || text.includes('luyen')) {
          activityType = 'luyen_tap';
        } else if (text.includes('vận') || text.includes('van')) {
          activityType = 'van_dung';
        } else if (text.includes('ôn') || text.includes('on')) {
          activityType = 'on_tap';
        }
        break;
      }
    }

    if (isActivityStart) {
      // Close previous activity
      if (currentActivity) {
        currentActivity.endParagraphId = paragraphs[i - 1]?.id || '';
      }

      // Start new activity
      currentActivity = {
        activityId: `activity_${String(activities.length + 1).padStart(2, '0')}`,
        title: activityTitle,
        type: activityType,
        startParagraphId: p.id,
        endParagraphId: '',
        startPage: p.page,
        endPage: p.page,
        teacherActionIds: [],
        studentActionIds: [],
        productIds: [],
      };
      activities.push(currentActivity);
    } else if (currentActivity) {
      currentActivity.endPage = p.page;
    }
  }

  // Close last activity
  if (currentActivity) {
    currentActivity.endParagraphId = paragraphs[paragraphs.length - 1]?.id || '';
  }

  return activities;
}

async function computeHash(arrayBuffer: ArrayBuffer): Promise<string> {
  // Simple hash using SubtleCrypto
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getPageDimensions(
  pages: Page[],
  pageNumber: number
): { width: number; height: number } | null {
  const page = pages.find((p) => p.pageNumber === pageNumber);
  if (!page) return null;
  return { width: page.width, height: page.height };
}

export function validateDocumentIR(document: DocumentIR): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check paragraphs
  const paragraphIds = new Set(document.paragraphs.map((p) => p.id));
  for (const p of document.paragraphs) {
    if (!p.id) errors.push('Paragraph missing id');
    if (!p.text) errors.push(`Paragraph ${p.id} missing text`);
    if (!p.bbox) errors.push(`Paragraph ${p.id} missing bbox`);
  }

  // Check sections reference valid paragraphs
  for (const s of document.sections) {
    if (s.startParagraphId && !paragraphIds.has(s.startParagraphId)) {
      errors.push(`Section ${s.sectionId} references invalid startParagraphId`);
    }
    if (s.endParagraphId && !paragraphIds.has(s.endParagraphId)) {
      errors.push(`Section ${s.sectionId} references invalid endParagraphId`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

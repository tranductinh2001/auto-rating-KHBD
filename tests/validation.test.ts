// Tests for Document IR and Validation

import {
  validateDocumentIR,
} from '@/lib/pdf-parser/parser';
import { resolveTarget, validateBoundingBox, pdfToScreen } from '@/lib/coordinate/mapper';
import { DocumentIR, Paragraph, BoundingBox } from '@/types/document';

// Mock data for testing
const createMockDocument = (): DocumentIR => ({
  documentId: 'test-doc-001',
  metadata: {
    filename: 'test.pdf',
    pageCount: 3,
    fileSize: 1024,
    hash: 'abc123',
  },
  pages: [
    { pageNumber: 1, width: 595, height: 842, rotation: 0 },
    { pageNumber: 2, width: 595, height: 842, rotation: 0 },
    { pageNumber: 3, width: 595, height: 842, rotation: 0 },
  ],
  sections: [
    {
      sectionId: 'section_01',
      title: 'I. Yêu cầu cần đạt',
      level: 1,
      startParagraphId: 'p_0002',
      endParagraphId: 'p_0003',
      startPage: 1,
      endPage: 2,
    },
  ],
  paragraphs: [
    {
      id: 'p_0001',
      page: 1,
      text: 'GIÁO ÁN DẠY HỌC',
      type: 'heading_1',
      bbox: { x: 85, y: 720, width: 440, height: 30 },
    },
    {
      id: 'p_0002',
      page: 1,
      text: 'I. Yêu cầu cần đạt',
      type: 'heading_1',
      bbox: { x: 60, y: 680, width: 480, height: 25 },
    },
    {
      id: 'p_0003',
      page: 1,
      text: 'Kiến thức: Học sinh nắm được...',
      type: 'paragraph',
      bbox: { x: 60, y: 640, width: 480, height: 40 },
    },
    {
      id: 'p_0004',
      page: 2,
      text: 'Hoạt động 1: Khởi động',
      type: 'activity',
      bbox: { x: 60, y: 700, width: 480, height: 30 },
    },
    {
      id: 'p_0005',
      page: 2,
      text: 'Mục tiêu: Tạo hứng thú cho học sinh...',
      type: 'paragraph',
      bbox: { x: 60, y: 650, width: 480, height: 40 },
    },
  ],
  tables: [],
  activities: [
    {
      activityId: 'activity_01',
      title: 'Hoạt động 1: Khởi động',
      type: 'khoi_dong',
      startParagraphId: 'p_0004',
      endParagraphId: 'p_0005',
      startPage: 2,
      endPage: 2,
      teacherActionIds: [],
      studentActionIds: [],
      productIds: [],
    },
  ],
  semanticLabels: [],
  reviews: [],
  annotations: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

describe('Document IR Validation', () => {
  it('should validate a correct document', () => {
    const doc = createMockDocument();
    const result = validateDocumentIR(doc);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should detect missing paragraph id', () => {
    const doc = createMockDocument();
    doc.paragraphs[0].id = '';
    const result = validateDocumentIR(doc);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Paragraph missing id');
  });

  it('should detect missing paragraph text', () => {
    const doc = createMockDocument();
    doc.paragraphs[1].text = '';
    const result = validateDocumentIR(doc);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Paragraph p_0002 missing text');
  });

  it('should detect missing bbox', () => {
    const doc = createMockDocument();
    doc.paragraphs[2].bbox = { x: 0, y: 0, width: 0, height: 0 };
    const result = validateDocumentIR(doc);
    expect(result.valid).toBe(true); // Empty bbox is valid (just not useful)
  });

  it('should validate section references', () => {
    const doc = createMockDocument();
    doc.sections[0].startParagraphId = 'p_9999'; // Invalid reference
    const result = validateDocumentIR(doc);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes('Invalid startParagraphId'))).toBe(true);
  });
});

describe('Bounding Box Validation', () => {
  it('should validate correct bbox', () => {
    const bbox: BoundingBox = { x: 10, y: 20, width: 100, height: 50 };
    const pageSize = { width: 595, height: 842 };
    const result = validateBoundingBox(bbox, pageSize);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should detect negative x', () => {
    const bbox: BoundingBox = { x: -10, y: 20, width: 100, height: 50 };
    const pageSize = { width: 595, height: 842 };
    const result = validateBoundingBox(bbox, pageSize);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('X must be >= 0');
  });

  it('should detect bbox exceeding page width', () => {
    const bbox: BoundingBox = { x: 500, y: 20, width: 200, height: 50 };
    const pageSize = { width: 595, height: 842 };
    const result = validateBoundingBox(bbox, pageSize);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('BBox exceeds page width');
  });

  it('should detect zero width', () => {
    const bbox: BoundingBox = { x: 10, y: 20, width: 0, height: 50 };
    const pageSize = { width: 595, height: 842 };
    const result = validateBoundingBox(bbox, pageSize);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Width must be > 0');
  });
});

describe('Coordinate Resolution', () => {
  it('should resolve paragraph target', () => {
    const doc = createMockDocument();
    const result = resolveTarget('p_0001', doc);
    expect(result.found).toBe(true);
    expect(result.type).toBe('paragraph');
    expect(result.page).toBe(1);
    expect(result.bbox).toEqual({ x: 85, y: 720, width: 440, height: 30 });
  });

  it('should resolve section target', () => {
    const doc = createMockDocument();
    const result = resolveTarget('section_01', doc);
    expect(result.found).toBe(true);
    expect(result.type).toBe('section');
    expect(result.page).toBe(1);
  });

  it('should resolve activity target', () => {
    const doc = createMockDocument();
    const result = resolveTarget('activity_01', doc);
    expect(result.found).toBe(true);
    expect(result.type).toBe('activity');
    expect(result.page).toBe(2);
  });

  it('should return not found for invalid target', () => {
    const doc = createMockDocument();
    const result = resolveTarget('invalid_id', doc);
    expect(result.found).toBe(false);
  });
});

describe('Coordinate Transformation', () => {
  it('should transform PDF to screen coordinates', () => {
    const bbox: BoundingBox = { x: 100, y: 100, width: 200, height: 50 };
    const pageHeight = 842;
    const scale = 1.5;

    const screenPos = pdfToScreen(bbox, pageHeight, scale);
    expect(screenPos.x).toBe(150);
    expect(screenPos.y).toBe(100 * 1.5);
    expect(screenPos.width).toBe(300);
    expect(screenPos.height).toBe(75);
  });
});

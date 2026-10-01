# Document IR (Intermediate Representation)

## 1. Overview

Document IR is the canonical intermediate representation used throughout the pipeline.

It captures:
- Document structure (pages, sections)
- Content elements (paragraphs, tables, cells)
- Semantic metadata (labels, classifications)
- Review results (reviews, annotations)

---

## 2. Type Definitions

```typescript
// ============ Core Types ============

interface DocumentIR {
  documentId: string;
  metadata: DocumentMetadata;
  pages: Page[];
  sections: Section[];
  paragraphs: Paragraph[];
  tables: Table[];
  activities: Activity[];
  semanticLabels: SemanticLabel[];
  reviews: Review[];
  annotations: Annotation[];
  createdAt: string;
  updatedAt: string;
}

interface DocumentMetadata {
  title?: string;
  filename: string;
  pageCount: number;
  fileSize: number;
  hash: string; // SHA-256 of file content
}

interface Page {
  pageNumber: number; // 1-indexed
  width: number;  // PDF points
  height: number; // PDF points
  rotation: number; // degrees (0, 90, 180, 270)
}

interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
```

---

## 3. Section

```typescript
interface Section {
  sectionId: string;
  title: string;
  level: number; // 1 = I, 2 = A, 3 = 1, etc.
  startParagraphId: string | null;
  endParagraphId: string | null;
  startPage: number;
  endPage: number;
}
```

**Example:**
```json
{
  "sectionId": "section_01",
  "title": "I. Yêu cầu cần đạt",
  "level": 1,
  "startParagraphId": "p_0005",
  "endParagraphId": "p_0012",
  "startPage": 2,
  "endPage": 2
}
```

---

## 4. Paragraph

```typescript
interface Paragraph {
  id: string;           // e.g., "p_0001"
  page: number;         // 1-indexed
  text: string;         // Original text, never modified
  type: ParagraphType;
  bbox: BoundingBox;
  style?: ParagraphStyle;
}

type ParagraphType = 
  | 'heading_1'      // Main sections (I, II, III)
  | 'heading_2'      // Sub-sections (A, B, C or 1, 2, 3)
  | 'heading_3'      // Sub-sub-sections
  | 'paragraph'      // Normal text
  | 'list_item'      // Bullet/numbered list item
  | 'table_caption'  // Table title/description
  | 'figure_caption' // Image figure caption
  | 'footnote'       // Footnotes
  | 'footer'         // Page numbers, headers
  | 'unknown';

interface ParagraphStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  isItalic?: boolean;
  isUnderline?: boolean;
  leftIndent?: number;
  leftMargin?: number;
  lineHeight?: number;
}
```

**Example:**
```json
{
  "id": "p_0001",
  "page": 1,
  "text": "GIÁO ÁN DẠY HỌC",
  "type": "heading_1",
  "bbox": {
    "x": 85,
    "y": 720,
    "width": 440,
    "height": 30
  },
  "style": {
    "fontFamily": "Times New Roman",
    "fontSize": 16,
    "fontWeight": "bold",
    "textAlign": "center"
  }
}
```

---

## 5. Table

```typescript
interface Table {
  tableId: string;       // e.g., "table_01"
  page: number;
  caption?: string;
  bbox: BoundingBox;     // Entire table bounding box
  rows: number;
  columns: number;
  cells: TableCell[];
  headers: string[];     // Header row content
}

interface TableCell {
  cellId: string;        // e.g., "cell_01_02" (row 01, col 02)
  row: number;           // 0-indexed
  column: number;         // 0-indexed
  rowSpan: number;
  colSpan: number;
  text: string;
  bbox: BoundingBox;
  isHeader: boolean;
}
```

**Example:**
```json
{
  "tableId": "table_01",
  "page": 3,
  "caption": "Hoạt động dạy và học",
  "bbox": {
    "x": 60,
    "y": 200,
    "width": 480,
    "height": 180
  },
  "rows": 5,
  "columns": 3,
  "cells": [
    {
      "cellId": "cell_01_01",
      "row": 0,
      "column": 0,
      "rowSpan": 1,
      "colSpan": 1,
      "text": "Hoạt động GV",
      "bbox": { "x": 62, "y": 202, "width": 150, "height": 25 },
      "isHeader": true
    },
    {
      "cellId": "cell_01_02",
      "row": 0,
      "column": 1,
      "rowSpan": 1,
      "colSpan": 1,
      "text": "Hoạt động HS",
      "bbox": { "x": 215, "y": 202, "width": 150, "height": 25 },
      "isHeader": true
    },
    {
      "cellId": "cell_01_03",
      "row": 0,
      "column": 2,
      "rowSpan": 1,
      "colSpan": 1,
      "text": "Sản phẩm",
      "bbox": { "x": 368, "y": 202, "width": 170, "height": 25 },
      "isHeader": true
    }
  ],
  "headers": ["Hoạt động GV", "Hoạt động HS", "Sản phẩm"]
}
```

---

## 6. Activity

```typescript
interface Activity {
  activityId: string;    // e.g., "activity_01"
  title: string;
  type: ActivityType;
  startParagraphId: string;
  endParagraphId: string;
  startPage: number;
  endPage: number;
  duration?: string;      // e.g., "15 phút"
  teacherActionIds: string[];  // Paragraph IDs for GV actions
  studentActionIds: string[]; // Paragraph IDs for HS actions
  productIds: string[];      // Paragraph IDs for products
}

type ActivityType = 
  | 'khoi_dong'         // Warm-up / Introduction
  | 'hinh_thanh_kien_thuc'  // Knowledge formation
  | 'luyen_tap'         // Practice
  | 'van_dung'          // Application
  | 'mo_rong'           // Extension
  | 'on_tap'            // Review
  | 'khao_sat'          // Survey/Diagnostic
  | 'unknown';
```

**Example:**
```json
{
  "activityId": "activity_01",
  "title": "Hoạt động 1: Khởi động",
  "type": "khoi_dong",
  "startParagraphId": "p_0015",
  "endParagraphId": "p_0025",
  "startPage": 3,
  "endPage": 4,
  "duration": "5 phút",
  "teacherActionIds": ["p_0015", "p_0017", "p_0019"],
  "studentActionIds": ["p_0016", "p_0018", "p_0020"],
  "productIds": []
}
```

---

## 7. Semantic Label

```typescript
interface SemanticLabel {
  id: string;            // e.g., "label_01"
  targetId: string;      // References paragraph, cell, section, or activity
  targetType: TargetType;
  label: SemanticLabelType;
  confidence: number;     // 0.0 - 1.0
  source: 'ai' | 'rule' | 'heuristic';
}

type TargetType = 
  | 'paragraph'
  | 'table_cell'
  | 'section'
  | 'activity';

type SemanticLabelType = 
  | 'SECTION_HEADER'
  | 'OBJECTIVE'              // Mục tiêu bài học
  | 'LEARNING_OUTCOME'       // Yêu cầu cần đạt
  | 'TEACHER_ACTION'         // Hoạt động của GV
  | 'STUDENT_ACTION'         // Hoạt động của HS
  | 'TEACHING_MATERIAL'      // Đồ dùng dạy học
  | 'QUESTION'               // Câu hỏi
  | 'ASSESSMENT'             // Đánh giá
  | 'PRODUCT'                // Sản phẩm
  | 'INSTRUCTION'            // Hướng dẫn
  | 'INTRODUCTION'           // Mở bài/Giới thiệu
  | 'CONCLUSION'             // Kết luận
  | 'HOMEWORK'               // Bài tập về nhà
  | 'NOTE'                   // Ghi chú
  | 'UNKNOWN';
```

**Example:**
```json
{
  "id": "label_01",
  "targetId": "p_0012",
  "targetType": "paragraph",
  "label": "OBJECTIVE",
  "confidence": 0.95,
  "source": "ai"
}
```

---

## 8. Review

```typescript
interface Review {
  reviewId: string;         // e.g., "review_01"
  ruleId: string;           // Reference to rule
  targetId: string;          // What is being reviewed
  targetType: TargetType;
  severity: ReviewSeverity;
  type: ReviewType;
  message: string;           // AI-generated message
  suggestion?: string;        // Optional suggestion
  confidence: number;        // 0.0 - 1.0
  createdAt: string;
}

type ReviewSeverity = 
  | 'INFO'      // Informational
  | 'WARNING'   // Needs attention
  | 'ERROR'     // Problem found
  | 'CRITICAL'; // Serious issue

type ReviewType =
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
```

**Example:**
```json
{
  "reviewId": "review_01",
  "ruleId": "objective_001",
  "targetId": "p_0015",
  "targetType": "paragraph",
  "severity": "WARNING",
  "type": "MISSING_REQUIREMENT",
  "message": "Mục tiêu bài học chưa thể hiện rõ yêu cầu cần đạt cụ thể.",
  "suggestion": "Bổ sung yêu cầu cần đạt cụ thể, có thể đo lường được.",
  "confidence": 0.94,
  "createdAt": "2026-08-23T10:30:00Z"
}
```

---

## 9. Annotation

```typescript
interface Annotation {
  annotationId: string;     // e.g., "anno_01"
  type: AnnotationType;
  reviewId: string;         // Associated review
  targetId: string;         // PDF element being annotated
  targetType: TargetType;
  page: number;
  bbox: BoundingBox;
  color: string;            // Highlight color
  opacity: number;          // 0.0 - 1.0
  comments: Comment[];
  resolved: boolean;
}

type AnnotationType = 
  | 'highlight'
  | 'underline'
  | 'strikethrough'
  | 'comment';

interface Comment {
  id: string;
  author: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}
```

**Example:**
```json
{
  "annotationId": "anno_01",
  "type": "highlight",
  "reviewId": "review_01",
  "targetId": "p_0015",
  "targetType": "paragraph",
  "page": 4,
  "bbox": {
    "x": 85,
    "y": 455,
    "width": 410,
    "height": 28
  },
  "color": "#FFEB3B",
  "opacity": 0.4,
  "comments": [
    {
      "id": "comment_01",
      "author": "AI Reviewer",
      "content": "Mục tiêu bài học chưa thể hiện rõ yêu cầu cần đạt cụ thể.",
      "createdAt": "2026-08-23T10:30:00Z"
    }
  ],
  "resolved": false
}
```

---

## 10. Complete Example

```json
{
  "documentId": "doc_abc123",
  "metadata": {
    "title": "Giáo án Toán lớp 2",
    "filename": "giao_an_toan_2.pdf",
    "pageCount": 6,
    "fileSize": 245678,
    "hash": "sha256:abc123..."
  },
  "pages": [
    { "pageNumber": 1, "width": 595, "height": 842, "rotation": 0 },
    { "pageNumber": 2, "width": 595, "height": 842, "rotation": 0 }
  ],
  "sections": [
    {
      "sectionId": "section_01",
      "title": "I. Yêu cầu cần đạt",
      "level": 1,
      "startParagraphId": "p_0005",
      "endParagraphId": "p_0012",
      "startPage": 2,
      "endPage": 2
    }
  ],
  "paragraphs": [
    {
      "id": "p_0001",
      "page": 1,
      "text": "GIÁO ÁN DẠY HỌC",
      "type": "heading_1",
      "bbox": { "x": 85, "y": 720, "width": 440, "height": 30 }
    }
  ],
  "tables": [
    {
      "tableId": "table_01",
      "page": 3,
      "bbox": { "x": 60, "y": 200, "width": 480, "height": 180 },
      "rows": 5,
      "columns": 3,
      "cells": []
    }
  ],
  "activities": [
    {
      "activityId": "activity_01",
      "title": "Hoạt động 1: Khởi động",
      "type": "khoi_dong",
      "startParagraphId": "p_0015",
      "endParagraphId": "p_0025",
      "startPage": 3,
      "endPage": 4,
      "teacherActionIds": [],
      "studentActionIds": [],
      "productIds": []
    }
  ],
  "semanticLabels": [
    {
      "id": "label_01",
      "targetId": "p_0012",
      "targetType": "paragraph",
      "label": "OBJECTIVE",
      "confidence": 0.95,
      "source": "ai"
    }
  ],
  "reviews": [
    {
      "reviewId": "review_01",
      "ruleId": "objective_001",
      "targetId": "p_0015",
      "targetType": "paragraph",
      "severity": "WARNING",
      "type": "MISSING_REQUIREMENT",
      "message": "Mục tiêu bài học chưa thể hiện rõ yêu cầu cần đạt cụ thể.",
      "confidence": 0.94,
      "createdAt": "2026-08-23T10:30:00Z"
    }
  ],
  "annotations": [
    {
      "annotationId": "anno_01",
      "type": "highlight",
      "reviewId": "review_01",
      "targetId": "p_0015",
      "targetType": "paragraph",
      "page": 4,
      "bbox": { "x": 85, "y": 455, "width": 410, "height": 28 },
      "color": "#FFEB3B",
      "opacity": 0.4,
      "comments": [],
      "resolved": false
    }
  ],
  "createdAt": "2026-08-23T10:00:00Z",
  "updatedAt": "2026-08-23T10:30:00Z"
}
```

---

## 11. Validation Rules

### Required Fields

| Type | Required Fields |
|------|-----------------|
| DocumentIR | documentId, metadata, pages |
| Paragraph | id, page, text, bbox |
| Table | tableId, page, bbox, rows, columns, cells |
| TableCell | cellId, row, column, text, bbox |
| Activity | activityId, title, startParagraphId, endParagraphId |
| SemanticLabel | id, targetId, targetType, label |
| Review | reviewId, ruleId, targetId, targetType, severity, type, message |
| Annotation | annotationId, reviewId, targetId, targetType, page, bbox |

### Coverage Requirements

| Requirement | Target |
|-------------|--------|
| Paragraph coverage | 100% (every paragraph must have ID) |
| Semantic coverage | 100% (every paragraph must have label) |
| Mapping coverage | 100% (every targetId must resolve) |

---

## Metadata

- **Created:** 2026-08-23
- **Related:** ARCHITECTURE.md, AI_CONFIG.md, AI_REVIEW_SCHEMA.md

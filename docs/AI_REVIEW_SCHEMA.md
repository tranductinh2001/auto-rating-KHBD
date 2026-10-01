# AI Review Schema

## 1. Overview

This document defines the JSON schemas for AI-powered review of lesson plans (KHBD - Kế hoạch bài dạy).

Key principles:
- AI returns **targetId**, NOT coordinates
- Backend resolves targetId → page + bbox
- Frontend renders annotations

---

## 2. Request Schemas

### 2.1 Semantic Classification Request

**Purpose:** Classify each paragraph/cell with semantic labels.

```typescript
interface SemanticClassificationRequest {
  documentId: string;
  paragraphs: {
    id: string;
    text: string;
    page: number;
    type: string;
  }[];
  tables?: {
    id: string;
    headers: string[];
    cells: {
      id: string;
      row: number;
      column: number;
      text: string;
    }[];
  }[];
}
```

**AI Input Format:**

```
Phân loại {n} đoạn trong giáo án.

Labels BẮT BUỘC:
- SECTION_HEADER (tiêu đề)
- OBJECTIVE (mục tiêu)
- LEARNING_OUTCOME (yêu cầu cần đạt)
- TEACHER_ACTION (hoạt động của GV)
- STUDENT_ACTION (hoạt động của HS)
- TEACHING_MATERIAL (đồ dùng dạy học)
- QUESTION (câu hỏi)
- ASSESSMENT (đánh giá)
- PRODUCT (sản phẩm)
- INSTRUCTION (hướng dẫn)
- INTRODUCTION (mở bài)
- CONCLUSION (kết luận)
- HOMEWORK (bài tập về nhà)
- NOTE (ghi chú)
- UNKNOWN

Trả về JSON:
{"labels": [{"id": "p_0001", "label": "SECTION_HEADER"}, ...]}

Dưới đây là các đoạn:
{id}: {text}
...
```

---

### 2.2 Rule Evaluation Request

**Purpose:** Evaluate each rule against relevant document elements.

```typescript
interface RuleEvaluationRequest {
  documentId: string;
  ruleId: string;
  ruleName: string;
  ruleDescription: string;
  rulePrompt: string;
  context: {
    relevantParagraphs: {
      id: string;
      text: string;
      label: string;
    }[];
    relevantTables: {
      id: string;
      headers: string[];
      cells: { id: string; row: number; column: number; text: string }[];
    }[];
    relevantActivities: {
      id: string;
      title: string;
      type: string;
      teacherActions: string[];
      studentActions: string[];
    }[];
  };
}
```

**AI Input Format:**

```
Bạn là chuyên gia đánh giá giáo án. Đánh giá theo rule sau:

RULE: {ruleName}
DESCRIPTION: {ruleDescription}
PROMPT: {rulePrompt}

DOCUMENT CONTEXT:
{context}

Trả về JSON:
{
  "pass": true/false,
  "score": 0-100,
  "issues": [
    {
      "targetId": "p_0001",
      "targetType": "paragraph",
      "severity": "WARNING",
      "message": "...",
      "suggestion": "..."
    }
  ],
  "details": "..."
}
```

---

### 2.3 Comprehensive Review Request

**Purpose:** Generate comprehensive review with all rules applied.

```typescript
interface ComprehensiveReviewRequest {
  documentId: string;
  documentStructure: {
    title: string;
    sections: { id: string; title: string; level: number }[];
    paragraphs: {
      id: string;
      text: string;
      page: number;
      label: string;
    }[];
    tables: {
      id: string;
      headers: string[];
      cells: { id: string; row: number; column: number; text: string }[];
    }[];
    activities: {
      id: string;
      title: string;
      type: string;
      duration?: string;
    }[];
  };
  rules: {
    ruleId: string;
    name: string;
    description: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
  }[];
  gradingRubric?: {
    totalPoints: number;
    categories: {
      name: string;
      points: number;
      criteria: string[];
    }[];
  };
}
```

**AI Input Format:**

```
Bạn là chuyên gia đánh giá giáo án theo chuẩn Bộ Giáo dục Việt Nam.
Nhiệm vụ: Phân tích chi tiết và đưa ra nhận xét dưới dạng JSON.

## CẤU TRÚC GIÁO ÁN:
{serialized document structure}

## CÁC RULES CẦN ĐÁNH GIÁ:
{serialized rules}

## RUBRIC CHẤM ĐIỂM:
{serialized rubric}

Trả về JSON:
{
  "totalScore": 0-100,
  "categoryScores": {...},
  "reviews": [
    {
      "reviewId": "review_001",
      "ruleId": "objective_001",
      "targetId": "p_0015",
      "targetType": "paragraph",
      "severity": "WARNING",
      "type": "MISSING_REQUIREMENT",
      "message": "...",
      "suggestion": "...",
      "confidence": 0.94
    }
  ],
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "suggestions": ["...", "..."],
  "grade": "A/B/C/D/F"
}
```

---

## 3. Response Schemas

### 3.1 Semantic Classification Response

```typescript
interface SemanticClassificationResponse {
  success: boolean;
  labels: SemanticLabel[];
  error?: string;
}

interface SemanticLabel {
  id: string;
  label: SemanticLabelType;
  confidence: number;
}

type SemanticLabelType =
  | 'SECTION_HEADER'
  | 'OBJECTIVE'
  | 'LEARNING_OUTCOME'
  | 'TEACHER_ACTION'
  | 'STUDENT_ACTION'
  | 'TEACHING_MATERIAL'
  | 'QUESTION'
  | 'ASSESSMENT'
  | 'PRODUCT'
  | 'INSTRUCTION'
  | 'INTRODUCTION'
  | 'CONCLUSION'
  | 'HOMEWORK'
  | 'NOTE'
  | 'UNKNOWN';
```

**Example:**
```json
{
  "success": true,
  "labels": [
    { "id": "p_0001", "label": "SECTION_HEADER", "confidence": 0.98 },
    { "id": "p_0002", "label": "OBJECTIVE", "confidence": 0.92 },
    { "id": "p_0003", "label": "TEACHER_ACTION", "confidence": 0.87 }
  ]
}
```

---

### 3.2 Rule Evaluation Response

```typescript
interface RuleEvaluationResponse {
  success: boolean;
  ruleId: string;
  pass: boolean;
  score: number;
  issues: RuleIssue[];
  details: string;
  error?: string;
}

interface RuleIssue {
  targetId: string;
  targetType: TargetType;
  severity: ReviewSeverity;
  type: ReviewType;
  message: string;
  suggestion?: string;
}

type TargetType = 'paragraph' | 'table_cell' | 'section' | 'activity';
type ReviewSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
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
  "success": true,
  "ruleId": "objective_001",
  "pass": false,
  "score": 60,
  "issues": [
    {
      "targetId": "p_0015",
      "targetType": "paragraph",
      "severity": "WARNING",
      "type": "MISSING_REQUIREMENT",
      "message": "Mục tiêu bài học chưa thể hiện rõ yêu cầu cần đạt cụ thể.",
      "suggestion": "Bổ sung yêu cầu cần đạt cụ thể, có thể đo lường được."
    }
  ],
  "details": "Mục tiêu có đề cập kiến thức nhưng thiếu kỹ năng và thái độ."
}
```

---

### 3.3 Comprehensive Review Response

```typescript
interface ComprehensiveReviewResponse {
  success: boolean;
  totalScore: number;
  categoryScores: {
    [categoryName: string]: {
      score: number;
      maxScore: number;
      detail: string;
    };
  };
  reviews: Review[];
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  error?: string;
}

interface Review {
  reviewId: string;
  ruleId: string;
  targetId: string;
  targetType: TargetType;
  severity: ReviewSeverity;
  type: ReviewType;
  message: string;
  suggestion?: string;
  confidence: number;
}
```

**Example:**
```json
{
  "success": true,
  "totalScore": 78,
  "categoryScores": {
    "muc_tieu": { "score": 12, "maxScore": 15, "detail": "Mục tiêu đủ 3 mặt nhưng chưa rõ ràng" },
    "hoat_dong": { "score": 28, "maxScore": 35, "detail": "Thiếu hoạt động vận dụng" },
    "gv_action": { "score": 13, "maxScore": 15, "detail": "Tốt" },
    "hs_action": { "score": 12, "maxScore": 15, "detail": "HS hoạt động nhóm tốt" },
    "phuong_tien": { "score": 8, "maxScore": 10, "detail": "Đủ thiết bị" },
    "danh_gia": { "score": 5, "maxScore": 10, "detail": "Thiếu đánh giá cuối bài" }
  },
  "reviews": [
    {
      "reviewId": "review_001",
      "ruleId": "objective_001",
      "targetId": "p_0015",
      "targetType": "paragraph",
      "severity": "WARNING",
      "type": "MISSING_REQUIREMENT",
      "message": "Mục tiêu bài học chưa thể hiện rõ yêu cầu cần đạt cụ thể.",
      "suggestion": "Bổ sung yêu cầu cần đạt cụ thể, có thể đo lường được.",
      "confidence": 0.94
    }
  ],
  "strengths": [
    "Cấu trúc rõ ràng",
    "Hoạt động nhóm phù hợp",
    "Sử dụng CNTT tốt"
  ],
  "weaknesses": [
    "Mục tiêu chưa cụ thể",
    "Thiếu đánh giá cuối bài"
  ],
  "suggestions": [
    "Bổ sung yêu cầu cần đạt cho mỗi mục tiêu",
    "Thêm rubric đánh giá cuối bài"
  ],
  "grade": "B"
}
```

---

## 4. Error Responses

### 4.1 AI Parse Error

```typescript
interface AIParseError {
  success: false;
  error: {
    type: 'PARSE_ERROR';
    message: string;
    rawResponse?: string;
  };
}
```

**Example:**
```json
{
  "success": false,
  "error": {
    "type": "PARSE_ERROR",
    "message": "Không thể parse JSON từ AI response",
    "rawResponse": "Dưới đây là đánh giá: {\"reviews\": [...]}"
  }
}
```

### 4.2 AI API Error

```typescript
interface AIAPIError {
  success: false;
  error: {
    type: 'API_ERROR';
    statusCode: number;
    message: string;
    retryable: boolean;
  };
}
```

**Example:**
```json
{
  "success": false,
  "error": {
    "type": "API_ERROR",
    "statusCode": 429,
    "message": "Rate limit exceeded",
    "retryable": true
  }
}
```

### 4.3 Validation Error

```typescript
interface ValidationError {
  success: false;
  error: {
    type: 'VALIDATION_ERROR';
    message: string;
    invalidFields: {
      field: string;
      value: any;
      reason: string;
    }[];
  };
}
```

**Example:**
```json
{
  "success": false,
  "error": {
    "type": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "invalidFields": [
      {
        "field": "reviews[0].targetId",
        "value": "invalid_id",
        "reason": "targetId không tồn tại trong document"
      }
    ]
  }
}
```

---

## 5. Target Resolution

### 5.1 Backend Resolution Flow

```
1. AI returns { "targetId": "p_0015" }
       │
       ▼
2. Backend looks up p_0015 in DocumentIR.paragraphs
       │
       ▼
3. Found paragraph has page: 4, bbox: {x: 85, y: 455, width: 410, height: 28}
       │
       ▼
4. Backend creates Annotation with resolved coordinates
       │
       ▼
5. Frontend receives Annotation with page + bbox
```

### 5.2 Resolution Validation

```typescript
function resolveTarget(targetId: string, document: DocumentIR): ResolvedTarget {
  // Check paragraphs
  const paragraph = document.paragraphs.find(p => p.id === targetId);
  if (paragraph) {
    return {
      found: true,
      page: paragraph.page,
      bbox: paragraph.bbox,
      type: 'paragraph',
      element: paragraph
    };
  }
  
  // Check table cells
  for (const table of document.tables) {
    const cell = table.cells.find(c => c.cellId === targetId);
    if (cell) {
      return {
        found: true,
        page: table.page,
        bbox: cell.bbox,
        type: 'table_cell',
        element: cell
      };
    }
  }
  
  // Check sections
  const section = document.sections.find(s => s.sectionId === targetId);
  if (section) {
    return {
      found: true,
      page: section.startPage,
      bbox: getSectionBbox(section, document),
      type: 'section',
      element: section
    };
  }
  
  // Check activities
  const activity = document.activities.find(a => a.activityId === targetId);
  if (activity) {
    return {
      found: true,
      page: activity.startPage,
      bbox: getActivityBbox(activity, document),
      type: 'activity',
      element: activity
    };
  }
  
  return { found: false };
}
```

---

## 6. Severity & Type Enums

### 6.1 Severity Levels

| Level | Color | Meaning |
|-------|-------|---------|
| INFO | Blue (#2196F3) | Informational, no action needed |
| WARNING | Orange (#FF9800) | Attention needed, not critical |
| ERROR | Red (#F44336) | Problem found, should fix |
| CRITICAL | Dark Red (#B71C1C) | Serious issue, must fix |

### 6.2 Review Types

| Type | Description |
|------|-------------|
| MISSING_REQUIREMENT | Required element is missing |
| UNCLEAR_INSTRUCTION | Instruction is unclear or ambiguous |
| INCONSISTENT | Information contradicts other parts |
| INCOMPLETE | Information is incomplete |
| INCORRECT | Information is factually wrong |
| SUGGESTION | Optional improvement suggestion |
| BEST_PRACTICE | Not following best practices |
| COMPLIANCE | Does not comply with regulations |
| FORMAT | Formatting issue |
| STYLE | Writing style issue |

---

## 7. Prompt Templates

### 7.1 System Prompt

```
Bạn là chuyên gia đánh giá giáo án theo chuẩn Bộ Giáo dục Việt Nam. 
Nhiệm vụ của bạn là phân tích chi tiết nội dung giáo án và đưa ra nhận xét, góp ý cụ thể dưới dạng JSON.

Nguyên tắc:
1. Trả về JSON hợp lệ, không có markdown code block
2. Không tự đoán tọa độ - chỉ trả về targetId đã được cung cấp
3. Đánh giá khách quan dựa trên tiêu chuẩn giáo dục Việt Nam
4. Đề xuất cải thiện cụ thể và thực tế
```

### 7.2 Grading Prompt Template

```
Bạn là giáo viên có kinh nghiệm 20 năm. Chấm giáo án theo rubric.

## GIÁO ÁN CẦN CHẤM:
{lesson_plan_text}

## RUBRIC (100 điểm):

### 1. MỤC TIÊU (15 điểm)
- Đủ 3 mặt (kiến thức, kỹ năng, thái độ): 5 điểm
- Cụ thể, đo được: 5 điểm
- Phù hợp: 5 điểm

### 2. CÁC HOẠT ĐỘNG (35 điểm)
- Đủ 3 giai đoạn: 10 điểm
- Rõ ràng, cụ thể: 10 điểm
- HS được hoạt động: 10 điểm
- Thời gian hợp lý: 5 điểm

### 3. HOẠT ĐỘNG GV (15 điểm)
- Hướng dẫn rõ: 5 điểm
- Câu hỏi tốt: 5 điểm
- Sử dụng CNTT: 5 điểm

### 4. HOẠT ĐỘNG HS (15 điểm)
- HS hoạt động: 5 điểm
- Hoạt động nhóm: 5 điểm
- Thực hành: 5 điểm

### 5. PHƯƠNG TIỆN (10 điểm)
- Đủ thiết bị: 5 điểm
- Phù hợp: 5 điểm

### 6. ĐÁNH GIÁ (10 điểm)
- Đa dạng: 5 điểm
- Đầy đủ: 5 điểm
```

---

## 8. JSON Schema (Formal)

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "definitions": {
    "Review": {
      "type": "object",
      "required": ["reviewId", "ruleId", "targetId", "targetType", "severity", "type", "message", "confidence"],
      "properties": {
        "reviewId": { "type": "string" },
        "ruleId": { "type": "string" },
        "targetId": { "type": "string" },
        "targetType": {
          "type": "string",
          "enum": ["paragraph", "table_cell", "section", "activity"]
        },
        "severity": {
          "type": "string",
          "enum": ["INFO", "WARNING", "ERROR", "CRITICAL"]
        },
        "type": {
          "type": "string",
          "enum": [
            "MISSING_REQUIREMENT", "UNCLEAR_INSTRUCTION", "INCONSISTENT",
            "INCOMPLETE", "INCORRECT", "SUGGESTION", "BEST_PRACTICE",
            "COMPLIANCE", "FORMAT", "STYLE"
          ]
        },
        "message": { "type": "string" },
        "suggestion": { "type": "string" },
        "confidence": { "type": "number", "minimum": 0, "maximum": 1 }
      }
    },
    "ComprehensiveReviewResponse": {
      "type": "object",
      "required": ["success", "totalScore", "categoryScores", "reviews", "strengths", "weaknesses", "suggestions", "grade"],
      "properties": {
        "success": { "type": "boolean" },
        "totalScore": { "type": "number", "minimum": 0, "maximum": 100 },
        "categoryScores": {
          "type": "object",
          "additionalProperties": {
            "type": "object",
            "required": ["score", "maxScore", "detail"],
            "properties": {
              "score": { "type": "number" },
              "maxScore": { "type": "number" },
              "detail": { "type": "string" }
            }
          }
        },
        "reviews": {
          "type": "array",
          "items": { "$ref": "#/definitions/Review" }
        },
        "strengths": { "type": "array", "items": { "type": "string" } },
        "weaknesses": { "type": "array", "items": { "type": "string" } },
        "suggestions": { "type": "array", "items": { "type": "string" } },
        "grade": { "type": "string", "enum": ["A", "B", "C", "D", "F"] }
      }
    }
  }
}
```

---

## Metadata

- **Created:** 2026-08-23
- **Related:** AI_CONFIG.md, DOCUMENT_IR.md, ARCHITECTURE.md

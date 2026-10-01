# Architecture Document

## 1. Overview

Project Lab để đánh giá giáo án PDF với AI BeekOne.

**Mục tiêu:**
- Parse PDF → Extract paragraphs, tables, sections
- AI phân loại semantic → Đánh giá theo rules
- Map reviews vào PDF coordinates → Hiển thị highlight/comment

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                       │
├──────────────┬──────────────────────────────┬───────────────────┤
│   Sidebar    │        PDF Viewer           │   Review Panel    │
│  - Pages     │  - Canvas + Text Layer      │  - AI Reviews     │
│  - Thumbnails│  - Annotation Layer        │  - Click to go    │
│              │  - Zoom/Pan                 │                   │
└──────┬───────┴──────────────┬───────────────┴───────────────────┘
       │                      │
       │  Upload PDF          │  Get Reviews
       ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Next.js API Routes                          │
├──────────────┬──────────────────────────────┬───────────────────┤
│  /api/upload │  /api/analyze                │  /api/reviews     │
│  - Parse PDF │  - Semantic Classification    │  - Get reviews    │
│  - Extract   │  - Rule Evaluation           │  - Get targets    │
└──────────────┴──────────────────────────────┴───────────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Backend Services                            │
├──────────────┬──────────────────────────────┬───────────────────┤
│ PDF Parser   │  AI Client (BeekOne)        │  Rule Engine      │
│ - pdf.js     │  - Classification           │  - Rule Registry  │
│ - Layout     │  - Review                   │  - Evaluator      │
│ - Tables     │                             │                   │
└──────────────┴──────────────────────────────┴───────────────────┘
```

---

## 3. Pipeline Flow

```
PDF File
    │
    ▼
┌─────────────────┐
│  PDF Parser     │  ← pdf.js / react-pdf
│  - Read pages  │
│  - Extract text│
│  - Get coords  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Layout Analysis│  ← Heuristic + Code
│  - Paragraphs   │
│  - Tables       │
│  - Headings     │
│  - Sections     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Canonical Forms │  ← IDs + BBoxes
│  - Paragraphs[]│
│  - Tables[]     │
│  - Cells[]      │
│  - Sections[]   │
│  - Activities[] │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Semantic Class. │  ← AI (BeekOne)
│  - paragraphId │
│  - label        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Rule Evaluation │  ← Rule Engine
│  - ruleId       │
│  - prompts      │
│  - check        │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ AI Review      │  ← AI (BeekOne)
│  - reviews[]   │
│  - targetId    │
│  - message     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Coordinate Map  │  ← Backend
│  - targetId     │
│  - page + bbox  │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ Annotations     │  ← Frontend
│  - Highlights   │
│  - Comments     │
│  - Click events │
└─────────────────┘
```

---

## 4. Directory Structure

```
khbd-lab/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Main page (upload + viewer)
│   │   ├── layout.tsx            # Root layout
│   │   └── api/
│   │       ├── upload/route.ts   # Upload & parse PDF
│   │       ├── analyze/route.ts  # Semantic classification
│   │       └── review/route.ts   # AI review
│   │
│   ├── components/
│   │   ├── pdf-viewer/
│   │   │   ├── PDFViewer.tsx     # Main viewer component
│   │   │   ├── PDFCanvas.tsx     # Canvas rendering
│   │   │   ├── TextLayer.tsx     # Text overlay
│   │   │   ├── AnnotationLayer.tsx # Highlights & comments
│   │   │   ├── PageThumbnails.tsx # Sidebar thumbnails
│   │   │   └── Controls.tsx      # Zoom, nav controls
│   │   │
│   │   ├── sidebar/
│   │   │   ├── PageList.tsx      # Page navigation
│   │   │   └── SearchBox.tsx     # Text search
│   │   │
│   │   ├── review-panel/
│   │   │   ├── ReviewList.tsx    # AI reviews list
│   │   │   ├── ReviewItem.tsx    # Single review
│   │   │   └── ReviewDetail.tsx  # Review details
│   │   │
│   │   └── upload/
│   │       └── DropZone.tsx      # File upload
│   │
│   ├── lib/
│   │   ├── pdf-parser/
│   │   │   ├── parser.ts         # Main parser
│   │   │   ├── layout.ts         # Layout analysis
│   │   │   ├── table.ts          # Table extraction
│   │   │   └── section.ts        # Section detection
│   │   │
│   │   ├── ai/
│   │   │   ├── client.ts         # BeekOne client
│   │   │   ├── classifier.ts     # Semantic classifier
│   │   │   └── reviewer.ts       # AI reviewer
│   │   │
│   │   ├── rules/
│   │   │   ├── registry.ts       # Rule registry
│   │   │   └── evaluator.ts      # Rule evaluator
│   │   │
│   │   ├── coordinate/
│   │   │   └── mapper.ts         # Coordinate mapper
│   │   │
│   │   └── utils/
│   │       ├── logger.ts         # Logging
│   │       └── validator.ts      # Validation
│   │
│   └── types/
│       ├── document.ts           # Document IR types
│       ├── annotation.ts         # Annotation types
│       ├── review.ts             # Review types
│       └── ai.ts                 # AI types
│
├── docs/                         # Documentation
├── tests/                        # Test cases
├── outputs/                      # Debug outputs
│   └── run_xxx/                  # Per-run artifacts
├── public/                       # Static files
│
├── package.json
├── tsconfig.json
├── next.config.js
└── tailwind.config.js
```

---

## 5. Component Architecture

### 5.1 PDFViewer

```typescript
interface PDFViewerProps {
  document: DocumentIR;
  reviews: Review[];
  onReviewClick: (review: Review) => void;
  onAnnotationClick: (annotation: Annotation) => void;
}
```

**Responsibilities:**
- Render PDF pages using react-pdf
- Overlay text layer for search/selection
- Overlay annotation layer for highlights
- Handle zoom, pan, page navigation
- Emit events for user interactions

### 5.2 AnnotationLayer

```typescript
interface AnnotationLayerProps {
  annotations: Annotation[];
  pageNumber: number;
  scale: number;
  onAnnotationClick: (annotation: Annotation) => void;
}
```

**Responsibilities:**
- Position highlights based on bbox
- Render comment markers
- Handle click events
- Sync scroll position

### 5.3 ReviewPanel

```typescript
interface ReviewPanelProps {
  reviews: Review[];
  document: DocumentIR;
  selectedReview: Review | null;
  onReviewSelect: (review: Review) => void;
}
```

**Responsibilities:**
- Display reviews grouped by severity
- Show review details on selection
- Navigate to target on click

---

## 6. Data Flow

### Upload Flow

```
1. User drops PDF
       │
       ▼
2. Frontend sends to /api/upload
       │
       ▼
3. Backend parses PDF with pdf.js
       │
       ▼
4. Extract layout: paragraphs, tables, sections
       │
       ▼
5. Assign stable IDs to each element
       │
       ▼
6. Return DocumentIR to frontend
       │
       ▼
7. Store in state, render PDF viewer
```

### Analysis Flow

```
1. Frontend calls /api/analyze with documentId
       │
       ▼
2. Backend fetches DocumentIR
       │
       ▼
3. Send paragraphs to AI for semantic classification
       │
       ▼
4. AI returns labels for each paragraph
       │
       ▼
5. Apply rule engine to evaluate each rule
       │
       ▼
6. Send context to AI for detailed review
       │
       ▼
7. Return reviews with targetIds
```

### Annotation Flow

```
1. User clicks review in panel
       │
       ▼
2. Frontend gets targetId
       │
       ▼
3. Lookup element in DocumentIR
       │
       ▼
4. Get page + bbox
       │
       ▼
5. Scroll to page
       │
       ▼
6. Calculate screen position from bbox
       │
       ▼
7. Highlight element, show detail popup
```

---

## 7. Module Responsibilities

### PDF Parser (pdf-parser/)

| Module | Responsibility |
|--------|----------------|
| `parser.ts` | Orchestrate parsing, coordinate handling |
| `layout.ts` | Detect paragraphs, headings, blocks |
| `table.ts` | Extract tables with cell boundaries |
| `section.ts` | Identify section headers and boundaries |

### AI Client (ai/)

| Module | Responsibility |
|--------|----------------|
| `client.ts` | HTTP client for BeekOne API |
| `classifier.ts` | Semantic classification prompts & parsing |
| `reviewer.ts` | Review generation prompts & parsing |

### Rule Engine (rules/)

| Module | Responsibility |
|--------|----------------|
| `registry.ts` | Load and manage rules |
| `evaluator.ts` | Evaluate rules against document |

### Coordinate Mapper (coordinate/)

| Module | Responsibility |
|--------|----------------|
| `mapper.ts` | Resolve targetId → page + bbox |

---

## 8. State Management

### Frontend State (React Context)

```typescript
interface AppState {
  document: DocumentIR | null;
  reviews: Review[];
  annotations: Annotation[];
  selectedReview: Review | null;
  selectedAnnotation: Annotation | null;
  currentPage: number;
  scale: number;
  isLoading: boolean;
  error: string | null;
}
```

### API State (In-Memory for Lab)

For this lab project, document state is stored in memory.
For production, consider:
- Redis for session management
- Database for persistence

---

## 9. Error Handling

### Error Categories

| Category | Handling |
|----------|----------|
| PDF Parse Error | Return error with details, log to outputs/ |
| AI API Error | Retry with exponential backoff, fallback to cached |
| Invalid Target | Mark review as unresolvable, show warning |
| AI JSON Parse Error | Log raw response, request retry |
| Network Error | Show user-friendly message, offer retry |

### Validation Rules

1. Every paragraph must have a unique ID
2. Every review must have a valid targetId
3. Every targetId must resolve to an existing element
4. Annotations must have page + bbox

---

## 10. Performance Considerations

### PDF Rendering
- Lazy load pages (render visible + 1 page ahead/behind)
- Cache rendered pages as images
- Use Web Workers for parsing

### AI Calls
- Batch paragraphs for classification (max 50 per request)
- Use streaming for long reviews
- Cache classification results

### UI Updates
- Debounce search
- Virtualize long review lists
- Use React.memo for static components

---

## Metadata

- **Created:** 2026-08-23
- **Status:** Initial Draft

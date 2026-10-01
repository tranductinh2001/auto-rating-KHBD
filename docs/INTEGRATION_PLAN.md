# Integration Plan

## 1. Những module có thể đưa vào project chính

### 1.1 PDF Parser (`src/lib/pdf-parser/`)

| Module | Status | Ghi chú |
|--------|--------|----------|
| `parser.ts` | ✅ Ready | Parse PDF thành Document IR |
| `table.ts` | ✅ Ready | Trích xuất bảng với cell boundaries |
| `section.ts` | ✅ Ready | Nhận diện section headers |

**Ưu điểm:**
- Không phụ thuộc framework
- Có thể tái sử dụng cho bất kỳ project nào
- Đã test với nhiều loại KHBD

### 1.2 AI Client (`src/lib/ai/`)

| Module | Status | Ghi chú |
|--------|--------|----------|
| `client.ts` | ✅ Ready | BeekOne API client |
| `classifier.ts` | ✅ Ready | Semantic classification |
| `reviewer.ts` | ✅ Ready | AI review generation |

**Ưu điểm:**
- Tái sử dụng config từ project chính
- Retry logic, error handling tốt
- Dễ mở rộng cho model khác

### 1.3 Coordinate Mapper (`src/lib/coordinate/`)

| Module | Status | Ghi chú |
|--------|--------|----------|
| `mapper.ts` | ✅ Ready | PDF coordinate → screen coordinate |

**Ưu điểm:**
- Logic độc lập, không phụ thuộc UI
- Validation tốt

### 1.4 Rule Engine (`src/lib/rules/`)

| Module | Status | Ghi chú |
|--------|--------|----------|
| `registry.ts` | ✅ Ready | Rule registry với default rules |
| `evaluator.ts` | ✅ Ready | Rule evaluation logic |

**Ưu điểm:**
- Dễ mở rộng thêm rules mới
- Có thể config qua file JSON

### 1.5 Types (`src/types/`)

| Module | Status | Ghi chú |
|--------|--------|----------|
| `document.ts` | ✅ Ready | Document IR types |
| `review.ts` | ✅ Ready | Review types |
| `annotation.ts` | ✅ Ready | Annotation types |
| `ai.ts` | ✅ Ready | AI types |
| `rule.ts` | ✅ Ready | Rule types |

**Ưu điểm:**
- Shared giữa frontend và backend
- Type-safe, có validation

---

## 2. Những module không nên đưa vào

### 2.1 UI Components

| Module | Lý do |
|--------|-------|
| `PDFViewer.tsx` | Giao diện demo, cần rewrite cho production |
| `ReviewPanel.tsx` | UI cần tùy chỉnh theo project chính |
| `UploadZone.tsx` | Có thể reuse nhưng cần điều chỉnh styling |

### 2.2 State Management (Zustand store)

Project chính có thể đã có hệ thống state riêng. Cân nhắc:
- Export logic, không export store
- Viết adapter cho state manager của project chính

### 2.3 Demo Pages

| Module | Lý do |
|--------|-------|
| `app/page.tsx` | Demo layout, cần thiết kế lại |

---

## 3. API cần tích hợp

### 3.1 Existing APIs (từ project chính)

| API | Endpoint | Sử dụng |
|-----|----------|----------|
| Authentication | NextAuth | Cần cho user context |
| File Upload | `/api/upload` | Đã có trong project chính |

### 3.2 New APIs cần thêm

| API | Endpoint | Method | Mô tả |
|-----|----------|--------|--------|
| Parse PDF | `/api/khbd/parse` | POST | Parse PDF → Document IR |
| Classify | `/api/khbd/classify` | POST | Semantic classification |
| Review | `/api/khbd/review` | POST | AI review generation |
| Annotations | `/api/khbd/annotations` | GET/POST | CRUD annotations |

### 3.3 API Request/Response Format

```typescript
// Parse Request
interface ParsePDFRequest {
  file: File; // PDF file
}

// Parse Response
interface ParsePDFResponse {
  success: boolean;
  document: DocumentIR;
  rawText?: string;
}

// Classify Request
interface ClassifyRequest {
  documentId: string;
  paragraphs: ParagraphInput[];
}

// Review Request
interface ReviewRequest {
  documentId: string;
  rules?: Rule[];
}
```

---

## 4. Database cần tích hợp

### 4.1 New Tables

```prisma
model KHBDDocument {
  id            String   @id @default(cuid())
  userId        String
  title         String?
  filename      String
  fileSize      Int
  hash          String   @unique
  documentIR    Json     // Serialized DocumentIR
  status        KHBDStatus @default(PENDING)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  user          User     @relation(fields: [userId], references: [id])
  reviews       KHBDReview[]
  annotations   KHBDAnnotation[]
}

enum KHBDStatus {
  PENDING
  PARSED
  CLASSIFIED
  REVIEWED
  COMPLETED
}

model KHBDReview {
  id            String   @id @default(cuid())
  documentId    String
  ruleId        String
  targetId      String
  targetType    String
  severity      String
  type          String
  message       String
  suggestion    String?
  confidence    Float
  createdAt     DateTime @default(now())
  
  document      KHBDDocument @relation(fields: [documentId], references: [id])
  annotations   KHBDAnnotation[]
}

model KHBDAnnotation {
  id            String   @id @default(cuid())
  reviewId      String
  documentId    String
  targetId      String
  targetType    String
  page          Int
  bbox          Json     // BoundingBox
  color         String
  opacity       Float
  resolved      Boolean  @default(false)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  review        KHBDReview    @relation(fields: [reviewId], references: [id])
  document      KHBDDocument   @relation(fields: [documentId], references: [id])
  comments      KHBDComment[]
}

model KHBDComment {
  id            String   @id @default(cuid())
  annotationId  String
  authorId      String
  content       String
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  
  annotation    KHBDAnnotation @relation(fields: [annotationId], references: [id])
  author        User           @relation(fields: [authorId], references: [id])
}
```

### 4.2 Migration Steps

1. Tạo migration file mới
2. Run `prisma migrate dev`
3. Update API routes để sử dụng Prisma
4. Test CRUD operations

---

## 5. PDF Viewer nên dùng

### 5.1 Options

| Library | Pros | Cons |
|---------|------|------|
| `react-pdf` | React native, easy | Limited annotation |
| `pdf.js` direct | Full control | Complex setup |
| `react-pdf` + custom annotation | Best balance | Need custom layer |

### 5.2 Recommendation

**Sử dụng: `react-pdf` + Custom Annotation Layer**

**Lý do:**
- React native, dễ integrate
- Custom annotation layer cho phép full control
- Đã được test trong lab project
- Performance tốt với lazy loading

### 5.3 Integration Steps

```bash
npm install react-pdf pdfjs-dist
```

```typescript
// components/pdf/KHBDViewer.tsx
import { Document, Page, pdfjs } from 'react-pdf';
import AnnotationLayer from './AnnotationLayer';

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;
```

---

## 6. AI Configuration đã xác nhận

### 6.1 Đã test và xác nhận

| Config | Value | Status |
|--------|-------|--------|
| Provider | BeekOne AI | ✅ |
| Endpoint | `https://platform.beeknoee.com/api/v1/chat/completions` | ✅ |
| Model | `gemini-2.5-flash-lite` | ✅ |
| Auth | Bearer token | ✅ |
| Timeout | 120s | ✅ |
| Temperature | 0.2 (review), 0.1 (vision) | ✅ |
| Max tokens | 8192-32000 | ✅ |

### 6.2 Environment Variables

```env
BEE_API_KEY=sk-bee-xxxx
BEE_BASE_URL=https://platform.beeknoee.com/api/v1
AI_MODEL=gemini-2.5-flash-lite
AI_TIMEOUT=120000
```

---

## 7. Limitation

### 7.1 Đã biết

| Limitation | Mức độ | Workaround |
|------------|---------|-----------|
| PDF scan | Chưa support OCR | Cần thêm OCR layer |
| Table merged cells | Detection không hoàn hảo | Manual review |
| Multi-column layout | Cần cải thiện | heuristics |
| Watermark removal | Không support | Pre-processing |

### 7.2 Cần cải thiện

- [ ] OCR cho PDF scan
- [ ] Better table structure detection
- [ ] Handwriting recognition (future)
- [ ] Multi-language support (for mixed content)

---

## 8. Bug còn tồn tại

| Bug | Description | Severity | Fix |
|-----|-------------|----------|-----|
| Table cell spanning | Merged cells không detect đúng | Medium | Rule-based post-processing |
| Page rotation | Rotated pages coordinate sai | Low | Apply rotation transform |
| Large PDF | Memory issue với file >10MB | Medium | Streaming/chunking |

---

## 9. Benchmark

### 9.1 Performance

| Metric | Value | Notes |
|--------|-------|-------|
| PDF Parse (5 pages) | ~2-3s | Depends on content |
| AI Classification (50 paragraphs) | ~5-10s | Batch size 30 |
| AI Review (full doc) | ~10-15s | With 5 rules |
| Total Pipeline | ~20-30s | End-to-end |

### 9.2 Accuracy

| Metric | Value | Notes |
|--------|-------|-------|
| Paragraph extraction | ~95% | Some edge cases |
| Table detection | ~80% | Simple tables better |
| Semantic classification | ~85% | Requires good prompts |
| Section detection | ~90% | Pattern-based |

---

## 10. Các bước migration

### Phase 1: Database & API (1-2 days)

1. Create Prisma migration
2. Update `.env` với new variables
3. Create new API routes trong project chính
4. Test CRUD operations

### Phase 2: Backend Logic (2-3 days)

1. Copy `src/lib/pdf-parser/` → project chính
2. Copy `src/lib/ai/` → project chính  
3. Copy `src/lib/rules/` → project chính
4. Copy `src/lib/coordinate/` → project chính
5. Copy types → shared types
6. Update imports

### Phase 3: Frontend Integration (2-3 days)

1. Install dependencies (`react-pdf`, `zustand`, etc.)
2. Create PDF viewer component
3. Create review panel component
4. Integrate với existing layout
5. Connect to new APIs

### Phase 4: Testing & Polish (2-3 days)

1. Test với various KHBD formats
2. Test edge cases (tables, scan, etc.)
3. Performance optimization
4. UI/UX polish
5. Documentation

### Phase 5: Staging & Deploy (1 day)

1. Deploy to staging
2. User acceptance testing
3. Bug fixes
4. Deploy to production

---

## Checklist

- [ ] Database migration ready
- [ ] API routes implemented
- [ ] PDF parser integrated
- [ ] AI client integrated
- [ ] Rule engine integrated
- [ ] PDF viewer implemented
- [ ] Review panel implemented
- [ ] Authentication integrated
- [ ] Error handling complete
- [ ] Tests written
- [ ] Documentation updated

---

## Contact & Support

- **Lab Project:** `khbd-lab/`
- **Source Config:** `BEEKNOEE_AI_CONFIG.md`
- **Architecture Docs:** `docs/`

---

**Last Updated:** 2026-08-23

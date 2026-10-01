# KHBD Lab - AI Lesson Plan Review

Project Lab để đánh giá giáo án PDF với AI BeekOne.

## Mục tiêu

- Kiểm chứng kiến trúc
- Kiểm chứng khả năng parse PDF
- Kiểm chứng AI BeekOne
- Kiểm chứng mapping comment vào PDF
- Kiểm chứng UX
- Lưu toàn bộ artifact để sau này đưa kiến trúc tốt nhất vào project chính

## Cài đặt

```bash
# Clone hoặc copy project
cd khbd-lab

# Install dependencies
npm install

# Copy và cấu hình environment
cp .env.example .env.local
# Edit .env.local với API key của bạn

# Chạy development server
npm run dev
```

## Cấu hình

Tạo file `.env.local`:

```env
BEE_API_KEY=sk-bee-your-api-key
BEE_BASE_URL=https://platform.beeknoee.com/api/v1
AI_MODEL=gemini-2.5-flash-lite
AI_TIMEOUT=120000
```

## Pipeline

```
PDF
 ↓
PDF Parser
 ↓
Document Structure
 ↓
Canonical Paragraphs
 ↓
Section Detection
 ↓
Activity Detection
 ↓
Semantic Classification (AI)
 ↓
Rule Evaluation
 ↓
AI Review
 ↓
Review Annotation
 ↓
PDF Coordinate Mapping
 ↓
PDF Viewer
```

## Cấu trúc project

```
khbd-lab/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload/route.ts    # Upload & parse PDF
│   │   │   └── analyze/route.ts  # Semantic & review
│   │   ├── page.tsx              # Main page
│   │   └── layout.tsx            # Root layout
│   ├── components/
│   │   ├── pdf-viewer/           # PDF viewer components
│   │   ├── review-panel/         # Review panel
│   │   ├── sidebar/              # Page list, search
│   │   └── upload/               # Upload zone
│   ├── lib/
│   │   ├── ai/                   # AI client, classifier, reviewer
│   │   ├── coordinate/           # Coordinate mapper
│   │   ├── pdf-parser/          # PDF parsing
│   │   ├── rules/               # Rule engine
│   │   └── utils/               # Utilities
│   └── types/                    # TypeScript types
├── docs/                          # Documentation
│   ├── AI_CONFIG.md              # AI configuration
│   ├── ARCHITECTURE.md           # System architecture
│   ├── PDF_COORDINATE_MAPPING.md # Coordinate docs
│   ├── AI_REVIEW_SCHEMA.md       # Review schemas
│   ├── DOCUMENT_IR.md            # Document IR spec
│   └── INTEGRATION_PLAN.md       # Integration guide
├── tests/                         # Test files
└── outputs/                       # Debug outputs
```

## Document IR

Xem `docs/DOCUMENT_IR.md` để biết chi tiết.

## AI Configuration

Xem `docs/AI_CONFIG.md` để biết chi tiết về BeekOne AI.

## Testing

```bash
# Chạy tests
npm test

# Chạy tests với coverage
npm run test:coverage
```

## Development

```bash
# Development server
npm run dev

# Build cho production
npm run build

# Start production server
npm start
```

## Limitations

- PDF scan (OCR) chưa được hỗ trợ
- Table detection với merged cells còn hạn chế
- Large PDFs (>10MB) có thể gây memory issue

Xem `AUDIT_REPORT.md` để biết chi tiết.

## License

Lab Project - Không sử dụng trong production.

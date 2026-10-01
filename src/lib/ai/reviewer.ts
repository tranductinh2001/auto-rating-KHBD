// AI Reviewer

import { BeekOneClient } from './client';
import { Review, ReviewSeverity, ReviewType } from '@/types';
import { Rule, GradingRubric } from '@/types/rule';
import { DocumentIR, Paragraph, Table, Activity, SemanticLabel } from '@/types/document';
import { v4 as uuidv4 } from 'uuid';

const SYSTEM_PROMPT = `Bạn là chuyên gia đánh giá giáo án theo chuẩn Bộ Giáo dục Việt Nam.
Nhiệm vụ của bạn là phân tích chi tiết nội dung giáo án và đưa ra nhận xét, góp ý cụ thể dưới dạng JSON.

Nguyên tắc:
1. Trả về JSON hợp lệ, không có markdown code block
2. Không tự đoán tọa độ - chỉ trả về targetId đã được cung cấp
3. Đánh giá khách quan dựa trên tiêu chuẩn giáo dục Việt Nam
4. Đề xuất cải thiện cụ thể và thực tế
5. Chỉ đưa ra các nhận xét khi thực sự phát hiện vấn đề`;

export interface ReviewContext {
  document: DocumentIR;
  paragraphs: Paragraph[];
  tables: Table[];
  activities: Activity[];
  semanticLabels: SemanticLabel[];
}

export interface ReviewResponse {
  reviews: Review[];
  totalScore: number;
  categoryScores: Record<string, { score: number; maxScore: number; detail: string }>;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
}

function buildDocumentContext(context: ReviewContext): string {
  const { document, paragraphs, tables, activities, semanticLabels } = context;

  let contextText = `## CẤU TRÚC GIÁO ÁN\n`;
  contextText += `Tài liệu: ${document.metadata.filename}\n`;
  contextText += `Số trang: ${document.metadata.pageCount}\n\n`;

  // Sections
  if (document.sections.length > 0) {
    contextText += `### Các phần:\n`;
    for (const section of document.sections) {
      contextText += `- ${section.title} (trang ${section.startPage}-${section.endPage})\n`;
    }
    contextText += `\n`;
  }

  // Paragraphs with labels
  contextText += `### Nội dung các đoạn:\n`;
  for (const p of paragraphs) {
    const label = semanticLabels.find(
      (l) => l.targetId === p.id && l.targetType === 'paragraph'
    );
    const labelStr = label ? `[${label.label}]` : '[UNKNOWN]';
    const truncatedText = p.text.length > 200 ? p.text.substring(0, 200) + '...' : p.text;
    contextText += `${p.id} (trang ${p.page}) ${labelStr}: ${truncatedText}\n`;
  }
  contextText += `\n`;

  // Activities
  if (activities.length > 0) {
    contextText += `### Hoạt động dạy học:\n`;
    for (const activity of activities) {
      contextText += `- ${activity.title}`;
      if (activity.duration) {
        contextText += ` (${activity.duration})`;
      }
      contextText += `\n`;
    }
    contextText += `\n`;
  }

  // Tables summary
  if (tables.length > 0) {
    contextText += `### Bảng biểu: ${tables.length} bảng\n`;
    for (const table of tables) {
      contextText += `- Bảng ${table.tableId} (trang ${table.page}): ${table.headers.join(', ')}\n`;
    }
    contextText += `\n`;
  }

  return contextText;
}

function buildReviewPrompt(context: ReviewContext, rubric?: GradingRubric): string {
  const contextText = buildDocumentContext(context);

  let prompt = `Phân tích và đánh giá giáo án sau:\n\n${contextText}`;

  if (rubric) {
    prompt += `\n## RUBRIC CHẤM ĐIỂM (${rubric.totalPoints} điểm):\n`;
    for (const category of rubric.categories) {
      prompt += `\n### ${category.name} (${category.points} điểm):\n`;
      for (const criterion of category.criteria) {
        prompt += `- ${criterion}\n`;
      }
    }
  } else {
    // Default rubric from source
    prompt += `
## RUBRIC CHẤM ĐIỂM (100 điểm):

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
`;
  }

  prompt += `
## YÊU CẦU:
1. Đánh giá từng phần theo rubric
2. Đưa ra các nhận xét cụ thể với targetId
3. Chỉ đưa ra issue khi thực sự phát hiện vấn đề
4. Đề xuất cải thiện cụ thể

## OUTPUT FORMAT:
{
  "totalScore": 0-100,
  "categoryScores": {
    "muc_tieu": {"score": 0-15, "maxScore": 15, "detail": "..."},
    "hoat_dong": {"score": 0-35, "maxScore": 35, "detail": "..."},
    "gv_action": {"score": 0-15, "maxScore": 15, "detail": "..."},
    "hs_action": {"score": 0-15, "maxScore": 15, "detail": "..."},
    "phuong_tien": {"score": 0-10, "maxScore": 10, "detail": "..."},
    "danh_gia": {"score": 0-10, "maxScore": 10, "detail": "..."}
  },
  "reviews": [
    {
      "reviewId": "review_001",
      "ruleId": "rule_001",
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
}`;

  return prompt;
}

interface ParsedReviewResponse {
  totalScore: number;
  categoryScores: Record<string, { score: number; maxScore: number; detail: string }>;
  reviews: Array<{
    reviewId?: string;
    ruleId?: string;
    targetId: string;
    targetType?: string;
    severity?: string;
    type?: string;
    message: string;
    suggestion?: string;
    confidence?: number;
  }>;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  grade: string;
}

function parseResponse(response: string): { data: ParsedReviewResponse; errors: string[] } {
  const errors: string[] = [];
  let jsonStr = response.trim();

  // Remove markdown code block if present
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1];
  }

  // Try to extract JSON object
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (!objMatch) {
    errors.push('No JSON object found in response');
    return { data: null as any, errors };
  }

  try {
    const parsed = JSON.parse(objMatch[0]);
    return { data: parsed, errors };
  } catch (e) {
    errors.push(`JSON parse error: ${(e as Error).message}`);
    return { data: null as any, errors };
  }
}

function normalizeReviewSeverity(severity?: string): ReviewSeverity {
  const upper = severity?.toUpperCase();
  if (upper === 'INFO') return 'INFO';
  if (upper === 'ERROR' || upper === 'CRITICAL') return 'ERROR';
  if (upper === 'WARNING') return 'WARNING';
  return 'WARNING';
}

function normalizeReviewType(type?: string): ReviewType {
  const upper = type?.toUpperCase();
  if (upper === 'MISSING_REQUIREMENT') return 'MISSING_REQUIREMENT';
  if (upper === 'UNCLEAR_INSTRUCTION') return 'UNCLEAR_INSTRUCTION';
  if (upper === 'INCONSISTENT') return 'INCONSISTENT';
  if (upper === 'INCOMPLETE') return 'INCOMPLETE';
  if (upper === 'INCORRECT') return 'INCORRECT';
  if (upper === 'SUGGESTION') return 'SUGGESTION';
  if (upper === 'BEST_PRACTICE') return 'BEST_PRACTICE';
  if (upper === 'COMPLIANCE') return 'COMPLIANCE';
  if (upper === 'FORMAT') return 'FORMAT';
  if (upper === 'STYLE') return 'STYLE';
  return 'SUGGESTION';
}

export async function generateReview(
  client: BeekOneClient,
  context: ReviewContext,
  rules?: Rule[],
  rubric?: GradingRubric
): Promise<ReviewResponse> {
  const prompt = buildReviewPrompt(context, rubric);

  const result = await client.chat(prompt, SYSTEM_PROMPT, {
    temperature: 0.2,
    maxTokens: 8192,
  });

  if (!result.success || !result.data) {
    throw new Error(`AI review failed: ${result.error?.message || 'Unknown error'}`);
  }

  const { data, errors } = parseResponse(result.data);

  if (errors.length > 0) {
    console.warn('[Reviewer] Parse warnings:', errors);
  }

  if (!data) {
    throw new Error('Failed to parse AI response');
  }

  // Convert reviews
  const reviews: Review[] = (data.reviews || []).map((r, index) => ({
    reviewId: r.reviewId || `review_${String(index + 1).padStart(3, '0')}`,
    ruleId: r.ruleId || 'rule_default',
    targetId: r.targetId,
    targetType: (r.targetType as any) || 'paragraph',
    severity: normalizeReviewSeverity(r.severity),
    type: normalizeReviewType(r.type),
    message: r.message || 'No message provided',
    suggestion: r.suggestion,
    confidence: r.confidence ?? 0.5,
    createdAt: new Date().toISOString(),
  }));

  return {
    reviews,
    totalScore: data.totalScore ?? 0,
    categoryScores: data.categoryScores || {},
    grade: (data.grade as any) || 'C',
    strengths: data.strengths || [],
    weaknesses: data.weaknesses || [],
    suggestions: data.suggestions || [],
  };
}

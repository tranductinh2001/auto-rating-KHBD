# AI Configuration

> Document này chứa thông tin cấu hình AI được trích xuất từ `BEEKNOEE_AI_CONFIG.md` và các source files liên quan.

---

## Provider

**Provider:** BeekOne AI (Beeknoee)

---

## Endpoint

```
POST https://platform.beeknoee.com/api/v1/chat/completions
```

---

## Authentication

```env
BEE_API_KEY=sk-bee-xxxx
BEE_BASE_URL=https://platform.beeknoee.com/api/v1

# Alternative env names
GEMINI_API_KEY=sk-bee-xxxx
BEEKNOEE_API_KEY=sk-bee-xxxx
BEEKNOEE_BASE_URL=https://platform.beeknoee.com/api/v1
```

**Header:**
```
Authorization: Bearer <BEE_API_KEY>
Content-Type: application/json
```

---

## Model

**Default Model:** `gemini-2.5-flash-lite`

**Available Models:**

| Model ID | Display Name | Provider | Input Price | Output Price | Unit |
|----------|--------------|----------|------------|--------------|------|
| gemini-2.5-flash-lite | Gemini 2.5 Flash Lite | Gemini | 0.10 | 0.40 | USD / 1M Tokens |
| google/gemini-2.5-flash-lite | Google Gemini 2.5 Flash Lite | Google | 0.10 | 0.40 | USD / 1M Tokens |
| gemini-3.1-flash-lite | Gemini 3.1 Flash Lite | Gemini | 0.25 | 1.50 | USD / 1M Tokens |

**Vision Model:** `google/gemini-2.5-flash-lite`

---

## Request Format

```typescript
interface ChatRequest {
  model: string;
  messages: Message[];
  temperature: number;
  max_tokens: number;
}

interface Message {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

interface ContentPart {
  type: "text" | "image_url";
  text?: string;
  image_url?: { url: string };
}
```

**Standard Chat Request:**
```json
{
  "model": "gemini-2.5-flash-lite",
  "messages": [
    {"role": "system", "content": "System prompt..."},
    {"role": "user", "content": "User prompt..."}
  ],
  "temperature": 0.2,
  "max_tokens": 8192
}
```

**Vision Request (with image):**
```json
{
  "model": "gemini-2.5-flash-lite",
  "messages": [{
    "role": "user",
    "content": [
      {"type": "text", "text": "Prompt text"},
      {"type": "image_url", "image_url": {"url": "data:image/png;base64,..."}}
    ]
  }],
  "temperature": 0.1,
  "max_tokens": 32000
}
```

---

## Response Format

```typescript
interface ChatResponse {
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  choices: Choice[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface Choice {
  index: number;
  message: {
    role: "assistant";
    content: string;
  };
  finish_reason: "stop" | "length";
}
```

**Accessing response:**
```typescript
const data = response.json();
const content = data["choices"][0]["message"]["content"];
```

---

## Timeout

**Default:** 120000ms (120 seconds)

**Config:** `timeout: z.coerce.number().default(120000)`

---

## Retry

**TODO_FROM_SOURCE** - Retry configuration not specified in source.

---

## Token Configuration

**Max tokens:**
- Standard chat: 8192
- Vision/OCR: 32000

---

## Existing System Prompt

```typescript
const SYSTEM_PROMPT = `Bạn là chuyên gia đánh giá giáo án theo chuẩn Bộ Giáo dục Việt Nam. 
Nhiệm vụ của bạn là phân tích chi tiết nội dung giáo án và đưa ra nhận xét, góp ý cụ thể dưới dạng JSON.`;
```

---

## Review Prompt

### Grading Prompt Template

```python
GRADING_PROMPT = """Bạn là giáo viên có kinh nghiệm 20 năm. Chấm giáo án theo rubric.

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

## OUTPUT FORMAT:
{
  "total_score": 0-100,
  "scores": {
    "muc_tieu": {"score": 0-15, "detail": "..."},
    "hoat_dong": {"score": 0-35, "detail": "..."},
    "gv_action": {"score": 0-15, "detail": "..."},
    "hs_action": {"score": 0-15, "detail": "..."},
    "phuong_tien": {"score": 0-10, "detail": "..."},
    "danh_gia": {"score": 0-10, "detail": "..."}
  },
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "suggestions": ["...", "..."],
  "grade": "A/B/C/D/F"
}
"""
```

### Semantic Classification Prompt

```python
CLASSIFY_PROMPT = """Phan loai {n} doan trong giao an.

Labels BAT BUOC:
- SECTION_HEADER (tieu de)
- TEACHER_ACTION (GV lam gi)
- STUDENT_ACTION (HS lam gi)
- TEACHING_MATERIAL (hoc lieu)
- LEARNING_OUTCOME (ket qua)
- QUESTION (cau hoi)
- ASSESSMENT (danh gia)
- PRODUCT (san pham)
- OBJECTIVE (muc tieu)
- INSTRUCTION (huong dan)
- UNKNOWN

Tra ve JSON:
{{"labels": [{{"index": 0, "label": "TYPE"}}, ...]}}

Day la cac doan:
{paragraphs}
"""
```

---

## Rule Configuration

**TODO_FROM_SOURCE** - Detailed rule configuration not provided in source MD.

---

## JSON Schema

### Grading Response Schema

```json
{
  "total_score": "number (0-100)",
  "scores": {
    "muc_tieu": { "score": "number (0-15)", "detail": "string" },
    "hoat_dong": { "score": "number (0-35)", "detail": "string" },
    "gv_action": { "score": "number (0-15)", "detail": "string" },
    "hs_action": { "score": "number (0-15)", "detail": "string" },
    "phuong_tien": { "score": "number (0-10)", "detail": "string" },
    "danh_gia": { "score": "number (0-10)", "detail": "string" }
  },
  "strengths": "string[]",
  "weaknesses": "string[]",
  "suggestions": "string[]",
  "grade": "string (A|B|C|D|F)"
}
```

### Semantic Classification Response Schema

```json
{
  "labels": [
    {
      "index": "number",
      "label": "string (SECTION_HEADER|TEACHER_ACTION|...)"
    }
  ]
}
```

---

## Known Limitations

1. **TODO_FROM_SOURCE** - Rate limiting information not specified
2. **TODO_FROM_SOURCE** - Concurrent request limits not specified
3. **TODO_FROM_SOURCE** - Token quota tracking not specified

---

## Python Client Pattern (Reference)

```python
import requests
import base64

class BeeknoeeClient:
    def __init__(self, api_key: str, base_url: str = "https://platform.beeknoee.com/api/v1"):
        self.api_key = api_key
        self.base_url = base_url
        self.model = "gemini-2.5-flash-lite"

    def chat(self, prompt: str, system_prompt: str = None, temperature: float = 0.2, max_tokens: int = 8192) -> str:
        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens,
        }

        resp = requests.post(
            f"{self.base_url}/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
            json=payload,
            timeout=120
        )

        if resp.status_code == 200:
            data = resp.json()
            return data["choices"][0]["message"]["content"]
        else:
            raise Exception(f"API Error: {resp.status_code} - {resp.text}")

    def chat_with_image(self, image_base64: str, prompt: str, mime_type: str = "image/png") -> str:
        payload = {
            "model": self.model,
            "messages": [{
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{image_base64}"}}
                ]
            }],
            "temperature": 0.1,
            "max_tokens": 32000
        }

        resp = requests.post(
            f"{self.base_url}/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
            json=payload,
            timeout=180
        )

        if resp.status_code == 200:
            data = resp.json()
            return data["choices"][0]["message"]["content"]
        else:
            raise Exception(f"API Error: {resp.status_code}")
```

---

## Environment Variables Example

```env
# AI Provider
BEE_API_KEY=sk-bee-598e4c3d2043871a93574e80cb79833aab78cd2915e6b05caedd7c1ff5eea3f5
BEE_BASE_URL=https://platform.beeknoee.com/api/v1

# Optional: Override model
AI_MODEL=gemini-2.5-flash-lite
VISION_MODEL=gemini-2.5-flash-lite

# Optional: Timeout (ms)
AI_TIMEOUT=120000
```

---

## Metadata

- **Source:** `BEEKNOEE_AI_CONFIG.md` (from project `aoto_danh_gia_KHBD`)
- **Source Files:** `src/lib/config.ts`, `src/lib/beeknoee.ts`, `src/lib/beekone-ai-client.ts`
- **Created:** 2026-08-23

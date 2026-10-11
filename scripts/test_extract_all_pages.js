const fs = require('fs');
const path = require('path');

const envStr = fs.readFileSync(path.join(__dirname, '..', '.env.local'), 'utf-8');
const envVars = Object.fromEntries(
  envStr.split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split('='))
    .filter(parts => parts.length >= 2)
    .map(([k, ...v]) => [k.trim(), v.join('=').trim()])
);
const apiKey = envVars.BEE_API_KEY;
const baseUrl = envVars.BEE_BASE_URL || 'https://platform.beeknoee.com/api/v1';
const model = envVars.VISION_MODEL || envVars.AI_MODEL || 'gemini-2.5-flash-lite';

async function extractAll() {
  const pdfPath = path.join(__dirname, '..', 'giáo án demo.pdf');
  const pdfBuffer = fs.readFileSync(pdfPath);
  const b64 = pdfBuffer.toString('base64');

  console.log(`Sending giáo án demo.pdf (${(pdfBuffer.length / (1024 * 1024)).toFixed(2)} MB) to BeekOne Vision...`);

  const prompt = `Bạn là chuyên gia thẩm định giáo án theo chuẩn Công văn 5512/BGDĐT.
Hãy phân tích tài liệu PDF giáo án này và trích xuất cấu trúc văn bản thực tế của các trang, kèm theo tọa độ phần trăm vị trí (yTopPercent, yBottomPercent, xLeftPercent, xRightPercent) để hệ thống đánh dấu chính xác vị trí trên giao diện người dùng.

Trả về JSON thuần túy (không markdown):
{
  "pages": [
    {
      "pageNumber": 1,
      "blocks": [
        {
          "text": "Nội dung thực tế...",
          "yTopPercent": 16,
          "yBottomPercent": 30,
          "xLeftPercent": 10,
          "xRightPercent": 90,
          "type": "heading_1",
          "category": "OBJECTIVE"
        }
      ]
    }
  ],
  "sections": [
    {"title": "I. MỤC TIÊU", "startPage": 1, "endPage": 1}
  ],
  "activities": [
    {"title": "Hoạt động 1...", "type": "khoi_dong", "page": 2, "duration": "5 phút"}
  ]
}`;

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:application/pdf;base64,${b64}` } }
        ]
      }],
      temperature: 0.1,
      max_tokens: 8192,
    }),
  });

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '';
  let jsonStr = content.trim();
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) jsonStr = jsonMatch[1];
  const objMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objMatch) {
    const parsed = JSON.parse(objMatch[0]);
    console.log('Pages extracted:', parsed.pages?.length);
    console.log('Sections:', parsed.sections);
    console.log('Activities:', parsed.activities);
    parsed.pages?.forEach(p => {
      console.log(`Page ${p.pageNumber}: ${p.blocks?.length} blocks`);
      p.blocks?.slice(0, 2).forEach(b => {
        console.log(`   [${b.yTopPercent}% - ${b.yBottomPercent}%] (${b.type}): "${b.text.substring(0, 50)}..."`);
      });
    });
    fs.writeFileSync(path.join(__dirname, 'demo_extracted_structure.json'), JSON.stringify(parsed, null, 2));
    console.log('Saved demo_extracted_structure.json');
  } else {
    console.log('No JSON found:', content.substring(0, 500));
  }
}

extractAll().catch(console.error);

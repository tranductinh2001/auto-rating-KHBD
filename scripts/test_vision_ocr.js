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

async function main() {
  const pdfPath = path.join(__dirname, '..', 'giáo án demo.pdf');
  const pdfBuffer = fs.readFileSync(pdfPath);
  const b64 = pdfBuffer.toString('base64');

  console.log(`Sending giáo án demo.pdf (${(pdfBuffer.length / (1024 * 1024)).toFixed(2)} MB) to BeekOne Vision (${model})...`);

  const prompt = `Phân tích trang 1 và trang 2 của tài liệu PDF giáo án này.
Hãy trích xuất nội dung văn bản thực tế xuất hiện trên các trang, kèm theo tọa độ ước lượng (tính theo phần trăm từ trên xuống dưới: yTopPercent từ 0-100%, yBottomPercent từ 0-100%, xLeftPercent, xRightPercent).
Trả về JSON thuần túy (không markdown):
{
  "pages": [
    {
      "pageNumber": 1,
      "text": "Nội dung đầy đủ đọc được trên trang 1",
      "blocks": [
        {
          "text": "dòng tiêu đề hoặc đoạn",
          "yTopPercent": 10,
          "yBottomPercent": 15,
          "xLeftPercent": 10,
          "xRightPercent": 90,
          "type": "heading_1/heading_2/paragraph"
        }
      ]
    }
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
      max_tokens: 4096,
    }),
  });

  console.log('Status:', res.status);
  const data = await res.json();
  console.log('Choices count:', data.choices?.length);
  const content = data.choices?.[0]?.message?.content;
  console.log('\n--- AI RESPONSE ---');
  console.log(content?.substring(0, 1500));
}

main().catch(console.error);

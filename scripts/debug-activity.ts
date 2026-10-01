const ACTIVITY_PATTERNS = [
  /^(?:hoat|hoạt)\s*(?:dong|động|đong)\s*\.?\s*\d+\s*[:\-]?\s*/i,
  /^(?:hoat|hoạt)\s*(?:dong|động|đong)\s*[:]/i,
  /^(?:khoi|khởi|khỏi)\s*(?:dong|động|đong)/i,
  /^(?:hinh|hình)\s*(?:thanh|thành)\s*(?:kien|kién|kiến|kiên)\s*(?:thuc|thức|thucc)/i,
  /^(?:luyen|luyện)\s*(?:tap|tập)/i,
  /^(?:van|vận)\s*(?:dung|dụng)/i,
  /^(?:on|ôn)\s*(?:tap|tập)/i,
];

const testTexts = [
  "Hoat dong 1: Khoi dong (5 phut)",
  "Hoat dong 2: Hinh thanh kien thuc (15 phut)",
  "Hoat dong 3: Luyen tap (15 phut)",
  "Hoat dong 4: Van dung (5 phut)",
  "Hoạt động 1: Khởi động",
  "khoi dong",
  "hinh thanh kien thuc",
  "luyen tap",
  "van dung",
];

console.log("Testing activity patterns:\n");
for (const text of testTexts) {
  let matched = false;
  for (const pattern of ACTIVITY_PATTERNS) {
    const result = pattern.test(text);
    if (result) {
      matched = true;
      console.log(`"${text}" -> MATCH`);
    }
  }
  if (!matched) {
    console.log(`"${text}" -> NO MATCH`);
  }
}

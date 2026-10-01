import * as fs from 'fs';

async function main() {
  const pdfPath = './samples/khbd-test.pdf';
  const buffer = fs.readFileSync(pdfPath);
  const header = buffer.slice(0, 1000).toString('utf8');
  
  console.log('=== PDF Header Analysis ===\n');
  
  // Check for text markers
  const hasText = header.includes('BT') && header.includes('ET'); // Begin Text / End Text
  const hasImage = header.includes('Do') || header.includes('image'); // Drawing operator
  const hasFont = header.includes('/Font');
  
  console.log('Has text operators (BT/ET):', hasText);
  console.log('Has image operators:', hasImage);
  console.log('Has font references:', hasFont);
  
  // Count occurrences
  const btCount = (header.match(/BT/g) || []).length;
  const etCount = (header.match(/ET/g) || []).length;
  console.log(`BT count: ${btCount}, ET count: ${etCount}`);
  
  // Check for actual text strings
  const textPattern = /\[.*?\]\s*TJ|TJ|<[0-9A-Fa-f]+>\s*Tj/g;
  const textMatches = header.match(textPattern);
  console.log('Text content matches:', textMatches ? textMatches.length : 0);
  
  if (!hasText || btCount === 0) {
    console.log('\n⚠️  This appears to be a SCANNED PDF (image-based)');
    console.log('    No extractable text content found.');
    console.log('\n💡 Solutions:');
    console.log('    1. Find a text-based PDF (not scanned)');
    console.log('    2. Add OCR support (Tesseract.js)');
    console.log('    3. Use a different PDF that has selectable text');
  } else {
    console.log('\n✅ This appears to be a text-based PDF');
  }
}

main().catch(console.error);

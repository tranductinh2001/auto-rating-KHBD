const fs = require('fs');
const path = require('path');

async function testUploadAndAnalyze() {
  const filePath = path.join(__dirname, '..', 'giáo án demo.pdf');
  if (!fs.existsSync(filePath)) {
    console.error('File not found:', filePath);
    process.exit(1);
  }

  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: 'application/pdf' });
  const formData = new FormData();
  formData.append('file', blob, 'giáo án demo.pdf');

  console.log('1. Uploading giáo án demo.pdf to http://localhost:3000/api/upload...');
  const uploadRes = await fetch('http://localhost:3000/api/upload', {
    method: 'POST',
    body: formData,
  });

  const uploadData = await uploadRes.json();
  console.log('Upload status:', uploadRes.status, 'Success:', uploadData.success);
  if (!uploadData.success) {
    console.error('Upload error:', uploadData.error);
    process.exit(1);
  }

  const doc = uploadData.document;
  console.log(`Parsed document: ${doc.pages.length} pages, ${doc.paragraphs.length} paragraphs, ${doc.sections.length} sections, ${doc.activities.length} activities`);

  console.log('2. Sending to http://localhost:3000/api/analyze...');
  const analyzeRes = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document: doc }),
  });

  const analyzeData = await analyzeRes.json();
  console.log('Analyze status:', analyzeRes.status, 'Success:', analyzeData.success);
  if (!analyzeData.success) {
    console.error('Analyze error:', analyzeData.error);
    process.exit(1);
  }

  console.log(`Reviews returned: ${analyzeData.reviews?.length || 0}`);
  console.log(`Annotations returned: ${analyzeData.annotations?.length || 0}`);
  console.log(`Semantic labels returned: ${analyzeData.semanticLabels?.length || 0}`);

  console.log('\n--- Sample Reviews ---');
  (analyzeData.reviews || []).forEach((r, idx) => {
    console.log(`[#${idx+1}] [${r.severity}] ${r.ruleId}: ${r.message}`);
    console.log(`     Target: ${r.targetId}`);
    console.log(`     Suggestion: ${r.suggestion}`);
  });

  console.log('\n--- Sample Annotations ---');
  (analyzeData.annotations || []).slice(0, 5).forEach((a, idx) => {
    console.log(`[#${idx+1}] ReviewId: ${a.reviewId}, Page: ${a.page}, Bbox: ${JSON.stringify(a.bbox)}`);
  });
}

testUploadAndAnalyze().catch(console.error);

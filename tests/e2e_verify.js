// End-to-End Functional Test Script
const fs = require('fs');
const http = require('http');

async function request(path, options = {}) {
  const url = `http://localhost:3000${path}`;
  const response = await fetch(url, options);
  const json = await response.json().catch(() => null);
  return { status: response.status, ok: response.ok, data: json };
}

async function runTests() {
  console.log('--- TEST 1: Load Sample Plan (/api/sample) ---');
  const sampleRes = await request('/api/sample');
  console.log('Sample API status:', sampleRes.status, 'success:', sampleRes.data?.success);
  if (!sampleRes.ok || !sampleRes.data?.success) {
    throw new Error('Failed to load sample');
  }
  const document = sampleRes.data.document;
  console.log(`Document loaded: ${document.metadata.filename}, ${document.pages.length} pages, ${document.paragraphs.length} paragraphs`);

  console.log('\n--- TEST 2: Analyze Document (/api/analyze) ---');
  const analyzeRes = await request('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ document }),
  });
  console.log('Analyze API status:', analyzeRes.status, 'success:', analyzeRes.data?.success);
  if (!analyzeRes.ok || !analyzeRes.data?.success) {
    throw new Error('Failed to analyze document: ' + JSON.stringify(analyzeRes.data));
  }
  const { reviews, annotations, semanticLabels } = analyzeRes.data;
  console.log(`Reviews count: ${reviews.length}`);
  console.log(`Annotations count: ${annotations.length}`);
  console.log(`Semantic labels count: ${semanticLabels.length}`);

  // Validate coordinates
  console.log('\nValidating annotation coordinates:');
  for (let i = 0; i < Math.min(annotations.length, 5); i++) {
    const ann = annotations[i];
    console.log(`- Annotation ${i + 1} (Page ${ann.page}): x=${Math.round(ann.bbox.x)}, y=${Math.round(ann.bbox.y)}, w=${Math.round(ann.bbox.width)}, h=${Math.round(ann.bbox.height)}, target=${ann.targetId}`);
    if (ann.bbox.y < 0 || ann.bbox.x < 0 || ann.bbox.width <= 0 || ann.bbox.height <= 0) {
      throw new Error(`Invalid bbox on annotation ${i + 1}`);
    }
  }

  console.log('\n--- TEST 3: Interactive AI Q&A Chat (/api/chat) ---');
  const chatRes = await request('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: 'Mục tiêu bài này đã chuẩn CV 5512 chưa và cần cải tiến những gì?',
      history: [],
      document,
      reviews: reviews.slice(0, 5),
      selectedContext: {
        text: document.paragraphs[0]?.text || 'Yêu cầu cần đạt',
        page: 1,
        targetId: 'p_0001',
      },
    }),
  });
  console.log('Chat API status:', chatRes.status, 'success:', chatRes.data?.success);
  if (!chatRes.ok || !chatRes.data?.success) {
    throw new Error('Failed to chat: ' + JSON.stringify(chatRes.data));
  }
  console.log('Chat AI Response excerpt (first 250 chars):');
  console.log(chatRes.data.answer.substring(0, 250) + '...\n');

  console.log('====================================');
  console.log('ALL TESTS PASSED SUCCESSFULLY! ✅');
  console.log('====================================');
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

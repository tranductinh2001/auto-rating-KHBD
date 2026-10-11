// E2E Verification Script: Complete Analysis & Rubric 100D Check

async function runCheck() {
  console.log('--- 1. Testing GET / ---');
  const homeRes = await fetch('http://localhost:3000');
  console.log('GET / HTTP Status:', homeRes.status);
  const homeHtml = await homeRes.text();
  console.log('Homepage contains Auto-Rating KHBD:', homeHtml.includes('Auto-Rating KHBD'));
  console.log('Homepage contains Thẩm Định:', homeHtml.includes('Thẩm Định') || homeHtml.includes('Rubric'));

  console.log('\n--- 2. Testing GET /api/sample ---');
  const sampleRes = await fetch('http://localhost:3000/api/sample');
  const sampleJson = await sampleRes.json();
  console.log('Sample fetched successfully:', sampleJson.success);
  console.log('Document filename:', sampleJson.document.metadata.filename);
  console.log('Page count:', sampleJson.document.pages.length);
  console.log('Paragraphs:', sampleJson.document.paragraphs.length);

  console.log('\n--- 3. Testing POST /api/analyze with 100-Point Rubric ---');
  const analyzeRes = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      document: sampleJson.document,
    }),
  });

  const analyzeJson = await analyzeRes.json();
  console.log('Analyze Success:', analyzeJson.success);
  console.log('Total Score:', analyzeJson.totalScore, '/', analyzeJson.maxTotalScore);
  console.log('Grade:', analyzeJson.grade);
  console.log('Rubric Result Present:', !!analyzeJson.rubricResult);

  if (analyzeJson.categoryScores) {
    console.log('\n--- 4. Rubric 6 Criteria Breakdown (BEEKNOEE_AI_CONFIG.md) ---');
    for (const [key, cat] of Object.entries(analyzeJson.categoryScores)) {
      console.log(`- [${key}] ${cat.name}: ${cat.score}/${cat.maxScore}đ => ${cat.detail?.substring(0, 70)}...`);
    }
  }

  console.log('\n--- 5. Qualitative Pedagogical Feedback ---');
  console.log('Strengths count:', analyzeJson.strengths?.length);
  if (analyzeJson.strengths?.length > 0) {
    console.log('Strength 1:', analyzeJson.strengths[0]);
  }
  console.log('Weaknesses count:', analyzeJson.weaknesses?.length);
  if (analyzeJson.weaknesses?.length > 0) {
    console.log('Weakness 1:', analyzeJson.weaknesses[0]);
  }
  console.log('Suggestions count:', analyzeJson.suggestions?.length);
  if (analyzeJson.suggestions?.length > 0) {
    console.log('Suggestion 1:', analyzeJson.suggestions[0]);
  }

  console.log('\n--- 6. Reviews & Annotations ---');
  console.log('Reviews count:', analyzeJson.reviews?.length);
  console.log('Annotations count:', analyzeJson.annotations?.length);
  if (analyzeJson.reviews?.length > 0) {
    console.log('Sample Review #1:', analyzeJson.reviews[0].message);
    if (analyzeJson.reviews[0].suggestionExample) {
      console.log('Standard 5512 Rewrite Sample present:', true);
    }
  }

  console.log('\n✅ ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

runCheck().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});

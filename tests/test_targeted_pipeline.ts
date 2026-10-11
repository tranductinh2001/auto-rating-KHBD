// Verification script for targeted section evaluation pipeline

async function verifyTargetedPipeline() {
  console.log('1. Fetching sample document...');
  const sampleRes = await fetch('http://localhost:3000/api/sample');
  const sampleData = await sampleRes.json();
  if (!sampleData.success) {
    throw new Error('Failed to fetch sample: ' + sampleData.error);
  }

  const document = sampleData.document;
  console.log(`Document loaded: ${document.metadata.filename}, ${document.paragraphs.length} paragraphs`);

  console.log('2. Sending analyze request with customized policy...');
  const customPolicy = {
    policyId: 'policy_custom_test',
    name: 'Chính sách kiểm tra thử nghiệm',
    description: 'Chỉ chấm Mục tiêu và Khởi động',
    enableMissingSectionWarning: true,
    chunkedEvaluation: true,
    sections: [
      {
        key: 'muc_tieu',
        title: 'I. Mục tiêu bài dạy (Yêu cầu cần đạt)',
        shortLabel: 'Mục tiêu',
        enabled: true,
        weight: 20,
        description: 'Đánh giá 3 mặt mục tiêu',
        criteriaChecklist: [
          'Đủ 3 thành phần: Kiến thức, Năng lực, Phẩm chất',
          'Đo lường được, dùng động từ hành động',
        ],
        promptInstructions: 'Soi xét kỹ động từ hành động và 3 mặt mục tiêu.',
        strictCv5512: true,
      },
      {
        key: 'khoi_dong',
        title: 'Hoạt động 1: Mở đầu / Khởi động',
        shortLabel: 'HĐ Khởi động',
        enabled: true,
        weight: 20,
        description: 'Tạo tình huống có vấn đề',
        criteriaChecklist: [
          'Đủ 4 bước sư phạm: Chuyển giao, Thực hiện, Báo cáo, Kết luận',
          'Sản phẩm học sinh rõ ràng',
        ],
        promptInstructions: 'Kiểm tra 4 bước và sản phẩm học sinh.',
        strictCv5512: true,
      },
      {
        key: 'van_dung',
        title: 'Hoạt động 4: Vận dụng / Mở rộng',
        shortLabel: 'HĐ Vận dụng',
        enabled: false, // Disabled on purpose
        weight: 15,
        description: 'Không chấm phần này',
        criteriaChecklist: [],
        promptInstructions: '',
        strictCv5512: false,
      },
    ],
  };

  const analyzeRes = await fetch('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      document,
      policyConfig: customPolicy,
    }),
  });

  const analyzeData = await analyzeRes.json();
  console.log('3. Analyze Response Received:');
  console.log('Success:', analyzeData.success);
  console.log('Detected Sections:', analyzeData.detectedSections?.map((s: any) => `${s.title}: ${s.isDetected ? 'ĐÃ PHÁT HIỆN (' + s.paragraphCount + ' đoạn)' : 'CHƯA CÓ'}`));
  console.log('Section Results count:', analyzeData.sectionResults?.length);
  console.log('Total Score:', analyzeData.totalScore, '/', analyzeData.maxTotalScore);
  console.log('Reviews count:', analyzeData.reviews?.length);
  console.log('Annotations count:', analyzeData.annotations?.length);

  if (analyzeData.reviews?.length > 0) {
    console.log('First 2 reviews:');
    console.log('Review 1:', analyzeData.reviews[0].message, 'Target:', analyzeData.reviews[0].targetId);
    if (analyzeData.reviews[1]) {
      console.log('Review 2:', analyzeData.reviews[1].message, 'Target:', analyzeData.reviews[1].targetId);
    }
  }

  console.log('Pipeline Verification Complete!');
}

verifyTargetedPipeline().catch(console.error);

// Rule Evaluator

import { Rule, RuleEvaluationResult, RuleIssue } from '@/types/rule';
import { DocumentIR, SemanticLabel } from '@/types/document';
import { Review, ReviewSeverity, ReviewType } from '@/types/review';

export function evaluateRule(
  rule: Rule,
  document: DocumentIR,
  semanticLabels: SemanticLabel[]
): RuleEvaluationResult {
  const issues: RuleIssue[] = [];

  // Get relevant elements based on rule categories
  const relevantElements = getRelevantElements(rule, document, semanticLabels);

  // Evaluate based on rule type
  switch (rule.ruleId) {
    case 'objective_001':
      return evaluateObjectiveRule(rule, document, semanticLabels);
    case 'activity_001':
      return evaluateActivityRule(rule, document);
    case 'hs_action_001':
      return evaluateHSActionRule(rule, document, semanticLabels);
    default:
      // Generic evaluation
      return {
        ruleId: rule.ruleId,
        pass: true,
        score: 100,
        maxScore: 100,
        issues: [],
        details: 'Rule evaluated successfully',
      };
  }
}

function getRelevantElements(
  rule: Rule,
  document: DocumentIR,
  semanticLabels: SemanticLabel[]
): { paragraphs: DocumentIR['paragraphs']; tables: DocumentIR['tables'] } {
  const relevantLabels = rule.categories || [];

  const relevantParagraphs = document.paragraphs.filter((p) => {
    const label = semanticLabels.find(
      (l) => l.targetId === p.id && l.targetType === 'paragraph'
    );
    return label && relevantLabels.some((cat) => cat.includes(label.label));
  });

  return {
    paragraphs: relevantParagraphs,
    tables: document.tables,
  };
}

function evaluateObjectiveRule(
  rule: Rule,
  document: DocumentIR,
  semanticLabels: SemanticLabel[]
): RuleEvaluationResult {
  const issues: RuleIssue[] = [];

  // Find objective paragraphs
  const objectiveParagraphs = document.paragraphs.filter((p) => {
    const label = semanticLabels.find(
      (l) => l.targetId === p.id && l.targetType === 'paragraph'
    );
    return label?.label === 'OBJECTIVE' || label?.label === 'LEARNING_OUTCOME';
  });

  if (objectiveParagraphs.length === 0) {
    // No objective found
    const firstParagraph = document.paragraphs[0];
    if (firstParagraph) {
      issues.push({
        targetId: firstParagraph.id,
        targetType: 'paragraph',
        severity: 'ERROR',
        type: 'MISSING_REQUIREMENT',
        message: 'Không tìm thấy mục tiêu bài học',
        suggestion: 'Bổ sung phần mục tiêu bài học với đầy đủ 3 mặt: kiến thức, kỹ năng, thái độ',
      });
    }

    return {
      ruleId: rule.ruleId,
      pass: false,
      score: 0,
      maxScore: 15,
      issues,
      details: 'Không tìm thấy mục tiêu bài học',
    };
  }

  // Check each objective for completeness
  let score = 10; // Base score
  const hasKnowledge = /kiến thức|công thức|nắm được|hiểu/i.test(
    objectiveParagraphs.map((p) => p.text).join(' ')
  );
  const hasSkill = /kỹ năng|năng lực|thực hiện|biết cách/i.test(
    objectiveParagraphs.map((p) => p.text).join(' ')
  );
  const hasAttitude = /thái độ|ý thức|tích cực|ham thích/i.test(
    objectiveParagraphs.map((p) => p.text).join(' ')
  );

  if (!hasKnowledge) {
    issues.push({
      targetId: objectiveParagraphs[0].id,
      targetType: 'paragraph',
      severity: 'WARNING',
      type: 'INCOMPLETE',
      message: 'Mục tiêu thiếu nội dung về kiến thức',
      suggestion: 'Bổ sung yêu cầu về kiến thức cần đạt',
    });
    score -= 5;
  }

  if (!hasSkill) {
    issues.push({
      targetId: objectiveParagraphs[0].id,
      targetType: 'paragraph',
      severity: 'WARNING',
      type: 'INCOMPLETE',
      message: 'Mục tiêu thiếu nội dung về kỹ năng',
      suggestion: 'Bổ sung yêu cầu về kỹ năng cần hình thành',
    });
    score -= 3;
  }

  if (!hasAttitude) {
    issues.push({
      targetId: objectiveParagraphs[0].id,
      targetType: 'paragraph',
      severity: 'INFO',
      type: 'SUGGESTION',
      message: 'Mục tiêu có thể bổ sung thái độ học tập',
      suggestion: 'Xem xét bổ sung nội dung về thái độ hoặc năng lực',
    });
    score -= 2;
  }

  return {
    ruleId: rule.ruleId,
    pass: score >= 10,
    score: Math.max(0, score),
    maxScore: 15,
    issues,
    details: score >= 10 ? 'Mục tiêu đạt yêu cầu' : 'Mục tiêu cần bổ sung',
  };
}

function evaluateActivityRule(
  rule: Rule,
  document: DocumentIR
): RuleEvaluationResult {
  const issues: RuleIssue[] = [];

  if (document.activities.length === 0) {
    return {
      ruleId: rule.ruleId,
      pass: false,
      score: 0,
      maxScore: 35,
      issues: [
        {
          targetId: document.paragraphs[0]?.id || '',
          targetType: 'paragraph',
          severity: 'ERROR',
          type: 'MISSING_REQUIREMENT',
          message: 'Không tìm thấy các hoạt động dạy học',
          suggestion: 'Thiết kế các hoạt động dạy học theo cấu trúc: Khởi động, Hình thành kiến thức, Luyện tập',
        },
      ],
      details: 'Không có hoạt động dạy học',
    };
  }

  let score = 20; // Base score for having activities

  // Check for activity types
  const activityTypes = new Set(document.activities.map((a) => a.type));

  if (!activityTypes.has('khoi_dong') && !activityTypes.has('unknown')) {
    issues.push({
      targetId: document.activities[0].activityId,
      targetType: 'activity',
      severity: 'WARNING',
      type: 'MISSING_REQUIREMENT',
      message: 'Thiếu hoạt động khởi động',
      suggestion: 'Bổ sung hoạt động khởi động để tạo hứng thú cho HS',
    });
    score -= 5;
  }

  if (!activityTypes.has('hinh_thanh_kien_thuc') && !activityTypes.has('unknown')) {
    issues.push({
      targetId: document.activities[0].activityId,
      targetType: 'activity',
      severity: 'WARNING',
      type: 'MISSING_REQUIREMENT',
      message: 'Thiếu hoạt động hình thành kiến thức',
      suggestion: 'Bổ sung hoạt động hình thành kiến thức mới',
    });
    score -= 5;
  }

  if (!activityTypes.has('luyen_tap') && !activityTypes.has('van_dung') && !activityTypes.has('unknown')) {
    issues.push({
      targetId: document.activities[0].activityId,
      targetType: 'activity',
      severity: 'WARNING',
      type: 'MISSING_REQUIREMENT',
      message: 'Thiếu hoạt động luyện tập/vận dụng',
      suggestion: 'Bổ sung hoạt động luyện tập để HS củng cố kiến thức',
    });
    score -= 5;
  }

  return {
    ruleId: rule.ruleId,
    pass: score >= 20,
    score: Math.max(0, score),
    maxScore: 35,
    issues,
    details: score >= 20 ? 'Cấu trúc hoạt động đạt yêu cầu' : 'Cần bổ sung một số hoạt động',
  };
}

function evaluateHSActionRule(
  rule: Rule,
  document: DocumentIR,
  semanticLabels: SemanticLabel[]
): RuleEvaluationResult {
  const issues: RuleIssue[] = [];

  // Find student action paragraphs
  const studentActionParagraphs = document.paragraphs.filter((p) => {
    const label = semanticLabels.find(
      (l) => l.targetId === p.id && l.targetType === 'paragraph'
    );
    return label?.label === 'STUDENT_ACTION';
  });

  if (studentActionParagraphs.length === 0) {
    issues.push({
      targetId: document.paragraphs[0]?.id || '',
      targetType: 'paragraph',
      severity: 'WARNING',
      type: 'MISSING_REQUIREMENT',
      message: 'Không tìm thấy nội dung về hoạt động của học sinh',
      suggestion: 'Bổ sung phần mô tả hoạt động của HS trong giáo án',
    });

    return {
      ruleId: rule.ruleId,
      pass: false,
      score: 0,
      maxScore: 15,
      issues,
      details: 'Không có hoạt động của HS',
    };
  }

  const combinedText = studentActionParagraphs.map((p) => p.text).join(' ');

  let score = 10;

  // Check for active learning indicators
  const hasGroupWork = /nhóm|chia nhóm|hợp tác/i.test(combinedText);
  const hasPractice = /thực hành|làm bài|trả lời|giải|bài tập/i.test(combinedText);

  if (!hasGroupWork) {
    issues.push({
      targetId: studentActionParagraphs[0].id,
      targetType: 'paragraph',
      severity: 'INFO',
      type: 'SUGGESTION',
      message: 'Có thể bổ sung hoạt động nhóm để tăng tương tác',
      suggestion: 'Thiết kế các hoạt động hợp tác nhóm cho HS',
    });
    score -= 3;
  }

  if (!hasPractice) {
    issues.push({
      targetId: studentActionParagraphs[0].id,
      targetType: 'paragraph',
      severity: 'INFO',
      type: 'SUGGESTION',
      message: 'Có thể bổ sung hoạt động thực hành',
      suggestion: 'Thiết kế bài tập thực hành để HS vận dụng kiến thức',
    });
    score -= 2;
  }

  return {
    ruleId: rule.ruleId,
    pass: score >= 8,
    score: Math.max(0, score),
    maxScore: 15,
    issues,
    details: score >= 8 ? 'Hoạt động HS đạt yêu cầu' : 'Cần bổ sung hoạt động cho HS',
  };
}

export function evaluateAllRules(
  document: DocumentIR,
  semanticLabels: SemanticLabel[],
  rules: Rule[]
): RuleEvaluationResult[] {
  return rules
    .filter((r) => r.enabled)
    .map((rule) => evaluateRule(rule, document, semanticLabels));
}

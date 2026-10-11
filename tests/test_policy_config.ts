import {
  DEFAULT_EVALUATION_POLICY,
  POLICY_TIENG_VIET_NGU_DIEU,
  BUILT_IN_POLICY_PROFILES,
  exportPolicyToJson,
  validateAndParsePolicyJson,
} from '../src/types/section-config';

function testPolicyConfiguration() {
  console.log('Testing Evaluation Policy Configuration & Profiles...');

  // 1. Verify default policy structure
  if (!DEFAULT_EVALUATION_POLICY.policyId || DEFAULT_EVALUATION_POLICY.sections.length === 0) {
    throw new Error('DEFAULT_EVALUATION_POLICY is missing required fields');
  }
  console.log(`Default policy: ${DEFAULT_EVALUATION_POLICY.name} (${DEFAULT_EVALUATION_POLICY.sections.length} sections)`);

  // 2. Verify Vietnamese intonation policy
  if (!POLICY_TIENG_VIET_NGU_DIEU.evaluateVietnameseIntonation) {
    throw new Error('POLICY_TIENG_VIET_NGU_DIEU missing evaluateVietnameseIntonation');
  }
  console.log(`Vietnamese intonation policy: ${POLICY_TIENG_VIET_NGU_DIEU.name} (${POLICY_TIENG_VIET_NGU_DIEU.sections.length} sections)`);

  // 3. Verify built-in profiles
  if (BUILT_IN_POLICY_PROFILES.length < 4) {
    throw new Error('BUILT_IN_POLICY_PROFILES has less than 4 profiles');
  }
  console.log(`Built-in profiles count: ${BUILT_IN_POLICY_PROFILES.length}`);

  // 4. Test Export to JSON
  const jsonString = exportPolicyToJson(POLICY_TIENG_VIET_NGU_DIEU);
  if (!jsonString.includes('KHBD_EVALUATION_POLICY_V2')) {
    throw new Error('Export JSON format header missing');
  }
  console.log('Export JSON string verified (length:', jsonString.length, ')');

  // 5. Test Import from JSON
  const importedPolicy = validateAndParsePolicyJson(jsonString);
  if (!importedPolicy) {
    throw new Error('Failed to parse and validate exported policy JSON');
  }
  if (importedPolicy.name !== POLICY_TIENG_VIET_NGU_DIEU.name) {
    throw new Error('Imported policy name mismatch');
  }
  if (importedPolicy.sections.length !== POLICY_TIENG_VIET_NGU_DIEU.sections.length) {
    throw new Error('Imported policy sections count mismatch');
  }

  console.log('Import JSON roundtrip verified: Name =', importedPolicy.name);
  console.log('POLICY CONFIGURATION TESTS PASSED! ✅');
}

testPolicyConfiguration();

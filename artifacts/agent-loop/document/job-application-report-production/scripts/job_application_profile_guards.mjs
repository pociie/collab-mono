const round2 = value => Math.round((value + Number.EPSILON) * 100) / 100;
const difference = (left, right) => [...left].filter(item => !right.has(item));

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values || []) (seen.has(value) ? repeated : seen).add(value);
  return [...repeated];
}

/**
 * Validate the protected request-facing portion of the five-set PDF profile.
 *
 * These checks live in one shared helper so the profile-only preflight and the
 * complete request/result validator cannot drift into different definitions of
 * mandatory gates, dimensions, or public-content policy coverage.
 */
export function checkProtectedRuntimeProfile({ request, profile, qualityPolicy }) {
  const issues = [];
  const qualityProfile = request?.quality_profile || {};
  const dimensions = qualityProfile.dimensions || [];
  const dimensionIds = dimensions.map(item => item.id);
  const configuredGates = new Set(qualityProfile.mandatory_gate_ids || []);
  const configuredDimensions = new Set(dimensionIds);
  const contentPolicies = request?.output_profile?.publication?.content_policies || [];

  for (const id of duplicates(qualityProfile.mandatory_gate_ids || []))
    issues.push(`request:quality-gate:duplicate:${id}`);
  for (const id of duplicates(dimensionIds))
    issues.push(`request:quality-dimension:duplicate:${id}`);
  for (const gate of qualityPolicy.mandatoryGates || [])
    if (!configuredGates.has(gate.id))
      issues.push(`request:quality:missing-protected-gate:${gate.id}`);
  for (const dimension of qualityPolicy.defaultComparativeDimensions || [])
    if (!configuredDimensions.has(dimension.id))
      issues.push(`request:quality:missing-default-dimension:${dimension.id}`);

  const weightTotal = round2(dimensions.reduce((sum, item) => sum + Number(item.weight || 0), 0));
  if (weightTotal !== qualityPolicy.aggregation?.requiredWeightTotal)
    issues.push(`request:quality:weight-total:${weightTotal}`);

  const protectedCategories = new Set(
    (qualityPolicy.protectedPublicationPolicyCategories || []).map(item => item.category),
  );
  for (const category of duplicates(
    contentPolicies.filter(item => protectedCategories.has(item.category)).map(item => item.category),
  )) issues.push(`request:content-policy-category:duplicate:${category}`);

  for (const protectedPolicy of qualityPolicy.protectedPublicationPolicyCategories || []) {
    const configured = contentPolicies.find(item => item.category === protectedPolicy.category);
    if (!configured) {
      issues.push(`request:content-policy-category:missing:${protectedPolicy.category}`);
      continue;
    }
    if (configured.severity !== protectedPolicy.severity)
      issues.push(`request:content-policy-category:severity:${protectedPolicy.category}`);
    if (configured.expectation !== protectedPolicy.expectation)
      issues.push(`request:content-policy-category:expectation:${protectedPolicy.category}`);
  }

  if (profile.content_quality?.expert_review_execution_policy !== 'supervised_multi_agent_required')
    issues.push('profile:content-quality:expert-review-execution-policy');
  if (!profile.expression_quality?.independent_review_required)
    issues.push('profile:expression-quality:independent-review');

  return issues;
}

#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const PACKAGE = path.resolve(__dirname, '..');
const DEFAULTS = {
  coverage: path.join(PACKAGE, 'vocabularies/architecture-domain-coverage-index.json'),
  packet: path.join(PACKAGE, 'examples/artifact-architecture-research-packet.example.json'),
  projection: path.join(PACKAGE, 'examples/artifact-domain-workflow-projection.example.json'),
  evaluation: path.join(PACKAGE, 'examples/architecture-domain-evaluation-corpus.example.json'),
  semanticIr: path.join(PACKAGE, 'examples/artifact-architecture-domain-semantic-ir.example.json'),
  semanticIrCandidate: path.join(
    PACKAGE,
    'examples/artifact-architecture-domain-semantic-ir.candidate.json',
  ),
};

function loadCheckers(requireFn = require) {
  try {
    const research = requireFn('./check_architecture_domain_research.cjs');
    const coverage = requireFn('./check_architecture_domain_coverage.cjs');
    const projection = requireFn('./check_architecture_domain_workflow_projection.cjs');
    const evaluation = requireFn('./check_architecture_domain_evaluation.cjs');
    const semanticIr = requireFn('./check_architecture_domain_semantic_ir.cjs');
    return { available: true, research, coverage, projection, evaluation, semanticIr };
  } catch (error) {
    return {
      available: false,
      reasonCode:
        error?.code === 'MODULE_NOT_FOUND'
          ? 'checker_dependency_unavailable'
          : 'checker_load_failed',
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

function load(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function fitnessReport(records = {}, checkers = loadCheckers()) {
  if (!checkers.available) {
    return {
      kind: 'architecture-domain-research-fitness-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      acceptedAsEvidence: false,
      availability: 'unavailable',
      limitationCodes: [checkers.reasonCode],
      checks: [
        {
          checkId: 'runtime_dependencies',
          acceptedAsEvidence: false,
          findings: [
            {
              severity: 'issue',
              id: checkers.reasonCode,
              pointer: '$runtime',
              reason: checkers.message,
            },
          ],
        },
      ],
    };
  }
  const packet = records.packet || load(DEFAULTS.packet);
  const { research, coverage, projection, evaluation, semanticIr } = checkers;
  const semanticIrReport = records.semanticIr
    ? semanticIr.reportFromRecord(records.semanticIr)
    : semanticIr.reportFromText(fs.readFileSync(DEFAULTS.semanticIr, 'utf8'));
  const semanticIrCandidate = records.semanticIrCandidate || load(DEFAULTS.semanticIrCandidate);
  const semanticIrCandidateReport = records.semanticIrCandidate
    ? semanticIr.reportFromRecord(semanticIrCandidate)
    : semanticIr.reportFromText(fs.readFileSync(DEFAULTS.semanticIrCandidate, 'utf8'));
  const checks = [
    { checkId: 'catalog', findings: research.catalogFindings(records.catalog || research.CATALOG) },
    {
      checkId: 'registry_coverage',
      findings: coverage.coverageFindings(records.coverage || load(DEFAULTS.coverage)),
    },
    { checkId: 'research_packet', findings: research.packetFindings(packet) },
    {
      checkId: 'workflow_projection',
      findings: projection.projectionFindings(
        records.projection || load(DEFAULTS.projection),
        packet,
      ),
    },
    {
      checkId: 'evaluation_corpus',
      findings: evaluation.evaluationFindings(records.evaluation || load(DEFAULTS.evaluation)),
    },
    {
      checkId: 'semantic_ir_pending_baseline',
      findings: semanticIrReport.findings,
      acceptedAsEvidence: semanticIrReport.acceptedAsEvidence,
      structuralValidity: semanticIrReport.structuralValidity,
      referentialValidity: semanticIrReport.referentialValidity,
      freshness: semanticIrReport.freshness,
      qualificationReady: semanticIrReport.qualificationReady,
      semanticAcceptance: semanticIrReport.semanticAcceptance,
    },
    {
      checkId: 'semantic_ir_candidate',
      findings: semanticIrCandidateReport.findings,
      acceptedAsEvidence: semanticIrCandidateReport.acceptedAsEvidence,
      structuralValidity: semanticIrCandidateReport.structuralValidity,
      referentialValidity: semanticIrCandidateReport.referentialValidity,
      freshness: semanticIrCandidateReport.freshness,
      qualificationReady: semanticIrCandidateReport.qualificationReady,
      semanticAcceptance: semanticIrCandidateReport.semanticAcceptance,
      externalEvidenceReadback: semanticIrCandidateReport.externalEvidenceReadback,
      populationDigests: semanticIrCandidateReport.populationDigests,
      indexProjection: semanticIrCandidate.indexProjection,
      optimizationMeasurements: semanticIrCandidate.optimizationMeasurements,
    },
  ].map(check => ({
    ...check,
    acceptedAsEvidence: check.acceptedAsEvidence ?? check.findings.length === 0,
  }));
  return {
    kind: 'architecture-domain-research-fitness-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: checks.every(check => check.acceptedAsEvidence),
    checks,
  };
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const report = fitnessReport();
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { DEFAULTS, fitnessReport, loadCheckers };

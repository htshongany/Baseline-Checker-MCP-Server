/**
 * Baseline analysis module for evaluating feature compatibility
 */

import { features } from "web-features";
import { BaselineFeature, AnalysisResult, AnalysisIssue } from "../types/baseline.js";

/**
 * Analyzes the baseline status of detected features
 * @param featureIds - Array of feature IDs to analyze
 * @returns Analysis result with issues and summary
 */
export function analyzeBaselineStatus(featureIds: string[]): AnalysisResult {
  const issues: AnalysisIssue[] = [];

  for (const featureId of featureIds) {
    const feature = features[featureId];
    if (feature?.kind !== "feature") continue;

    const baselineFeature = feature as BaselineFeature;

    // Check if the feature is discouraged
    if (baselineFeature.discouraged) {
      issues.push({
        featureId,
        feature: baselineFeature,
        severity: "high",
      });
      continue;
    }

    // Check baseline status
    if (baselineFeature.status.baseline === false) {
      issues.push({
        featureId,
        feature: baselineFeature,
        severity: "medium",
      });
    } else if (baselineFeature.status.baseline === "low") {
      issues.push({
        featureId,
        feature: baselineFeature,
        severity: "low",
      });
    }
  }

  const allBaseline = issues.length === 0;
  let summary = "";

  if (allBaseline) {
    summary = "✅ All detected features are Baseline (widely available).";
  } else {
    summary = `⚠️ ${issues.length} feature(s) require attention.`;
  }

  return { allBaseline, issues, summary };
}

/**
 * Gets severity level as a number for sorting
 * @param severity - The severity level
 * @returns Numeric value for sorting (higher = more severe)
 */
export function getSeverityLevel(severity: "high" | "medium" | "low"): number {
  switch (severity) {
    case "high": return 3;
    case "medium": return 2;
    case "low": return 1;
    default: return 0;
  }
}
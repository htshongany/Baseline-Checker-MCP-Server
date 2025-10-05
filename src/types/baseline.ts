/**
 * Type definitions for Baseline Checker
 */

export interface BaselineFeature {
  name: string;
  status: {
    baseline: "high" | "low" | false | undefined;
    baseline_low_date?: string;
    baseline_high_date?: string;
  };
  description: string;
  spec?: string[];
  discouraged?: {
    according_to: string[];
    alternatives?: string[];
  };
}

export interface AnalysisIssue {
  featureId: string;
  feature: BaselineFeature;
  severity: "high" | "medium" | "low";
}

export interface AnalysisResult {
  allBaseline: boolean;
  issues: AnalysisIssue[];
  summary: string;
}

export interface DetectionPattern {
  [key: string]: RegExp[];
}
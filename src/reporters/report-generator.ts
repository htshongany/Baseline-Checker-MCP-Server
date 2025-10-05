/**
 * Report generation module for creating detailed baseline analysis reports
 */

import { features } from "web-features";
import { BaselineFeature, AnalysisResult } from "../types/baseline.js";

/**
 * Generates a detailed baseline analysis report
 * @param detectedFeatures - Array of detected feature IDs
 * @param analysis - Analysis result from baseline analyzer
 * @returns Formatted markdown report
 */
export function generateReport(
  detectedFeatures: string[],
  analysis: AnalysisResult
): string {
  let report = `# Baseline Analysis Report\n\n`;
  report += `${analysis.summary}\n\n`;

  if (detectedFeatures.length === 0) {
    report += `No specific web features were detected in the code.\n`;
    return report;
  }

  report += `## Detected Features: ${detectedFeatures.length}\n\n`;

  if (analysis.allBaseline) {
    report += `All features are Baseline compatible! 🎉\n\n`;
    report += `### Features Used:\n`;
    
    for (const featureId of detectedFeatures) {
      const feature = features[featureId];
      if (feature?.kind === "feature") {
        const f = feature as BaselineFeature;
        const status = f.status.baseline === "high" 
          ? "✅ Widely available" 
          : "✅ Newly available";
        report += `- **${f.name}** (${status})\n`;
      }
    }
  } else {
    // Separate by severity
    const high = analysis.issues.filter((i) => i.severity === "high");
    const medium = analysis.issues.filter((i) => i.severity === "medium");
    const low = analysis.issues.filter((i) => i.severity === "low");

    if (high.length > 0) {
      report += generateCriticalIssuesSection(high);
    }

    if (medium.length > 0) {
      report += generateCompatibilityIssuesSection(medium);
    }

    if (low.length > 0) {
      report += generateNewFeaturesSection(low);
    }
  }

  return report;
}

/**
 * Generates the critical issues section of the report
 */
function generateCriticalIssuesSection(issues: any[]): string {
  let section = `## 🚨 Critical Issues (${issues.length})\n\n`;
  
  for (const issue of issues) {
    section += `### ${issue.feature.name}\n`;
    section += `**Status:** ❌ Discouraged feature\n\n`;
    section += `${issue.feature.description}\n\n`;
    
    if (issue.feature.discouraged) {
      section += `**Reason:** See ${issue.feature.discouraged.according_to.join(", ")}\n\n`;
      
      if (issue.feature.discouraged.alternatives) {
        section += `**Recommended Alternatives:**\n`;
        for (const altId of issue.feature.discouraged.alternatives) {
          const alt = features[altId];
          if (alt?.kind === "feature") {
            section += `- ${(alt as BaselineFeature).name}\n`;
          }
        }
        section += `\n`;
      }
    }
  }
  
  return section;
}

/**
 * Generates the compatibility issues section of the report
 */
function generateCompatibilityIssuesSection(issues: any[]): string {
  let section = `## ⚠️ Limited Compatibility (${issues.length})\n\n`;
  
  for (const issue of issues) {
    section += `### ${issue.feature.name}\n`;
    section += `**Status:** ❌ Non-Baseline (limited availability)\n\n`;
    section += `${issue.feature.description}\n\n`;
    section += `This feature is not yet widely supported by all browsers.\n`;
    
    if (issue.feature.spec) {
      section += `**Specification:** ${issue.feature.spec[0]}\n`;
    }
    section += `\n`;
  }
  
  return section;
}

/**
 * Generates the new features section of the report
 */
function generateNewFeaturesSection(issues: any[]): string {
  let section = `## ℹ️ Newly Available (${issues.length})\n\n`;
  
  for (const issue of issues) {
    section += `### ${issue.feature.name}\n`;
    section += `**Status:** ✅ Baseline (newly available)\n\n`;
    section += `${issue.feature.description}\n\n`;
    
    if (issue.feature.status.baseline_low_date) {
      section += `**Available since:** ${issue.feature.status.baseline_low_date}\n`;
    }
    section += `This feature is recent. Verify that your audience uses up-to-date browsers.\n\n`;
  }
  
  return section;
}
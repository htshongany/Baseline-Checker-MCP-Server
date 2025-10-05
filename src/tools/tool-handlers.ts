/**
 * Tool handlers for MCP server operations
 */

import { extractWebFeatures } from "../detectors/feature-detector.js";
import { analyzeBaselineStatus } from "../analyzers/baseline-analyzer.js";
import { analyzeBrowserSupport } from "../analyzers/browser-support-analyzer.js";
import { generateReport } from "../reporters/report-generator.js";

import { validateCodeSmart } from "../validators/smart-validator.js";
import { features } from "web-features";

/**
 * Handles the check_baseline tool request
 * @param code - The code to analyze
 * @returns Analysis report
 */
export async function handleCheckBaseline(code: string): Promise<string> {
  try {
    // Check if code seems truncated or incomplete
    if (code.length < 10) {
      return `⚠️ **Warning**: Received very short code snippet (${code.length} characters). For accurate analysis, please provide the complete code including all HTML/CSS/JavaScript content. The tool needs to see the full code to detect all web features properly.\n\nReceived: \`${code}\``;
    }

    // Simplified validation - only for very obvious errors
    const validation = validateCodeSmart(code);

    let report = "";

    // Only report critical syntax errors, skip minor issues
    const criticalErrors = validation.errors.filter(error =>
      error.includes('empty') ||
      error.includes('Incomplete function') ||
      (error.includes('unmatched') && validation.errors.length > 3)
    );

    if (criticalErrors.length > 0) {
      report += `# Code Validation Issues\n\n`;
      report += `⚠️ **Critical syntax errors detected:**\n\n`;

      for (const error of criticalErrors) {
        report += `- ${error}\n`;
      }

      report += `\n**Please fix these issues before analyzing baseline compatibility.**\n\n`;
      report += `---\n\n`;
    }

    // Extract features from code
    const detectedFeatures = extractWebFeatures(code);

    // Analyze baseline status
    const analysis = analyzeBaselineStatus(detectedFeatures);

    // Analyze browser support (for features with < 50% support)
    const browserSupport = analyzeBrowserSupport(detectedFeatures);

    // Generate detailed but structured report
    return generateDetailedReport(
      detectedFeatures,
      analysis,
      browserSupport,
      validation,
      criticalErrors
    );
  } catch (error) {
    throw new Error(`Failed to analyze baseline compatibility: ${error instanceof Error ? error.message : String(error)}`);
  }
}



/**
 * Generates a quality report from quality analysis
 * @param quality - Quality analysis result
 * @returns Formatted quality report
 */
function generateQualityReport(quality: any): string {
  let report = `# Code Quality Analysis\n\n`;
  report += `${quality.summary} (Score: ${quality.score}/100)\n\n`;

  if (quality.issues.length === 0) {
    report += `No quality issues detected! 🎉\n\n`;
    return report;
  }

  // Group issues by type
  const errorIssues = quality.issues.filter((i: any) => i.type === 'error');
  const deprecatedIssues = quality.issues.filter((i: any) => i.type === 'deprecated');
  const warningIssues = quality.issues.filter((i: any) => i.type === 'warning');
  const noteIssues = quality.issues.filter((i: any) => i.type === 'note');

  if (errorIssues.length > 0) {
    report += `## 🚨 Critical Issues (${errorIssues.length})\n\n`;
    for (const issue of errorIssues) {
      report += `- **${issue.message}**\n`;
      if (issue.suggestion) {
        report += `  *Suggestion: ${issue.suggestion}*\n`;
      }
      report += `\n`;
    }
  }

  if (deprecatedIssues.length > 0) {
    report += `## ⚠️ Deprecated Features (${deprecatedIssues.length})\n\n`;
    for (const issue of deprecatedIssues) {
      report += `- **${issue.message}**\n`;
      if (issue.suggestion) {
        report += `  *Modern alternative: ${issue.suggestion}*\n`;
      }
      report += `\n`;
    }
  }

  if (warningIssues.length > 0) {
    report += `## ⚠️ Warnings (${warningIssues.length})\n\n`;
    for (const issue of warningIssues) {
      report += `- **${issue.message}**\n`;
      if (issue.suggestion) {
        report += `  *Recommendation: ${issue.suggestion}*\n`;
      }
      report += `\n`;
    }
  }

  if (noteIssues.length > 0) {
    report += `## ℹ️ Improvements (${noteIssues.length})\n\n`;
    for (const issue of noteIssues) {
      report += `- **${issue.message}**\n`;
      if (issue.suggestion) {
        report += `  *Tip: ${issue.suggestion}*\n`;
      }
      report += `\n`;
    }
  }

  return report;
}
/**

 * Generates a browser support report for low-support features
 * @param browserSupport - Browser support analysis result
 * @returns Formatted browser support report
 */
function generateBrowserSupportReport(browserSupport: any): string {
  let report = `# Browser Support Analysis\n\n`;
  report += `${browserSupport.summary}\n\n`;

  if (browserSupport.lowSupportFeatures.length === 0) {
    return report;
  }

  // Group by support level
  const veryLow = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'very-low');
  const low = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'low');
  const limited = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'limited');

  if (veryLow.length > 0) {
    report += `## 🚨 Very Low Support (< 50%) - ${veryLow.length} feature(s)\n\n`;
    report += `**⚠️ CRITICAL: These features may not work for many users!**\n\n`;

    for (const feature of veryLow) {
      report += `### ${feature.featureName}\n`;
      report += `- **Estimated Support:** ${feature.estimatedSupport}\n`;
      report += `- **Recommendation:** ${feature.recommendation}\n`;

      if (feature.alternatives && feature.alternatives.length > 0) {
        report += `- **Alternatives:** ${feature.alternatives.join(', ')}\n`;
      }
      report += `\n`;
    }
  }

  if (low.length > 0) {
    report += `## ⚠️ Low Support (50-70%) - ${low.length} feature(s)\n\n`;

    for (const feature of low) {
      report += `### ${feature.featureName}\n`;
      report += `- **Estimated Support:** ${feature.estimatedSupport}\n`;
      report += `- **Recommendation:** ${feature.recommendation}\n`;

      if (feature.alternatives && feature.alternatives.length > 0) {
        report += `- **Alternatives:** ${feature.alternatives.join(', ')}\n`;
      }
      report += `\n`;
    }
  }

  if (limited.length > 0) {
    report += `## ℹ️ Limited Support (70-85%) - ${limited.length} feature(s)\n\n`;

    for (const feature of limited) {
      report += `### ${feature.featureName}\n`;
      report += `- **Estimated Support:** ${feature.estimatedSupport}\n`;
      report += `- **Recommendation:** ${feature.recommendation}\n`;

      if (feature.alternatives && feature.alternatives.length > 0) {
        report += `- **Fallback Options:** ${feature.alternatives.join(', ')}\n`;
      }
      report += `\n`;
    }
  }

  report += `## 💡 General Recommendations\n\n`;
  report += `- **Feature Detection:** Use \`@supports\` in CSS or feature detection in JavaScript\n`;
  report += `- **Progressive Enhancement:** Start with basic functionality, enhance with modern features\n`;
  report += `- **Graceful Degradation:** Ensure your site works without these features\n`;
  report += `- **Testing:** Test on multiple browsers and devices\n\n`;

  return report;
}
/**
 * G
enerates a simplified, AI-friendly report
 * @param detectedFeatures - Array of detected feature IDs
 * @param analysis - Analysis result from baseline analyzer
 * @param criticalErrors - Array of critical syntax errors
 * @returns Concise, easy-to-process report
 */
function generateSimplifiedReport(
  detectedFeatures: string[],
  analysis: any,
  criticalErrors: string[]
): string {
  // Start with a clear, concise summary
  let report = `# Baseline Compatibility Analysis\n\n`;

  // Handle critical errors first
  if (criticalErrors.length > 0) {
    report += `❌ **Syntax Errors Found**: ${criticalErrors.length} critical issue(s)\n`;
    report += `Please fix syntax errors before deployment.\n\n`;
  }

  // Main compatibility status
  if (analysis.allBaseline) {
    report += `✅ **Result: BASELINE COMPATIBLE**\n`;
    report += `All ${detectedFeatures.length} detected features are widely supported.\n\n`;
  } else {
    report += `⚠️ **Result: COMPATIBILITY ISSUES**\n`;
    report += `${analysis.issues.length} feature(s) need attention.\n\n`;
  }

  // List detected features concisely
  if (detectedFeatures.length > 0) {
    report += `**Features detected**: `;
    const featureNames = detectedFeatures.map(id => {
      // Get feature name from web-features if available
      try {
        const { features } = require('web-features');
        const feature = features[id];
        return feature?.name || id;
      } catch {
        return id;
      }
    });
    report += featureNames.slice(0, 5).join(', ');
    if (featureNames.length > 5) {
      report += ` and ${featureNames.length - 5} more`;
    }
    report += `\n\n`;
  }

  // Show only critical issues
  const criticalIssues = analysis.issues.filter((issue: any) => issue.severity === 'high');
  if (criticalIssues.length > 0) {
    report += `🚨 **Critical Issues**:\n`;
    for (const issue of criticalIssues.slice(0, 3)) { // Max 3 issues
      report += `- ${issue.feature.name}: Discouraged feature\n`;
    }
    if (criticalIssues.length > 3) {
      report += `- And ${criticalIssues.length - 3} more critical issues\n`;
    }
    report += `\n`;
  }

  // Show non-baseline features
  const nonBaselineIssues = analysis.issues.filter((issue: any) => issue.severity === 'medium');
  if (nonBaselineIssues.length > 0) {
    report += `⚠️ **Non-Baseline Features**:\n`;
    for (const issue of nonBaselineIssues.slice(0, 3)) { // Max 3 issues
      report += `- ${issue.feature.name}: Limited browser support\n`;
    }
    if (nonBaselineIssues.length > 3) {
      report += `- And ${nonBaselineIssues.length - 3} more compatibility issues\n`;
    }
    report += `\n`;
  }

  // Simple recommendation
  if (analysis.allBaseline && criticalErrors.length === 0) {
    report += `✅ **Recommendation**: Code is safe to use in production.`;
  } else if (criticalIssues.length > 0) {
    report += `❌ **Recommendation**: Replace discouraged features before deployment.`;
  } else if (nonBaselineIssues.length > 0) {
    report += `⚠️ **Recommendation**: Consider fallbacks for non-Baseline features.`;
  } else {
    report += `⚠️ **Recommendation**: Fix syntax errors before deployment.`;
  }

  return report;
}/**

 * Generates a compact quality report (AI-friendly)
 * @param quality - Quality analysis result
 * @returns Compact quality report
 */
function generateCompactQualityReport(quality: any): string {
  let report = `# Code Quality (Score: ${quality.score}/100)\n\n`;

  if (quality.issues.length === 0) {
    report += `✅ No quality issues detected!\n`;
    return report;
  }

  // Group and limit issues
  const errorIssues = quality.issues.filter((i: any) => i.type === 'error').slice(0, 2);
  const deprecatedIssues = quality.issues.filter((i: any) => i.type === 'deprecated').slice(0, 3);
  const warningIssues = quality.issues.filter((i: any) => i.type === 'warning').slice(0, 2);

  if (errorIssues.length > 0) {
    report += `🚨 **Critical**: ${errorIssues.map((i: any) => i.message).join(', ')}\n`;
  }

  if (deprecatedIssues.length > 0) {
    report += `⚠️ **Deprecated**: ${deprecatedIssues.map((i: any) => i.message).join(', ')}\n`;
  }

  if (warningIssues.length > 0) {
    report += `⚠️ **Warnings**: ${warningIssues.map((i: any) => i.message).join(', ')}\n`;
  }

  const totalIssues = quality.issues.length;
  const shownIssues = errorIssues.length + deprecatedIssues.length + warningIssues.length;
  if (totalIssues > shownIssues) {
    report += `\n*And ${totalIssues - shownIssues} more issues...*\n`;
  }

  return report;
}

/**
 * Generates a compact browser support report (AI-friendly)
 * @param browserSupport - Browser support analysis result
 * @returns Compact browser support report
 */
function generateCompactBrowserSupportReport(browserSupport: any): string {
  let report = `# Browser Support Warnings\n\n`;
  report += `${browserSupport.summary}\n\n`;

  if (browserSupport.lowSupportFeatures.length === 0) {
    return report;
  }

  // Group by support level and limit details
  const veryLow = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'very-low');
  const low = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'low');
  const limited = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'limited');

  if (veryLow.length > 0) {
    report += `🚨 **Very Low Support**: ${veryLow.map((f: any) => f.featureName).join(', ')}\n`;
  }

  if (low.length > 0) {
    report += `⚠️ **Low Support**: ${low.map((f: any) => f.featureName).join(', ')}\n`;
  }

  if (limited.length > 0) {
    report += `ℹ️ **Limited Support**: ${limited.map((f: any) => f.featureName).join(', ')}\n`;
  }

  report += `\n💡 **Recommendation**: Use feature detection and provide fallbacks\n`;

  return report;
}/*
*
 * Generates a perfectly structured report for AI processing
 * Clear sections, consistent formatting, easy to parse
 */
function generateStructuredReport(
  detectedFeatures: string[],
  analysis: any,
  browserSupport: any,
  validation: any,
  criticalErrors: string[]
): string {
  let report = '';

  // ===== SECTION 1: EXECUTIVE SUMMARY =====
  report += `# BASELINE COMPATIBILITY ANALYSIS\n\n`;

  // Clear status indicator
  if (criticalErrors.length > 0) {
    report += `🚨 **STATUS: SYNTAX ERRORS DETECTED**\n`;
    report += `❌ ${criticalErrors.length} critical syntax error(s) must be fixed\n\n`;
  } else if (analysis.allBaseline) {
    report += `✅ **STATUS: FULLY COMPATIBLE**\n`;
    report += `✅ All detected features are Baseline (widely supported)\n\n`;
  } else {
    report += `⚠️ **STATUS: COMPATIBILITY ISSUES**\n`;
    report += `⚠️ ${analysis.issues.length} feature(s) need attention\n\n`;
  }

  // ===== SECTION 2: DETECTED FEATURES =====
  if (detectedFeatures.length > 0) {
    report += `## DETECTED FEATURES (${detectedFeatures.length})\n\n`;

    // Get feature names and group by status
    const baselineFeatures: string[] = [];
    const nonBaselineFeatures: string[] = [];
    const discouragedFeatures: string[] = [];

    for (const featureId of detectedFeatures) {
      const feature = features[featureId];
      if (feature?.kind === 'feature') {
        const featureName = feature.name || featureId;

        if (feature.discouraged) {
          discouragedFeatures.push(featureName);
        } else if (feature.status.baseline === false) {
          nonBaselineFeatures.push(featureName);
        } else {
          baselineFeatures.push(featureName);
        }
      }
    }

    // Show features by category
    if (baselineFeatures.length > 0) {
      report += `✅ **Baseline Features**: ${baselineFeatures.join(', ')}\n\n`;
    }

    if (nonBaselineFeatures.length > 0) {
      report += `⚠️ **Non-Baseline Features**: ${nonBaselineFeatures.join(', ')}\n\n`;
    }

    if (discouragedFeatures.length > 0) {
      report += `🚨 **Discouraged Features**: ${discouragedFeatures.join(', ')}\n\n`;
    }
  } else {
    report += `## DETECTED FEATURES\n\n`;
    report += `ℹ️ No specific web features detected in the code\n\n`;
  }

  // ===== SECTION 3: ISSUES & RECOMMENDATIONS =====
  if (criticalErrors.length > 0) {
    report += `## CRITICAL SYNTAX ERRORS\n\n`;
    for (let i = 0; i < Math.min(criticalErrors.length, 3); i++) {
      report += `${i + 1}. ${criticalErrors[i]}\n`;
    }
    if (criticalErrors.length > 3) {
      report += `... and ${criticalErrors.length - 3} more errors\n`;
    }
    report += `\n**ACTION REQUIRED**: Fix syntax errors before deployment\n\n`;
  }

  // Show compatibility issues
  const highIssues = analysis.issues.filter((issue: any) => issue.severity === 'high');
  const mediumIssues = analysis.issues.filter((issue: any) => issue.severity === 'medium');
  const lowIssues = analysis.issues.filter((issue: any) => issue.severity === 'low');

  if (highIssues.length > 0) {
    report += `## CRITICAL COMPATIBILITY ISSUES\n\n`;
    for (const issue of highIssues.slice(0, 3)) {
      report += `🚨 **${issue.feature.name}**: Discouraged feature - should be replaced\n`;
    }
    if (highIssues.length > 3) {
      report += `... and ${highIssues.length - 3} more critical issues\n`;
    }
    report += `\n`;
  }

  if (mediumIssues.length > 0) {
    report += `## NON-BASELINE FEATURES\n\n`;
    for (const issue of mediumIssues.slice(0, 3)) {
      report += `⚠️ **${issue.feature.name}**: Limited browser support - consider fallbacks\n`;
    }
    if (mediumIssues.length > 3) {
      report += `... and ${mediumIssues.length - 3} more compatibility issues\n`;
    }
    report += `\n`;
  }

  if (lowIssues.length > 0) {
    report += `## NEWLY BASELINE FEATURES\n\n`;
    for (const issue of lowIssues.slice(0, 3)) {
      report += `ℹ️ **${issue.feature.name}**: Recently baseline - verify target browsers\n`;
    }
    if (lowIssues.length > 3) {
      report += `... and ${lowIssues.length - 3} more recent features\n`;
    }
    report += `\n`;
  }

  // ===== SECTION 4: BROWSER SUPPORT WARNINGS =====
  if (browserSupport.hasLowSupport) {
    report += `## BROWSER SUPPORT WARNINGS\n\n`;

    const veryLow = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'very-low');
    const low = browserSupport.lowSupportFeatures.filter((f: any) => f.supportLevel === 'low');

    if (veryLow.length > 0) {
      report += `🚨 **Very Low Support (<50%)**: ${veryLow.map((f: any) => f.featureName).slice(0, 3).join(', ')}\n`;
    }

    if (low.length > 0) {
      report += `⚠️ **Low Support (50-70%)**: ${low.map((f: any) => f.featureName).slice(0, 3).join(', ')}\n`;
    }

    report += `\n`;
  }

  // ===== SECTION 5: CODE QUALITY (if significant issues) =====
  if (validation.quality && validation.quality.score < 80) {
    report += `## CODE QUALITY ISSUES\n\n`;
    report += `📊 **Quality Score**: ${validation.quality.score}/100\n\n`;

    const criticalQuality = validation.quality.issues.filter((i: any) => i.type === 'error');
    const deprecated = validation.quality.issues.filter((i: any) => i.type === 'deprecated');

    if (criticalQuality.length > 0) {
      report += `🚨 **Critical**: ${criticalQuality.slice(0, 2).map((i: any) => i.message).join(', ')}\n`;
    }

    if (deprecated.length > 0) {
      report += `⚠️ **Deprecated**: ${deprecated.slice(0, 2).map((i: any) => i.message).join(', ')}\n`;
    }

    report += `\n`;
  }

  // ===== SECTION 6: FINAL RECOMMENDATION =====
  report += `## RECOMMENDATION\n\n`;

  if (criticalErrors.length > 0) {
    report += `❌ **DO NOT DEPLOY**: Fix syntax errors first\n`;
  } else if (highIssues.length > 0) {
    report += `❌ **NEEDS CHANGES**: Replace discouraged features before deployment\n`;
  } else if (mediumIssues.length > 0) {
    report += `⚠️ **USE WITH CAUTION**: Provide fallbacks for non-Baseline features\n`;
  } else if (browserSupport.hasLowSupport) {
    report += `⚠️ **TEST THOROUGHLY**: Some features have limited browser support\n`;
  } else {
    report += `✅ **READY FOR PRODUCTION**: All features are widely supported\n`;
  }

  return report;
}/*
*
 * Generates ultra-concise report - just the essential info
 */
function generateConciseReport(
  detectedFeatures: string[],
  analysis: any,
  browserSupport: any,
  criticalErrors: string[]
): string {
  // Calculate compatibility percentage
  const totalFeatures = detectedFeatures.length;
  const baselineFeatures = totalFeatures - analysis.issues.length;
  const compatibilityPercentage = totalFeatures > 0 ? Math.round((baselineFeatures / totalFeatures) * 100) : 100;

  let report = '';

  // Status with percentage
  if (criticalErrors.length > 0) {
    report += `❌ **SYNTAX ERRORS** (${criticalErrors.length} errors)\n`;
  } else if (analysis.allBaseline) {
    report += `✅ **100% BASELINE COMPATIBLE**\n`;
  } else {
    report += `⚠️ **${compatibilityPercentage}% BASELINE COMPATIBLE**\n`;
  }

  // Critical issues only
  const highIssues = analysis.issues.filter((issue: any) => issue.severity === 'high');
  const mediumIssues = analysis.issues.filter((issue: any) => issue.severity === 'medium');

  if (highIssues.length > 0) {
    report += `🚨 **${highIssues.length} DISCOURAGED**: ${highIssues.map((i: any) => i.feature.name).join(', ')}\n`;
  }

  if (mediumIssues.length > 0) {
    report += `⚠️ **${mediumIssues.length} NON-BASELINE**: ${mediumIssues.map((i: any) => i.feature.name).join(', ')}\n`;
  }

  // Browser support warnings (very low only)
  const veryLowSupport = browserSupport.lowSupportFeatures?.filter((f: any) => f.supportLevel === 'very-low') || [];
  if (veryLowSupport.length > 0) {
    report += `🚨 **${veryLowSupport.length} VERY LOW SUPPORT**: ${veryLowSupport.map((f: any) => f.featureName).join(', ')}\n`;
  }

  // Final recommendation
  if (criticalErrors.length > 0) {
    report += `\n❌ Fix syntax errors`;
  } else if (highIssues.length > 0) {
    report += `\n❌ Replace discouraged features`;
  } else if (mediumIssues.length > 0 || veryLowSupport.length > 0) {
    report += `\n⚠️ Add fallbacks for compatibility`;
  } else {
    report += `\n✅ Ready for production`;
  }

  return report;
}/**
 *
 Handles automatic code retrieval and analysis
 * @param source - Source of code: 'selection', 'active_file', or 'clipboard'
 * @returns Analysis report
 */
export async function handleCheckBaselineFromSelection(source: string): Promise<string> {
  try {
    let code = '';

    // For now, return instructions for manual implementation
    // This would need integration with the specific IDE/editor
    switch (source) {
      case 'selection':
        return `🔧 **FEATURE NOT YET IMPLEMENTED**\n\nAutomatic selection retrieval requires IDE integration.\n\n**Workaround**: Copy your selected code and use the regular \`check_baseline\` tool.\n\n**Future**: This will automatically analyze your selected code without manual copying.`;

      case 'active_file':
        return `🔧 **FEATURE NOT YET IMPLEMENTED**\n\nAutomatic file retrieval requires IDE integration.\n\n**Workaround**: Copy your file content and use the regular \`check_baseline\` tool.\n\n**Future**: This will automatically analyze your active file without manual copying.`;

      case 'clipboard':
        return `🔧 **FEATURE NOT YET IMPLEMENTED**\n\nAutomatic clipboard retrieval requires system integration.\n\n**Workaround**: Paste your code directly into the \`check_baseline\` tool.\n\n**Future**: This will automatically analyze clipboard content.`;

      default:
        return `❌ **INVALID SOURCE**: Use 'selection', 'active_file', or 'clipboard'`;
    }
  } catch (error) {
    throw new Error(`Failed to retrieve code from ${source}: ${error instanceof Error ? error.message : String(error)}`);
  }
}/**

 * Generates detailed but well-structured report
 */
function generateDetailedReport(
  detectedFeatures: string[],
  analysis: any,
  browserSupport: any,
  validation: any,
  criticalErrors: string[]
): string {
  let report = '';

  // ===== COMPATIBILITY STATUS =====
  const totalFeatures = detectedFeatures.length;
  const baselineFeatures = totalFeatures - analysis.issues.length;
  const compatibilityPercentage = totalFeatures > 0 ? Math.round((baselineFeatures / totalFeatures) * 100) : 100;

  if (criticalErrors.length > 0) {
    report += `❌ **SYNTAX ERRORS DETECTED**\n`;
    report += `${criticalErrors.length} critical syntax error(s) must be fixed\n\n`;
  } else if (analysis.allBaseline) {
    report += `✅ **100% BASELINE COMPATIBLE**\n`;
    report += `All ${totalFeatures} detected features are widely supported\n\n`;
  } else {
    report += `⚠️ **${compatibilityPercentage}% BASELINE COMPATIBLE**\n`;
    report += `${analysis.issues.length} of ${totalFeatures} features need attention\n\n`;
  }

  // ===== DETECTED FEATURES =====
  if (detectedFeatures.length > 0) {
    report += `## DETECTED FEATURES (${detectedFeatures.length})\n\n`;

    // Group features by status
    const baselineFeatures: string[] = [];
    const nonBaselineFeatures: string[] = [];
    const discouragedFeatures: string[] = [];
    const newlyBaselineFeatures: string[] = [];

    for (const featureId of detectedFeatures) {
      const feature = features[featureId];
      if (feature?.kind === 'feature') {
        const featureName = feature.name || featureId;

        if (feature.discouraged) {
          discouragedFeatures.push(featureName);
        } else if (feature.status.baseline === false) {
          nonBaselineFeatures.push(featureName);
        } else if (feature.status.baseline === 'low') {
          newlyBaselineFeatures.push(featureName);
        } else {
          baselineFeatures.push(featureName);
        }
      }
    }

    // Show features by category with details
    if (baselineFeatures.length > 0) {
      report += `✅ **Baseline (${baselineFeatures.length})**: ${baselineFeatures.join(', ')}\n`;
    }

    if (newlyBaselineFeatures.length > 0) {
      report += `🆕 **Newly Baseline (${newlyBaselineFeatures.length})**: ${newlyBaselineFeatures.join(', ')}\n`;
    }

    if (nonBaselineFeatures.length > 0) {
      report += `⚠️ **Non-Baseline (${nonBaselineFeatures.length})**: ${nonBaselineFeatures.join(', ')}\n`;
    }

    if (discouragedFeatures.length > 0) {
      report += `🚨 **Discouraged (${discouragedFeatures.length})**: ${discouragedFeatures.join(', ')}\n`;
    }

    report += `\n`;
  } else {
    report += `## DETECTED FEATURES\n\n`;
    report += `ℹ️ No specific web features detected in the code\n\n`;
  }

  // ===== COMPATIBILITY ISSUES =====
  const highIssues = analysis.issues.filter((issue: any) => issue.severity === 'high');
  const mediumIssues = analysis.issues.filter((issue: any) => issue.severity === 'medium');
  const lowIssues = analysis.issues.filter((issue: any) => issue.severity === 'low');

  if (highIssues.length > 0 || mediumIssues.length > 0 || lowIssues.length > 0) {
    report += `## COMPATIBILITY ISSUES\n\n`;

    if (highIssues.length > 0) {
      report += `🚨 **CRITICAL (${highIssues.length})**: Must be replaced\n`;
      for (const issue of highIssues) {
        report += `   • ${issue.feature.name}: Discouraged feature\n`;
      }
      report += `\n`;
    }

    if (mediumIssues.length > 0) {
      report += `⚠️ **NON-BASELINE (${mediumIssues.length})**: Limited browser support\n`;
      for (const issue of mediumIssues) {
        report += `   • ${issue.feature.name}: Not widely supported\n`;
      }
      report += `\n`;
    }

    if (lowIssues.length > 0) {
      report += `🆕 **NEWLY BASELINE (${lowIssues.length})**: Recently available\n`;
      for (const issue of lowIssues) {
        report += `   • ${issue.feature.name}: Recently became baseline\n`;
      }
      report += `\n`;
    }
  }

  // ===== BROWSER SUPPORT WARNINGS =====
  const veryLowSupport = browserSupport.lowSupportFeatures?.filter((f: any) => f.supportLevel === 'very-low') || [];
  const lowSupport = browserSupport.lowSupportFeatures?.filter((f: any) => f.supportLevel === 'low') || [];

  if (veryLowSupport.length > 0 || lowSupport.length > 0) {
    report += `## BROWSER SUPPORT WARNINGS\n\n`;

    if (veryLowSupport.length > 0) {
      report += `🚨 **VERY LOW SUPPORT (<50%)**:\n`;
      for (const feature of veryLowSupport) {
        report += `   • ${feature.featureName}: ${feature.estimatedSupport}\n`;
      }
      report += `\n`;
    }

    if (lowSupport.length > 0) {
      report += `⚠️ **LOW SUPPORT (50-70%)**:\n`;
      for (const feature of lowSupport) {
        report += `   • ${feature.featureName}: ${feature.estimatedSupport}\n`;
      }
      report += `\n`;
    }
  }

  // ===== SYNTAX ERRORS =====
  if (criticalErrors.length > 0) {
    report += `## SYNTAX ERRORS\n\n`;
    for (let i = 0; i < Math.min(criticalErrors.length, 5); i++) {
      report += `${i + 1}. ${criticalErrors[i]}\n`;
    }
    if (criticalErrors.length > 5) {
      report += `... and ${criticalErrors.length - 5} more errors\n`;
    }
    report += `\n`;
  }

  // ===== SPECIFIC RECOMMENDATIONS =====
  report += `## RECOMMENDATIONS\n\n`;

  if (criticalErrors.length > 0) {
    report += `❌ **DO NOT DEPLOY**: Fix syntax errors first\n`;
    for (let i = 0; i < Math.min(criticalErrors.length, 3); i++) {
      report += `   • ${criticalErrors[i]}\n`;
    }
    report += `\n`;
  }

  if (highIssues.length > 0) {
    report += `🚨 **REPLACE DISCOURAGED FEATURES**:\n`;
    for (const issue of highIssues) {
      const alternatives = getQuickAlternatives(issue.featureId || '');
      report += `   • Replace **${issue.feature.name}** → ${alternatives}\n`;
    }
    report += `\n`;
  }

  if (mediumIssues.length > 0) {
    report += `⚠️ **ADD FALLBACKS FOR NON-BASELINE FEATURES**:\n`;
    for (const issue of mediumIssues) {
      const fallback = getQuickFallback(issue.featureId || '');
      report += `   • **${issue.feature.name}**: ${fallback}\n`;
    }
    report += `\n`;
  }

  if (veryLowSupport.length > 0) {
    report += `🚨 **CRITICAL BROWSER SUPPORT ISSUES**:\n`;
    for (const feature of veryLowSupport.slice(0, 3)) {
      report += `   • **${feature.featureName}**: Use feature detection or avoid\n`;
    }
    report += `\n`;
  }

  if (lowIssues.length > 0) {
    report += `ℹ️ **VERIFY NEWLY BASELINE FEATURES**:\n`;
    for (const issue of lowIssues) {
      report += `   • **${issue.feature.name}**: Test on older browsers (Safari, older Chrome)\n`;
    }
    report += `\n`;
  }

  // Final status
  if (criticalErrors.length > 0 || highIssues.length > 0) {
    report += `❌ **STATUS**: Not ready for production\n`;
  } else if (mediumIssues.length > 0 || veryLowSupport.length > 0) {
    report += `⚠️ **STATUS**: Use with caution - add fallbacks\n`;
  } else if (lowIssues.length > 0) {
    report += `ℹ️ **STATUS**: Ready for production - verify target browsers\n`;
  } else {
    report += `✅ **STATUS**: Ready for production\n`;
  }

  return report;
}/**
 
* Get quick alternatives for discouraged features
 */
function getQuickAlternatives(featureId: string): string {
  const alternatives: { [key: string]: string } = {
    'document-write': 'Use DOM manipulation (createElement, appendChild)',
    'execcommand': 'Use Clipboard API or contenteditable',
    'marquee': 'Use CSS animations (@keyframes)',
    'font': 'Use CSS (color, font-family, font-size)',
    'center': 'Use CSS (text-align: center, flexbox)',
    'blink': 'Use CSS animations for blinking effects',
    'big': 'Use CSS font-size property',
    'small': 'Use CSS font-size property',
    'tt': 'Use CSS font-family: monospace',
    'strike': 'Use CSS text-decoration: line-through',
    'filter': 'Use modern CSS filters or remove',
    'app-cache': 'Use Service Workers',
    'web-sql': 'Use IndexedDB',
    'mutation-events': 'Use MutationObserver'
  };
  
  return alternatives[featureId] || 'Search for modern alternatives';
}

/**
 * Get quick fallbacks for non-baseline features
 */
function getQuickFallback(featureId: string): string {
  const fallbacks: { [key: string]: string } = {
    'anchor-positioning': 'Use absolute positioning with JavaScript',
    'ambient-light': 'Provide manual theme toggle',
    'accelerometer': 'Use DeviceOrientationEvent or manual controls',
    'backdrop-filter': 'Use solid backgrounds or pre-blurred images',
    'view-transitions': 'Use CSS transitions or JavaScript animations',
    'popover': 'Use modal dialogs with JavaScript',
    'dialog': 'Use div with role="dialog" and JavaScript',
    'web-share': 'Provide copy-to-clipboard functionality',
    'file-system-access': 'Use file input elements',
    'web-locks': 'Use application-level locking',
    'broadcast-channel': 'Use localStorage events or WebSockets',
    'payment-request': 'Use traditional payment forms',
    'web-bluetooth': 'Provide alternative connection methods',
    'web-usb': 'Use web-based alternatives',
    'screen-wake-lock': 'Provide user instructions',
    'battery-status': 'Remove battery-dependent features',
    'device-memory': 'Use conservative memory assumptions',
    'network-information': 'Use timeout-based detection'
  };
  
  return fallbacks[featureId] || 'Use feature detection and provide fallback';
}
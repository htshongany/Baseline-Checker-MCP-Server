/**
 * Browser support analyzer for detecting low-support features
 */

import { features } from "web-features";
import { BaselineFeature } from "../types/baseline.js";

export interface BrowserSupportIssue {
  featureId: string;
  featureName: string;
  supportLevel: 'very-low' | 'low' | 'limited';
  estimatedSupport: string;
  recommendation: string;
  alternatives?: string[];
}

export interface BrowserSupportResult {
  lowSupportFeatures: BrowserSupportIssue[];
  hasLowSupport: boolean;
  summary: string;
}

/**
 * Analyzes browser support for detected features
 * @param detectedFeatures - Array of detected feature IDs
 * @returns Browser support analysis
 */
export function analyzeBrowserSupport(detectedFeatures: string[]): BrowserSupportResult {
  const lowSupportFeatures: BrowserSupportIssue[] = [];
  
  for (const featureId of detectedFeatures) {
    const feature = features[featureId];
    if (feature?.kind !== "feature") continue;
    
    const baselineFeature = feature as BaselineFeature;
    const supportIssue = evaluateFeatureSupport(featureId, baselineFeature);
    
    if (supportIssue) {
      lowSupportFeatures.push(supportIssue);
    }
  }
  
  const hasLowSupport = lowSupportFeatures.length > 0;
  const summary = generateSupportSummary(lowSupportFeatures);
  
  return {
    lowSupportFeatures,
    hasLowSupport,
    summary
  };
}

/**
 * Evaluates support level for a specific feature
 */
function evaluateFeatureSupport(featureId: string, feature: BaselineFeature): BrowserSupportIssue | null {
  // Features that are explicitly not baseline
  if (feature.status.baseline === false) {
    return {
      featureId,
      featureName: feature.name,
      supportLevel: 'very-low',
      estimatedSupport: '< 50%',
      recommendation: 'Avoid using this feature or provide fallbacks',
      alternatives: getKnownAlternatives(featureId)
    };
  }
  
  // Features that are newly baseline (might have limited support in older browsers)
  if (feature.status.baseline === "low") {
    const isRecent = isRecentBaseline(feature.status.baseline_low_date);
    if (isRecent) {
      return {
        featureId,
        featureName: feature.name,
        supportLevel: 'limited',
        estimatedSupport: '70-85%',
        recommendation: 'Use with caution - provide fallbacks for older browsers',
        alternatives: getKnownAlternatives(featureId)
      };
    }
  }
  
  // Check for known problematic features
  const knownIssue = checkKnownProblematicFeatures(featureId);
  if (knownIssue) {
    return knownIssue;
  }
  
  return null;
}

/**
 * Checks if a baseline date is recent (within last 2 years)
 */
function isRecentBaseline(dateString?: string): boolean {
  if (!dateString) return false;
  
  const baselineDate = new Date(dateString);
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);
  
  return baselineDate > twoYearsAgo;
}

/**
 * Known problematic features that might have support issues
 * Using REAL feature IDs from web-features database
 */
function checkKnownProblematicFeatures(featureId: string): BrowserSupportIssue | null {
  const problematicFeatures: { [key: string]: BrowserSupportIssue } = {
    // Real features that are not baseline (false)
    'anchor-positioning': {
      featureId: 'anchor-positioning',
      featureName: 'CSS Anchor Positioning',
      supportLevel: 'very-low',
      estimatedSupport: '< 40%',
      recommendation: 'Very new feature - use only with fallbacks',
      alternatives: ['Absolute positioning', 'JavaScript positioning']
    },
    
    'accelerometer': {
      featureId: 'accelerometer',
      featureName: 'Accelerometer API',
      supportLevel: 'very-low',
      estimatedSupport: '< 30%',
      recommendation: 'Limited mobile API - provide fallbacks',
      alternatives: ['DeviceOrientationEvent', 'Feature detection']
    },
    
    'ambient-light': {
      featureId: 'ambient-light',
      featureName: 'Ambient Light Sensor',
      supportLevel: 'very-low',
      estimatedSupport: '< 20%',
      recommendation: 'Experimental API - use only for progressive enhancement',
      alternatives: ['Manual brightness controls', 'CSS media queries']
    },
    
    'app-file-handlers': {
      featureId: 'app-file-handlers',
      featureName: 'File Handlers API',
      supportLevel: 'very-low',
      estimatedSupport: '< 25%',
      recommendation: 'PWA-specific feature with limited support',
      alternatives: ['File input elements', 'Drag and drop API']
    },
    
    // Newly baseline features that might need attention
    'animation-composition': {
      featureId: 'animation-composition',
      featureName: 'CSS Animation Composition',
      supportLevel: 'limited',
      estimatedSupport: '75%',
      recommendation: 'Recently baseline - test in older browsers',
      alternatives: ['Traditional CSS animations', 'JavaScript animations']
    },
    
    'async-clipboard': {
      featureId: 'async-clipboard',
      featureName: 'Async Clipboard API',
      supportLevel: 'limited',
      estimatedSupport: '80%',
      recommendation: 'Modern API - provide fallback for older browsers',
      alternatives: ['document.execCommand', 'Manual copy instructions']
    }
  };
  
  return problematicFeatures[featureId] || null;
}

/**
 * Gets known alternatives for a feature
 */
function getKnownAlternatives(featureId: string): string[] {
  const alternatives: { [key: string]: string[] } = {
    'anchor-positioning': ['Absolute positioning with JavaScript', 'CSS transforms'],
    'accelerometer': ['DeviceOrientationEvent', 'Manual controls'],
    'ambient-light': ['CSS media queries (prefers-color-scheme)', 'Manual theme toggle'],
    'app-file-handlers': ['File input elements', 'Drag and drop API'],
    'animation-composition': ['Traditional CSS keyframes', 'JavaScript animations'],
    'async-clipboard': ['document.execCommand (deprecated but supported)', 'Manual copy instructions'],
    'backdrop-filter': ['Solid backgrounds', 'Image-based blur effects'],
    'css-logical-properties': ['Traditional directional properties (left, right, top, bottom)']
  };
  
  return alternatives[featureId] || [];
}

/**
 * Generates summary for browser support analysis
 */
function generateSupportSummary(issues: BrowserSupportIssue[]): string {
  if (issues.length === 0) {
    return "✅ All detected features have good browser support";
  }
  
  const veryLow = issues.filter(i => i.supportLevel === 'very-low').length;
  const low = issues.filter(i => i.supportLevel === 'low').length;
  const limited = issues.filter(i => i.supportLevel === 'limited').length;
  
  let summary = "⚠️ Browser support concerns detected: ";
  const parts = [];
  
  if (veryLow > 0) parts.push(`${veryLow} very low support`);
  if (low > 0) parts.push(`${low} low support`);
  if (limited > 0) parts.push(`${limited} limited support`);
  
  return summary + parts.join(", ");
}
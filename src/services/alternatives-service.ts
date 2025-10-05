/**
 * Service for suggesting baseline alternatives to non-baseline features
 */

import { features } from "web-features";
import { BaselineFeature } from "../types/baseline.js";

/**
 * Suggests baseline alternatives for a given feature
 * @param featureId - The feature ID to find alternatives for
 * @returns Formatted markdown response with alternatives
 */
export function suggestBaselineAlternatives(featureId: string): string {
  const feature = features[featureId];
  
  if (!feature || feature.kind !== "feature") {
    return `The feature "${featureId}" does not exist in web-features database.`;
  }

  const f = feature as BaselineFeature;
  let response = `# Alternatives for: ${f.name}\n\n`;

  if (f.discouraged?.alternatives) {
    response += `## Recommended Alternatives:\n\n`;
    
    for (const altId of f.discouraged.alternatives) {
      const alt = features[altId];
      if (alt?.kind === "feature") {
        const altFeature = alt as BaselineFeature;
        const status = getFeatureStatus(altFeature);
        
        response += `### ${altFeature.name} (${status})\n`;
        response += `${altFeature.description}\n\n`;
      }
    }
  } else {
    // Provide manual alternatives for common non-baseline features
    const manualAlternatives = getManualAlternatives(featureId);
    if (manualAlternatives.length > 0) {
      response += `## Suggested Alternatives:\n\n`;
      for (const alt of manualAlternatives) {
        response += `- **${alt.name}**: ${alt.description}\n`;
      }
      response += `\n`;
    } else {
      response += `No specific alternatives are documented for this feature.\n\n`;
    }
    
    response += `## General Recommendations:\n\n`;
    response += `- **Feature Detection**: Use \`@supports\` in CSS or JavaScript feature detection\n`;
    response += `- **Progressive Enhancement**: Start with basic functionality, enhance with modern features\n`;
    response += `- **Polyfills**: Check if polyfills are available on polyfill.io\n`;
    response += `- **Graceful Degradation**: Ensure your site works without this feature\n`;
  }

  return response;
}

/**
 * Gets a human-readable status for a feature
 * @param feature - The baseline feature
 * @returns Status string
 */
function getFeatureStatus(feature: BaselineFeature): string {
  if (feature.status.baseline === "high") {
    return "✅ Widely available";
  } else if (feature.status.baseline === "low") {
    return "✅ Newly available";
  } else {
    return "❌ Limited";
  }
}

/**
 * Gets all available features that are baseline
 * @returns Array of baseline feature IDs
 */
export function getBaselineFeatures(): string[] {
  const baselineFeatures: string[] = [];
  
  for (const [featureId, feature] of Object.entries(features)) {
    if (feature.kind !== "feature") continue;
    
    const f = feature as BaselineFeature;
    if (f.status.baseline === "high" || f.status.baseline === "low") {
      baselineFeatures.push(featureId);
    }
  }
  
  return baselineFeatures;
}
/**
 *
 Manual alternatives for common non-baseline features
 */
function getManualAlternatives(featureId: string): Array<{name: string, description: string}> {
  const alternatives: { [key: string]: Array<{name: string, description: string}> } = {
    'anchor-positioning': [
      { name: 'Absolute Positioning', description: 'Use position: absolute with JavaScript calculations' },
      { name: 'CSS Transforms', description: 'Use transform: translate() for positioning' }
    ],
    'accelerometer': [
      { name: 'DeviceOrientationEvent', description: 'Use deviceorientation event for motion detection' },
      { name: 'Manual Controls', description: 'Provide manual controls as fallback' }
    ],
    'ambient-light': [
      { name: 'CSS Media Queries', description: 'Use prefers-color-scheme for light/dark detection' },
      { name: 'Manual Theme Toggle', description: 'Let users choose their preferred theme' }
    ],
    'backdrop-filter': [
      { name: 'Solid Backgrounds', description: 'Use solid colors instead of blur effects' },
      { name: 'Image-based Blur', description: 'Pre-blur background images' }
    ],
    'css-logical-properties': [
      { name: 'Directional Properties', description: 'Use left/right/top/bottom instead of inline/block' }
    ]
  };
  
  return alternatives[featureId] || [];
}
/**
 * Utility to explore available features in web-features database
 */

import { features } from "web-features";
import { BaselineFeature } from "../types/baseline.js";

/**
 * Lists all available features in the web-features database
 */
export function listAllFeatures(): Array<{ id: string, feature: BaselineFeature }> {
  const featureList: Array<{ id: string, feature: BaselineFeature }> = [];

  for (const [featureId, feature] of Object.entries(features)) {
    if (feature.kind !== "feature") continue;

    const f = feature as BaselineFeature;
    featureList.push({
      id: featureId,
      feature: {
        name: f.name,
        status: f.status,
        description: f.description || '',
        spec: f.spec || []
      }
    });
  }

  return featureList;
}

/**
 * Finds features that are not baseline (false)
 */
export function findNonBaselineFeatures(): string[] {
  const nonBaseline: string[] = [];

  for (const [featureId, feature] of Object.entries(features)) {
    if (feature.kind !== "feature") continue;

    const f = feature as BaselineFeature;
    if (f.status.baseline === false) {
      nonBaseline.push(featureId);
    }
  }

  return nonBaseline;
}

/**
 * Finds features that are newly baseline (low)
 */
export function findNewlyBaselineFeatures(): string[] {
  const newlyBaseline: string[] = [];

  for (const [featureId, feature] of Object.entries(features)) {
    if (feature.kind !== "feature") continue;

    const f = feature as BaselineFeature;
    if (f.status.baseline === "low") {
      newlyBaseline.push(featureId);
    }
  }

  return newlyBaseline;
}
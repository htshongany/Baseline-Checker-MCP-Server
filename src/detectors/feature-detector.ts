/**
 * Feature detection module for identifying web features in code
 */

import { features } from "web-features";
import { DetectionPattern } from "../types/baseline.js";

/**
 * Patterns for detecting web features in code
 */
const API_PATTERNS: DetectionPattern = {
  // === BASELINE FEATURES ===
  "fetch": [/fetch\(/i, /new\s+Request/i],
  "promises": [/new\s+Promise/i, /\.then\(/i, /\.catch\(/i],
  "async-await": [/async\s+function/i, /await\s+/i],
  "arrow-functions": [/=>\s*{/i, /=>\s*\(/i],
  "const-let": [/\bconst\s+/i, /\blet\s+/i],
  "template-literals": [/`.*\${/i],
  "destructuring": [/const\s*{.*}\s*=/i, /const\s*\[.*\]\s*=/i],
  "spread-operator": [/\.\.\.[\w]+/i],
  "classes": [/class\s+\w+/i],
  "modules": [/import\s+.*from/i, /export\s+(default|const|class)/i],
  "css-grid": [/display:\s*grid/i, /grid-template/i],
  "flexbox": [/display:\s*flex/i, /flex-direction/i],
  "intersection-observer": [/new\s+IntersectionObserver/i],
  "css-variables": [/var\(--/i, /--[\w-]+:/i],
  "viewport-units": [/\d+(vh|vw|vmin|vmax)/i],
  
  // === NEWLY BASELINE FEATURES ===
  "container-queries": [/container-type/i, /@container/i, /containerType/i],
  "optional-chaining": [/\?\./],
  "nullish-coalescing": [/\?\?/],
  
  // === NON-BASELINE FEATURES ===
  "anchor-positioning": [/anchor-name/i, /anchorName/i, /position-anchor/i, /anchor\(/i],
  "ambient-light": [/new\s+AmbientLightSensor/i, /AmbientLightSensor/i],
  "accelerometer": [/new\s+Accelerometer/i, /Accelerometer\(/i],
  "gyroscope": [/new\s+Gyroscope/i, /Gyroscope\(/i],
  "magnetometer": [/new\s+Magnetometer/i, /Magnetometer\(/i],
  "backdrop-filter": [/backdrop-filter/i, /backdropFilter/i],
  "css-nesting": [/&\s*{/i, /&\s*\w/i],
  "view-transitions": [/startViewTransition/i, /view-transition/i],
  "popover": [/popover/i, /popovertarget/i, /showPopover/i, /hidePopover/i],
  "dialog": [/<dialog/i, /showModal\(/i, /\.close\(\)/i],
  "web-share": [/navigator\.share/i, /navigator\.canShare/i],
  "file-system-access": [/showOpenFilePicker/i, /showSaveFilePicker/i, /showDirectoryPicker/i],
  "web-locks": [/navigator\.locks/i, /LockManager/i],
  "broadcast-channel": [/new\s+BroadcastChannel/i],
  "payment-request": [/new\s+PaymentRequest/i],
  "web-bluetooth": [/navigator\.bluetooth/i],
  "web-usb": [/navigator\.usb/i],
  "web-serial": [/navigator\.serial/i],
  "web-hid": [/navigator\.hid/i],
  "screen-wake-lock": [/navigator\.wakeLock/i],
  "battery-status": [/navigator\.getBattery/i],
  "device-memory": [/navigator\.deviceMemory/i],
  "network-information": [/navigator\.connection/i],
  
  // === DISCOURAGED/DEPRECATED FEATURES ===
  "document-write": [/document\.write/i],
  "execcommand": [/document\.execCommand/i],
  "app-cache": [/applicationCache/i, /manifest\s*=/i],
  "web-sql": [/openDatabase/i, /webkitRequestFileSystem/i],
  "mutation-events": [/DOMSubtreeModified/i, /DOMNodeInserted/i],
  "synchronous-xhr": [/XMLHttpRequest.*false\)/i],
  // Deprecated HTML elements
  "marquee": [/<marquee/i],
  "font": [/<font/i],
  "center": [/<center/i],
  "blink": [/<blink/i],
  "big": [/<big/i],
  "small": [/<small/i],
  "tt": [/<tt/i],
  "strike": [/<strike/i],
  // Deprecated CSS
  "filter": [/filter:\s*alpha/i, /filter:\s*progid/i],
  
  // === OTHER FEATURES ===
  "web-components": [/customElements\.define/i, /class.*extends\s+HTMLElement/i],
  "shadow-dom": [/attachShadow/i],
  "service-worker": [/navigator\.serviceWorker/i],
  "resize-observer": [/new\s+ResizeObserver/i],
  "mutation-observer": [/new\s+MutationObserver/i],
  "local-storage": [/localStorage\./i],
  "session-storage": [/sessionStorage\./i],
  "indexeddb": [/indexedDB\./i],
  "geolocation": [/navigator\.geolocation/i],
  "notifications": [/new\s+Notification/i, /Notification\.requestPermission/i],
  "web-animations": [/\.animate\(/i],
};

/**
 * Extracts web features from the provided code
 * @param code - The code to analyze
 * @returns Array of detected feature IDs
 */
export function extractWebFeatures(code: string): string[] {
  const detectedFeatures: string[] = [];
  const codeLower = code.toLowerCase();

  // Iterate through all web features
  for (const [featureId, feature] of Object.entries(features)) {
    if (feature.kind !== "feature") continue;

    // Check if we have detection patterns for this feature
    if (API_PATTERNS[featureId]) {
      for (const pattern of API_PATTERNS[featureId]) {
        if (pattern.test(code)) {
          detectedFeatures.push(featureId);
          break;
        }
      }
    }
  }

  // Remove duplicates
  return [...new Set(detectedFeatures)];
}

/**
 * Gets the detection patterns for testing purposes
 * @returns The detection patterns object
 */
export function getDetectionPatterns(): DetectionPattern {
  return API_PATTERNS;
}
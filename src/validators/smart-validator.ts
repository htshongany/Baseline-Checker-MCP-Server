/**
 * Smart code validation with reduced false positives
 */

import { checkCodeQuality, QualityResult } from "./quality-checker.js";

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  language?: 'javascript' | 'css' | 'html' | 'mixed' | 'snippet';
  quality?: QualityResult;
}

/**
 * Smart validation that's more lenient for code snippets
 * @param code - The code to validate
 * @returns Validation result with errors and warnings
 */
export function validateCodeSmart(code: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Basic checks first
  if (!code.trim()) {
    return {
      isValid: false,
      errors: ['Code is empty or contains only whitespace'],
      warnings: [],
      language: 'snippet'
    };
  }

  const language = detectLanguageType(code);
  const isSnippet = isCodeSnippet(code);

  // For snippets, be more lenient
  if (isSnippet) {
    const snippetIssues = validateSnippet(code, language);
    errors.push(...snippetIssues.errors);
    warnings.push(...snippetIssues.warnings);
  } else {
    // Full validation for complete code
    const fullIssues = validateFullCode(code, language);
    errors.push(...fullIssues.errors);
    warnings.push(...fullIssues.warnings);
  }

  // Add quality check
  const quality = checkCodeQuality(code, language);

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    language: isSnippet ? 'snippet' : language,
    quality
  };
}

/**
 * Detects if code is likely a snippet vs complete file
 */
function isCodeSnippet(code: string): boolean {
  const lines = code.split('\n').filter(line => line.trim());

  // Short code is likely a snippet
  if (lines.length <= 5 && code.length < 200) {
    return true;
  }

  // Check for snippet indicators
  const hasCompleteStructure = /(?:<!DOCTYPE|<html|function\s+\w+\s*\([^)]*\)\s*{|class\s+\w+|module\.exports)/i.test(code);

  return !hasCompleteStructure;
}

/**
 * Detects language type with better accuracy
 */
function detectLanguageType(code: string): 'javascript' | 'css' | 'html' | 'mixed' {
  const jsPatterns = /(?:const|let|var|function|=>|import|export|class|async|await|console\.)/i;
  const cssPatterns = /(?:@media|@keyframes|{[^}]*:[^}]*}|\.[\w-]+\s*{|#[\w-]+\s*{)/i;
  const htmlPatterns = /<[a-zA-Z][^>]*>/i;

  const hasJS = jsPatterns.test(code);
  const hasCSS = cssPatterns.test(code);
  const hasHTML = htmlPatterns.test(code);

  const count = [hasJS, hasCSS, hasHTML].filter(Boolean).length;

  if (count > 1) return 'mixed';
  if (hasJS) return 'javascript';
  if (hasCSS) return 'css';
  if (hasHTML) return 'html';

  return 'javascript';
}

/**
 * Validates code snippets with relaxed rules
 */
function validateSnippet(code: string, language: string): { errors: string[], warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Only check for critical syntax errors in snippets
  if (language === 'javascript' || language === 'mixed') {
    // Check for obvious JS errors
    if (/\bfunction\s*\(\s*[^)]*$/.test(code)) {
      errors.push('JavaScript: Incomplete function declaration');
    }

    // Check for unterminated strings (but be lenient)
    const stringIssues = checkCriticalStringErrors(code);
    errors.push(...stringIssues);
  }

  if (language === 'css' || language === 'mixed') {
    // Only check for major CSS issues
    if (/{\s*[^}]*$/.test(code.trim()) && !code.includes('}')) {
      warnings.push('CSS: Incomplete rule block (missing closing brace)');
    }
  }

  // Check for minified code
  if (code.length > 300 && !code.includes('\n')) {
    warnings.push('Code appears to be minified - analysis may be limited');
  }

  return { errors, warnings };
}

/**
 * Validates complete code files with full rules
 */
function validateFullCode(code: string, language: string): { errors: string[], warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (language === 'javascript' || language === 'mixed') {
    const jsIssues = validateJavaScriptFull(code);
    errors.push(...jsIssues.errors);
    warnings.push(...jsIssues.warnings);
  }

  if (language === 'css' || language === 'mixed') {
    const cssIssues = validateCSSFull(code);
    errors.push(...cssIssues.errors);
    warnings.push(...cssIssues.warnings);
  }

  if (language === 'html' || language === 'mixed') {
    const htmlIssues = validateHTMLFull(code);
    errors.push(...htmlIssues.errors);
    warnings.push(...htmlIssues.warnings);
  }

  return { errors, warnings };
}

/**
 * Check for critical string errors only
 */
function checkCriticalStringErrors(code: string): string[] {
  const errors: string[] = [];

  // Only check for clearly unterminated strings
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check for strings that start but don't end on the same line
    const singleQuoteCount = (line.match(/'/g) || []).length;
    const doubleQuoteCount = (line.match(/"/g) || []).length;

    if (singleQuoteCount % 2 !== 0 && line.includes("'")) {
      errors.push(`JavaScript: Possible unterminated string on line ${i + 1}`);
    }
    if (doubleQuoteCount % 2 !== 0 && line.includes('"')) {
      errors.push(`JavaScript: Possible unterminated string on line ${i + 1}`);
    }
  }

  return errors;
}

/**
 * Full JavaScript validation
 */
function validateJavaScriptFull(code: string): { errors: string[], warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check bracket matching
  const bracketErrors = checkBracketMatching(code, ['{', '}']);
  if (bracketErrors.length > 0) {
    errors.push(...bracketErrors.map(err => `JavaScript: ${err}`));
  }

  const parenErrors = checkBracketMatching(code, ['(', ')']);
  if (parenErrors.length > 0) {
    errors.push(...parenErrors.map(err => `JavaScript: ${err}`));
  }

  return { errors, warnings };
}

/**
 * Full CSS validation
 */
function validateCSSFull(code: string): { errors: string[], warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check bracket matching
  const bracketErrors = checkBracketMatching(code, ['{', '}']);
  if (bracketErrors.length > 0) {
    errors.push(...bracketErrors.map(err => `CSS: ${err}`));
  }

  return { errors, warnings };
}

/**
 * Full HTML validation
 */
function validateHTMLFull(code: string): { errors: string[], warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Basic HTML structure check
  if (code.includes('<') && code.includes('>')) {
    const openTags = (code.match(/<[a-zA-Z][^>]*>/g) || []).length;
    const closeTags = (code.match(/<\/[a-zA-Z][^>]*>/g) || []).length;

    if (Math.abs(openTags - closeTags) > 2) {
      warnings.push('HTML: Significant mismatch in opening/closing tags');
    }
  }

  return { errors, warnings };
}

/**
 * Checks for matching brackets/parentheses
 */
function checkBracketMatching(code: string, brackets: [string, string]): string[] {
  const [open, close] = brackets;
  const stack: number[] = [];
  const errors: string[] = [];

  // Skip strings and comments for more accurate bracket matching
  let inString = false;
  let stringChar = '';
  let inComment = false;

  for (let i = 0; i < code.length; i++) {
    const char = code[i];
    const nextChar = code[i + 1];

    // Handle comments
    if (!inString && char === '/' && nextChar === '/') {
      inComment = true;
      continue;
    }
    if (inComment && char === '\n') {
      inComment = false;
      continue;
    }
    if (inComment) continue;

    // Handle strings
    if (!inString && (char === '"' || char === "'" || char === '`')) {
      inString = true;
      stringChar = char;
      continue;
    }
    if (inString && char === stringChar && code[i - 1] !== '\\') {
      inString = false;
      stringChar = '';
      continue;
    }
    if (inString) continue;

    // Check brackets
    if (char === open) {
      stack.push(i);
    } else if (char === close) {
      if (stack.length === 0) {
        errors.push(`Unmatched closing '${close}'`);
      } else {
        stack.pop();
      }
    }
  }

  if (stack.length > 0) {
    errors.push(`${stack.length} unmatched opening '${open}' bracket(s)`);
  }

  return errors;
}
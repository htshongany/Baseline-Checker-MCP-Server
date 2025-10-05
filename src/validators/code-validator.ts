/**
 * Code validation module for syntax checking
 */

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
    warnings: string[];
    language?: 'javascript' | 'css' | 'html' | 'mixed';
}

/**
 * Validates code syntax and structure
 * @param code - The code to validate
 * @returns Validation result with errors and warnings
 */
export function validateCode(code: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Detect language type
    const language = detectLanguage(code);

    // Basic syntax validation
    if (language === 'javascript' || language === 'mixed') {
        errors.push(...validateJavaScript(code));
    }

    if (language === 'css' || language === 'mixed') {
        errors.push(...validateCSS(code));
    }

    if (language === 'html' || language === 'mixed') {
        errors.push(...validateHTML(code));
    }

    // General validation
    errors.push(...validateGeneral(code));

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        language
    };
}

/**
 * Detects the primary language of the code
 */
function detectLanguage(code: string): 'javascript' | 'css' | 'html' | 'mixed' {
    const hasJS = /(?:function|const|let|var|=>|import|export|class)/i.test(code);
    const hasCSS = /(?:@media|@keyframes|{[^}]*:[^}]*}|\.[a-zA-Z][\w-]*\s*{)/i.test(code);
    const hasHTML = /<[a-zA-Z][^>]*>/i.test(code);

    const count = [hasJS, hasCSS, hasHTML].filter(Boolean).length;

    if (count > 1) return 'mixed';
    if (hasJS) return 'javascript';
    if (hasCSS) return 'css';
    if (hasHTML) return 'html';

    return 'javascript'; // Default assumption
}

/**
 * Validates JavaScript syntax
 */
function validateJavaScript(code: string): string[] {
    const errors: string[] = [];

    // Check for basic syntax errors
    const brackets = checkBracketMatching(code, ['{', '}']);
    if (brackets.length > 0) {
        errors.push(...brackets.map(err => `JavaScript: ${err}`));
    }

    const parens = checkBracketMatching(code, ['(', ')']);
    if (parens.length > 0) {
        errors.push(...parens.map(err => `JavaScript: ${err}`));
    }

    // Check for unterminated strings
    const stringErrors = checkUnterminatedStrings(code);
    if (stringErrors.length > 0) {
        errors.push(...stringErrors.map(err => `JavaScript: ${err}`));
    }

    // Check for invalid syntax patterns
    if (/\bfunction\s*\(\s*\)\s*\{[^}]*\bfunction\b[^}]*\}/.test(code)) {
        errors.push('JavaScript: Nested function declarations may cause issues');
    }

    // Check for missing semicolons in critical places
    if (/\}\s*(?:const|let|var|function|class|if|for|while)\b/.test(code)) {
        errors.push('JavaScript: Missing semicolon before statement');
    }

    return errors;
}

/**
 * Validates CSS syntax
 */
function validateCSS(code: string): string[] {
    const errors: string[] = [];

    // Check bracket matching for CSS
    const brackets = checkBracketMatching(code, ['{', '}']);
    if (brackets.length > 0) {
        errors.push(...brackets.map(err => `CSS: ${err}`));
    }

    // Check for invalid property syntax
    const invalidProps = code.match(/[^{};]*:\s*[^{};]*[^;}]/g);
    if (invalidProps) {
        for (const prop of invalidProps) {
            if (!/^[^:]+:\s*[^;]+;?\s*$/.test(prop.trim())) {
                errors.push(`CSS: Invalid property syntax: "${prop.trim()}"`);
            }
        }
    }

    // Check for missing colons in properties
    if (/\{[^}]*[a-zA-Z-]+\s+[^:;{}]+\s*[;}]/.test(code)) {
        errors.push('CSS: Missing colon in property declaration');
    }

    return errors;
}

/**
 * Validates HTML syntax
 */
function validateHTML(code: string): string[] {
    const errors: string[] = [];

    // Check for unclosed tags
    const openTags = code.match(/<([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g) || [];
    const closeTags = code.match(/<\/([a-zA-Z][a-zA-Z0-9]*)\s*>/g) || [];

    const openTagNames = openTags
        .filter(tag => !tag.endsWith('/>') && !['br', 'hr', 'img', 'input', 'meta', 'link'].some(self => tag.includes(self)))
        .map(tag => tag.match(/<([a-zA-Z][a-zA-Z0-9]*)/)?.[1])
        .filter(Boolean);

    const closeTagNames = closeTags.map(tag => tag.match(/<\/([a-zA-Z][a-zA-Z0-9]*)/)?.[1]).filter(Boolean);

    // Simple check for major mismatches
    if (openTagNames.length !== closeTagNames.length) {
        errors.push('HTML: Mismatched opening and closing tags');
    }

    // Check for invalid attribute syntax
    if (/<[^>]*\s[a-zA-Z-]+\s*=\s*[^"'][^>\s]*[^"'>\s]/.test(code)) {
        errors.push('HTML: Unquoted attribute values detected');
    }

    return errors;
}

/**
 * General validation for all code types
 */
function validateGeneral(code: string): string[] {
    const errors: string[] = [];

    // Check if code is empty or only whitespace
    if (!code.trim()) {
        errors.push('Code is empty or contains only whitespace');
    }

    // Check for suspicious patterns
    if (code.includes('undefined') && code.includes('null')) {
        // This might be intentional, so it's not an error
    }

    // Check for extremely long lines that might indicate minified code
    const lines = code.split('\n');
    const longLines = lines.filter(line => line.length > 500);
    if (longLines.length > 0) {
        errors.push(`Code contains very long lines (${longLines.length} lines > 500 chars) - might be minified`);
    }

    return errors;
}

/**
 * Checks for matching brackets/parentheses
 */
function checkBracketMatching(code: string, brackets: [string, string]): string[] {
    const [open, close] = brackets;
    const stack: number[] = [];
    const errors: string[] = [];

    for (let i = 0; i < code.length; i++) {
        const char = code[i];

        if (char === open) {
            stack.push(i);
        } else if (char === close) {
            if (stack.length === 0) {
                errors.push(`Unmatched closing '${close}' at position ${i}`);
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

/**
 * Checks for unterminated strings
 */
function checkUnterminatedStrings(code: string): string[] {
    const errors: string[] = [];
    const quotes = ['"', "'", '`'];

    for (const quote of quotes) {
        let inString = false;
        let escaped = false;

        for (let i = 0; i < code.length; i++) {
            const char = code[i];

            if (char === '\\' && inString) {
                escaped = !escaped;
                continue;
            }

            if (char === quote && !escaped) {
                inString = !inString;
            }

            escaped = false;
        }

        if (inString) {
            errors.push(`Unterminated string starting with ${quote}`);
        }
    }

    return errors;
}
/**
 * Code quality checker for detecting deprecated and bad practices
 */

export interface QualityIssue {
    type: 'error' | 'warning' | 'note' | 'deprecated';
    message: string;
    element?: string;
    suggestion?: string;
}

export interface QualityResult {
    issues: QualityIssue[];
    score: number; // 0-100, higher is better
    summary: string;
}

/**
 * Checks code quality and detects deprecated features
 * @param code - The code to analyze
 * @param language - The detected language
 * @returns Quality analysis result
 */
export function checkCodeQuality(code: string, language: string): QualityResult {
    const issues: QualityIssue[] = [];

    if (language === 'html' || language === 'mixed') {
        issues.push(...checkHTMLQuality(code));
    }

    if (language === 'css' || language === 'mixed') {
        issues.push(...checkCSSQuality(code));
    }

    if (language === 'javascript' || language === 'mixed') {
        issues.push(...checkJavaScriptQuality(code));
    }

    // Calculate quality score
    const score = calculateQualityScore(issues);
    const summary = generateQualitySummary(issues, score);

    return { issues, score, summary };
}

/**
 * Checks HTML quality and deprecated elements
 */
function checkHTMLQuality(code: string): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Deprecated HTML elements
    const deprecatedElements = {
        'marquee': 'Use CSS animations instead',
        'font': 'Use CSS for styling (color, font-family, font-size)',
        'center': 'Use CSS text-align: center or flexbox',
        'blink': 'Use CSS animations for blinking effects',
        'big': 'Use CSS font-size property',
        'small': 'Use CSS font-size property',
        'tt': 'Use CSS font-family: monospace',
        'strike': 'Use CSS text-decoration: line-through',
        'u': 'Use CSS text-decoration: underline (avoid for non-links)',
        'basefont': 'Use CSS for default font styling',
        'dir': 'Use <ul> with CSS list-style-type',
        'menu': 'Use <ul> or <nav> elements instead'
    };

    for (const [element, suggestion] of Object.entries(deprecatedElements)) {
        const regex = new RegExp(`<${element}[^>]*>`, 'gi');
        const matches = code.match(regex);
        if (matches) {
            issues.push({
                type: 'deprecated',
                message: `Deprecated HTML element: <${element}>`,
                element: element,
                suggestion: suggestion
            });
        }
    }

    // Deprecated attributes
    const deprecatedAttributes = [
        { attr: 'bgcolor', suggestion: 'Use CSS background-color property' },
        { attr: 'color', suggestion: 'Use CSS color property' },
        { attr: 'size', suggestion: 'Use CSS font-size property' },
        { attr: 'border', suggestion: 'Use CSS border property' },
        { attr: 'align', suggestion: 'Use CSS text-align or flexbox' },
        { attr: 'valign', suggestion: 'Use CSS vertical-align or flexbox' },
        { attr: 'width', suggestion: 'Use CSS width property (except for images)' },
        { attr: 'height', suggestion: 'Use CSS height property (except for images)' }
    ];

    for (const { attr, suggestion } of deprecatedAttributes) {
        const regex = new RegExp(`\\s${attr}\\s*=`, 'gi');
        if (regex.test(code)) {
            issues.push({
                type: 'deprecated',
                message: `Deprecated attribute: ${attr}`,
                suggestion: suggestion
            });
        }
    }

    // Bad practices
    if (/<img[^>]*(?!alt=)[^>]*>/gi.test(code)) {
        issues.push({
            type: 'warning',
            message: 'Images without alt attribute (accessibility issue)',
            suggestion: 'Add alt attribute for screen readers'
        });
    }

    if (!/<meta[^>]*charset/i.test(code) && /<html/i.test(code)) {
        issues.push({
            type: 'warning',
            message: 'Missing charset declaration',
            suggestion: 'Add <meta charset="UTF-8"> in <head>'
        });
    }

    if (!/<meta[^>]*viewport/i.test(code) && /<html/i.test(code)) {
        issues.push({
            type: 'note',
            message: 'Missing viewport meta tag',
            suggestion: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> for responsive design'
        });
    }

    return issues;
}

/**
 * Checks CSS quality and deprecated features
 */
function checkCSSQuality(code: string): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Deprecated CSS properties
    const deprecatedCSS = {
        'filter': 'Use modern CSS filters or avoid',
        '-webkit-box': 'Use modern flexbox (display: flex)',
        '-moz-box': 'Use modern flexbox (display: flex)',
        'zoom': 'Use CSS transform: scale() instead'
    };

    for (const [prop, suggestion] of Object.entries(deprecatedCSS)) {
        const regex = new RegExp(`${prop}\\s*:`, 'gi');
        if (regex.test(code)) {
            issues.push({
                type: 'deprecated',
                message: `Deprecated CSS property: ${prop}`,
                suggestion: suggestion
            });
        }
    }

    // Bad practices
    if (/!important/gi.test(code)) {
        const count = (code.match(/!important/gi) || []).length;
        if (count > 2) {
            issues.push({
                type: 'warning',
                message: `Excessive use of !important (${count} times)`,
                suggestion: 'Improve CSS specificity instead of using !important'
            });
        }
    }

    return issues;
}

/**
 * Checks JavaScript quality and deprecated features
 */
function checkJavaScriptQuality(code: string): QualityIssue[] {
    const issues: QualityIssue[] = [];

    // Deprecated JavaScript features
    if (/\bvar\s+/g.test(code)) {
        issues.push({
            type: 'note',
            message: 'Using var instead of let/const',
            suggestion: 'Use let for variables or const for constants'
        });
    }

    if (/document\.write\s*\(/gi.test(code)) {
        issues.push({
            type: 'warning',
            message: 'document.write() is deprecated',
            suggestion: 'Use modern DOM manipulation methods'
        });
    }

    if (/eval\s*\(/gi.test(code)) {
        issues.push({
            type: 'error',
            message: 'eval() is dangerous and should be avoided',
            suggestion: 'Use safer alternatives like JSON.parse() or proper parsing'
        });
    }

    return issues;
}

/**
 * Calculates quality score based on issues
 */
function calculateQualityScore(issues: QualityIssue[]): number {
    let score = 100;

    for (const issue of issues) {
        switch (issue.type) {
            case 'error':
                score -= 20;
                break;
            case 'deprecated':
                score -= 10;
                break;
            case 'warning':
                score -= 5;
                break;
            case 'note':
                score -= 2;
                break;
        }
    }

    return Math.max(0, score);
}

/**
 * Generates quality summary
 */
function generateQualitySummary(issues: QualityIssue[], score: number): string {
    if (score >= 90) {
        return "✅ Excellent code quality";
    } else if (score >= 70) {
        return "⚠️ Good code quality with minor issues";
    } else if (score >= 50) {
        return "⚠️ Moderate code quality - several improvements needed";
    } else if (score >= 30) {
        return "❌ Poor code quality - significant issues detected";
    } else {
        return "❌ Very poor code quality - major refactoring needed";
    }
}
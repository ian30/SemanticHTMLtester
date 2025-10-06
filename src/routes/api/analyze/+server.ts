import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { JSDOM } from 'jsdom';

interface AnalysisIssue {
	title: string;
	description: string;
	severity: 'error' | 'warning' | 'info';
	suggestion?: string;
	line?: number;
}

interface AnalysisResult {
	score: number;
	issues: AnalysisIssue[];
	summary: {
		totalElements: number;
		semanticElements: number;
		deprecatedElements: number;
		accessibilityIssues: number;
	}
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const { html, level = 'full' } = await request.json();

		if (!html || typeof html !== 'string') {
			return json({ error: 'HTML content is required' }, { status: 400 });
		}

		if (!['full', 'semantic', 'quick'].includes(level)) {
			return json({ error: 'Invalid analysis level' }, { status: 400 });
		}

		const result = analyzeHTML(html, level as 'full' | 'semantic' | 'quick');

		return json(result);

	} catch (error) {
		console.error('Analysis error:', error);
		return json({ error: 'Failed to analyze HTML' }, { status: 500 });
	}
};

function analyzeHTML(html: string, level: 'full' | 'semantic' | 'quick' = 'full'): AnalysisResult {
	const issues: AnalysisIssue[] = [];
	let score = 100;

	// Parse HTML using jsdom for server-side compatibility
	const dom = new JSDOM(html);
	const doc = dom.window.document;

	// Always check basic document structure (required for all levels)
	checkDocumentStructure(doc, issues, level);

	// Conditional analysis based on level
	switch (level) {
		case 'full':
			// Full analysis - all checks
			checkSemanticElements(doc, issues, level);
			checkHeadingHierarchy(doc, issues, level);
			checkListUsage(doc, issues, level);
			checkFormElements(doc, issues, level);
			checkMediaElements(doc, issues, level);
			checkTableStructure(doc, issues, level);
			checkAccessibility(doc, issues, level);
			checkDeprecatedElements(doc, issues, level);
			break;

		case 'semantic':
			// Semantic-only analysis
			checkSemanticElements(doc, issues, level);
			checkHeadingHierarchy(doc, issues, level);
			checkListUsage(doc, issues, level);
			// Skip form, media, table, accessibility, and deprecated checks for semantic-only
			break;

		case 'quick':
			// Quick scan - only most critical issues
			checkSemanticElements(doc, issues, level);
			checkHeadingHierarchy(doc, issues, level);
			// Skip detailed checks for quick scan
			break;
	}

	// Calculate score based on issues found
	score = Math.max(0, score - (issues.length * 5));

	// Ensure score doesn't go below 0
	score = Math.max(0, score);

	// Calculate summary based on analysis level
	const summary = {
		totalElements: level === 'quick' ? 0 : doc.querySelectorAll('*').length,
		semanticElements: doc.querySelectorAll('header, nav, main, section, article, aside, footer').length,
		deprecatedElements: level === 'full' ? doc.querySelectorAll('font, center, marquee, blink, frame, frameset').length : 0,
		accessibilityIssues: level === 'full' ? issues.filter(issue => issue.title.toLowerCase().includes('accessibility') ||
			issue.title.toLowerCase().includes('alt') ||
			issue.title.toLowerCase().includes('label')).length : 0
	};

	return {
		score: Math.round(score),
		issues,
		summary
	};
}

function checkDocumentStructure(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	// Check for html element (always required)
	const htmlEl = doc.querySelector('html');
	if (!htmlEl) {
		issues.push({
			title: 'Missing html element',
			description: 'The document must have an html root element.',
			severity: 'error',
			suggestion: '<html lang="en">...</html>'
		});
	}

	// For full analysis, check DOCTYPE and title
	if (level === 'full') {
		// Check for DOCTYPE
		const doctypeMatch = doc.doctype;
		if (!doctypeMatch) {
			issues.push({
				title: 'Missing DOCTYPE declaration',
				description: 'HTML documents should start with a DOCTYPE declaration to ensure proper rendering.',
				severity: 'error',
				suggestion: '<!DOCTYPE html>'
			});
		}

		// Check for head element
		const headEl = doc.querySelector('head');
		if (!headEl) {
			issues.push({
				title: 'Missing head element',
				description: 'The html element should contain a head element for metadata.',
				severity: 'error',
				suggestion: '<head><title>Page Title</title></head>'
			});
		}

		// Check for title element
		const titleEl = doc.querySelector('title');
		if (!titleEl) {
			issues.push({
				title: 'Missing title element',
				description: 'Every HTML document should have a title element in the head.',
				severity: 'warning',
				suggestion: '<title>Page Title</title>'
			});
		}
	}

	// Check for body element (required for all levels)
	const bodyEl = doc.querySelector('body');
	if (!bodyEl) {
		issues.push({
			title: 'Missing body element',
			description: 'The html element should contain a body element for content.',
			severity: 'error',
			suggestion: '<body>...</body>'
		});
	}
}

function checkSemanticElements(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	const body = doc.querySelector('body');
	if (!body) return;

	// Check for semantic elements
	const semanticElements = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer'];
	const foundSemantic = new Set<string>();

	semanticElements.forEach(element => {
		if (doc.querySelector(element)) {
			foundSemantic.add(element);
		}
	});

	if (foundSemantic.size === 0) {
		issues.push({
			title: 'No semantic HTML elements found',
			description: 'Consider using semantic HTML elements like header, nav, main, section, article, aside, and footer to improve document structure and accessibility.',
			severity: 'warning',
			suggestion: 'Replace div elements with semantic equivalents where appropriate.'
		});
	}

	// Check for main element
	if (!doc.querySelector('main')) {
		issues.push({
			title: 'Missing main element',
			description: 'Every page should have a main element that contains the primary content.',
			severity: 'warning',
			suggestion: '<main>...</main>'
		});
	}
}

function checkHeadingHierarchy(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
	const headingLevels: number[] = [];

	headings.forEach((heading, index) => {
		const level = parseInt(heading.tagName.charAt(1));

		// Check for multiple h1 elements (should typically have only one)
		if (level === 1 && doc.querySelectorAll('h1').length > 1) {
			issues.push({
				title: 'Multiple h1 elements found',
				description: 'Pages should typically have only one h1 element as the main heading.',
				severity: 'warning',
				suggestion: 'Consider using h2-h6 for subheadings.'
			});
		}

		// Check for heading hierarchy gaps
		if (headingLevels.length > 0) {
			const prevLevel = headingLevels[headingLevels.length - 1];
			if (level > prevLevel + 1) {
				issues.push({
					title: 'Heading hierarchy gap detected',
					description: `Heading level ${level} follows level ${prevLevel}, skipping level(s) in between.`,
					severity: 'warning',
					suggestion: `Use consecutive heading levels (h${prevLevel + 1}) or restructure the document hierarchy.`
				});
			}
		}

		headingLevels.push(level);
	});
}

function checkListUsage(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	// Check for unordered lists used for navigation
	const navElements = doc.querySelectorAll('nav');
	navElements.forEach(nav => {
		const ulElements = nav.querySelectorAll('ul');
		const olElements = nav.querySelectorAll('ol');

		if (ulElements.length === 0 && olElements.length === 0) {
			// Check if there are list items without proper parent
			const listItems = nav.querySelectorAll('li');
			if (listItems.length > 0) {
				issues.push({
					title: 'List items without proper parent in navigation',
					description: 'Navigation should use proper list elements (ul or ol) to contain li elements.',
					severity: 'error',
					suggestion: 'Wrap li elements in <ul> or <ol> elements.'
				});
			}
		}
	});
}

function checkFormElements(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	const forms = doc.querySelectorAll('form');

	forms.forEach((form, index) => {
		const inputs = form.querySelectorAll('input, select, textarea');
		const labels = form.querySelectorAll('label');

		// Check for inputs without labels
		inputs.forEach(input => {
			const inputId = input.getAttribute('id');
			const hasLabel = Array.from(labels).some(label => label.getAttribute('for') === inputId);

			if (!hasLabel && input.getAttribute('type') !== 'submit' && input.getAttribute('type') !== 'button') {
				issues.push({
					title: 'Form input without associated label',
					description: `Input element in form ${index + 1} lacks a proper label for accessibility.`,
					severity: 'error',
					suggestion: 'Add a <label> element with matching "for" attribute, or wrap the input in a label.'
				});
			}
		});

		// Check for submit buttons
		const submitButtons = form.querySelectorAll('input[type="submit"], button[type="submit"], button:not([type])');
		if (submitButtons.length === 0) {
			issues.push({
				title: 'Form without submit mechanism',
				description: `Form ${index + 1} has no submit button or mechanism.`,
				severity: 'warning',
				suggestion: 'Add a submit button or input with type="submit".'
			});
		}
	});
}

function checkMediaElements(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	// Check for images without alt text
	const images = doc.querySelectorAll('img');
	images.forEach((img, index) => {
		const alt = img.getAttribute('alt');
		if (!alt && alt !== '') {
			issues.push({
				title: 'Image without alt attribute',
				description: `Image ${index + 1} is missing an alt attribute for accessibility.`,
				severity: 'error',
				suggestion: 'Add alt="description" attribute to the img element.'
			});
		}
	});
}

function checkTableStructure(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	const tables = doc.querySelectorAll('table');

	tables.forEach((table, index) => {
		const captions = table.querySelectorAll('caption');
		const headers = table.querySelectorAll('th');

		// Check for table caption
		if (captions.length === 0) {
			issues.push({
				title: 'Table without caption',
				description: `Table ${index + 1} lacks a caption element to describe its content.`,
				severity: 'info',
				suggestion: 'Add a <caption> element as the first child of the table.'
			});
		}

		// Check for table headers
		if (headers.length === 0) {
			issues.push({
				title: 'Table without header cells',
				description: `Table ${index + 1} has no th elements to identify column or row headers.`,
				severity: 'warning',
				suggestion: 'Add <th> elements to provide headers for table data.'
			});
		}
	});
}

function checkAccessibility(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	// Check for proper language declaration (only for full analysis)
	if (level === 'full') {
		const htmlEl = doc.querySelector('html');
		const lang = htmlEl?.getAttribute('lang');

		if (!lang) {
			issues.push({
				title: 'Missing language declaration',
				description: 'The html element should have a lang attribute to specify the document language.',
				severity: 'warning',
				suggestion: 'Add lang="en" (or appropriate language code) to the html element.'
			});
		}
	}

	// Check for proper focus management
	const interactiveElements = doc.querySelectorAll('button, input, select, textarea, a[href]');
	interactiveElements.forEach(element => {
		// Check for tabindex misuse
		const tabIndex = element.getAttribute('tabindex');
		if (tabIndex === '-1' && !['template', 'script', 'style'].includes(element.tagName.toLowerCase())) {
			// This might be okay for programmatic focus management, but warn about potential misuse
			issues.push({
				title: 'Negative tabindex usage',
				description: 'Negative tabindex values should only be used for elements that are programmatically focused.',
				severity: 'info',
				suggestion: 'Use positive tabindex values (0-32767) for interactive elements in the tab order.'
			});
		}
	});
}

function checkDeprecatedElements(doc: Document, issues: AnalysisIssue[], level: 'full' | 'semantic' | 'quick' = 'full') {
	const deprecatedElements = [
		{ tag: 'font', replacement: 'CSS font properties or text styling' },
		{ tag: 'center', replacement: 'CSS text-align: center' },
		{ tag: 'marquee', replacement: 'CSS animations' },
		{ tag: 'blink', replacement: 'CSS animations' },
		{ tag: 'frame', replacement: 'iframe or modern layout techniques' },
		{ tag: 'frameset', replacement: 'modern layout techniques' }
	];

	deprecatedElements.forEach(({ tag, replacement }) => {
		const elements = doc.querySelectorAll(tag);
		if (elements.length > 0) {
			issues.push({
				title: `Deprecated ${tag} element usage`,
				description: `${elements.length} ${tag} element(s) found. This element is deprecated in HTML5.`,
				severity: 'warning',
				suggestion: `Replace ${tag} elements with ${replacement}.`
			});
		}
	});
}

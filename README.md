# Semantic HTML Validator

A modern web application that analyzes HTML code for semantic correctness and provides improvement suggestions. Built with SvelteKit and TypeScript.

## Features

- **Multiple Input Methods**: Upload HTML files, fetch from URLs, or paste code directly
- **Flexible Analysis Levels**: Choose from Full Page Scan, Semantic HTML Only, or Quick Scan modes
- **Comprehensive Analysis**: Checks for semantic HTML elements, proper document structure, accessibility issues, and deprecated elements
- **Detailed Reporting**: Provides specific issues with severity levels and actionable suggestions
- **Visual Scoring**: Displays a semantic score from 0-100 based on analysis results
- **Real-time Feedback**: Instant analysis with clear visual indicators

## Analysis Checks

The validator examines your HTML for:

### Document Structure
- DOCTYPE declaration
- Proper HTML element structure (html, head, body)
- Title element presence

### Semantic Elements
- Use of semantic HTML5 elements (header, nav, main, section, article, aside, footer)
- Proper main element usage

### Content Organization
- Heading hierarchy (h1-h6) structure
- Proper list usage in navigation
- Form element accessibility

### Accessibility
- Image alt attributes
- Form labels and associations
- Language declaration (lang attribute)
- Focus management

### Modern Standards
- Deprecated element detection
- Table structure validation
- Interactive element best practices

## Analysis Levels

The validator offers three different analysis levels to suit your needs:

### Full Page Scan (Default)
Complete comprehensive analysis including:
- Document structure validation
- Semantic HTML element checks
- Heading hierarchy validation
- Form accessibility
- Media element validation (alt text)
- Table structure checks
- Language declaration verification
- Deprecated element detection

### Semantic HTML Only
Focused analysis on core semantic structure (ideal for component snippets):
- Basic document structure validation (html, body elements only)
- Semantic HTML element usage
- Heading hierarchy validation
- List structure in navigation

### Quick Scan
Rapid analysis for immediate feedback:
- Basic document structure
- Semantic element presence
- Major heading issues

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd semantic-html-validator
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Usage

1. **Upload HTML File**: Click "Upload HTML File" and select a `.html` or `.htm` file
2. **Fetch from URL**: Enter a URL in the "Analyze URL" section and click "Fetch"
3. **Paste Code**: Directly paste your HTML code in the text area
4. **Choose Analysis Level**: Select from "Full Page Scan", "Semantic HTML Only", or "Quick Scan"
5. **Analyze**: Click "Analyze HTML" to get detailed feedback

The application will provide:
- An overall semantic score (0-100)
- Detailed issues categorized by severity (error, warning, info)
- Specific suggestions for improvements
- Summary statistics

## Building for Production

```bash
npm run build
```

You can preview the production build with:

```bash
npm run preview
```

## Technologies Used

- **SvelteKit**: Full-stack web framework
- **TypeScript**: Type-safe JavaScript
- **jsdom**: Server-side HTML parsing and DOM manipulation
- **Modern CSS**: Responsive design with CSS Grid and Flexbox

## API Endpoints

- `GET /api/fetch-url?url=<url>` - Fetch and return HTML content from a URL
- `POST /api/analyze` - Analyze HTML content and return semantic validation results

## License

This project is open source and available under the [MIT License](LICENSE).

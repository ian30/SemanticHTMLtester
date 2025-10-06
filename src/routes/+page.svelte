<script lang="ts">
	let htmlContent = $state('');
	let urlInput = $state('');
	let isLoading = $state(false);
	let results = $state<any>(null);
	let analysisLevel = $state<'full' | 'semantic' | 'quick'>('full');

	// File upload handler
	function handleFileUpload(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (file && file.type === 'text/html') {
			const reader = new FileReader();
			reader.onload = (e) => {
				htmlContent = e.target?.result as string;
			};
			reader.readAsText(file);
		}
	}

	// URL input handler
	async function handleUrlSubmit() {
		if (!urlInput.trim()) return;

		isLoading = true;
		try {
			const response = await fetch(`/api/fetch-url?url=${encodeURIComponent(urlInput)}`);
			if (response.ok) {
				htmlContent = await response.text();
			} else {
				alert('Failed to fetch URL content');
			}
		} catch (error) {
			alert('Error fetching URL: ' + error);
		} finally {
			isLoading = false;
		}
	}

	// Direct paste handler
	function handleDirectInput() {
		// htmlContent is already bound to the textarea
	}

	// Analyze HTML content
	async function analyzeHTML() {
		if (!htmlContent.trim()) {
			alert('Please provide HTML content to analyze');
			return;
		}

		isLoading = true;
		try {
			const response = await fetch('/api/analyze', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ html: htmlContent, level: analysisLevel }),
			});

			if (response.ok) {
				results = await response.json();
			} else {
				alert('Failed to analyze HTML');
			}
		} catch (error) {
			alert('Error analyzing HTML: ' + error);
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Semantic HTML Validator</title>
</svelte:head>

<div class="container">
	<header>
		<h1>Semantic HTML Validator</h1>
		<p>Analyze your HTML for semantic correctness and get improvement suggestions</p>
	</header>

	<main>
		<!-- Input Methods -->
		<section class="input-section">
			<div class="input-methods">
				<!-- File Upload -->
				<div class="input-method">
					<h3>Upload HTML File</h3>
					<input
						type="file"
						accept=".html,.htm"
						onchange={handleFileUpload}
						disabled={isLoading}
					/>
				</div>

				<!-- URL Input -->
				<div class="input-method">
					<h3>Analyze URL</h3>
					<div class="url-input-group">
						<input
							type="url"
							bind:value={urlInput}
							placeholder="https://example.com"
							disabled={isLoading}
						/>
						<button onclick={handleUrlSubmit} disabled={isLoading || !urlInput.trim()}>
							Fetch
						</button>
					</div>
				</div>

				<!-- Direct Input -->
				<div class="input-method">
					<h3>Paste HTML Code</h3>
					<textarea
						bind:value={htmlContent}
						placeholder="Paste your HTML code here..."
						rows="10"
						disabled={isLoading}
					></textarea>
				</div>
			</div>

			<!-- Analysis Level Selector -->
			<div class="analysis-level-section">
				<h3>Analysis Level</h3>
				<div class="radio-group">
					<label class="radio-option">
						<input
							type="radio"
							name="analysisLevel"
							value="full"
							bind:group={analysisLevel}
							disabled={isLoading}
						/>
						<div class="radio-content">
							<strong>Full Page Scan</strong>
							<p>Complete analysis including structure, semantics, accessibility, and deprecated elements</p>
						</div>
					</label>

					<label class="radio-option">
						<input
							type="radio"
							name="analysisLevel"
							value="semantic"
							bind:group={analysisLevel}
							disabled={isLoading}
						/>
						<div class="radio-content">
							<strong>Semantic HTML Only</strong>
							<p>Focus on semantic elements, document structure, and heading hierarchy</p>
						</div>
					</label>

					<label class="radio-option">
						<input
							type="radio"
							name="analysisLevel"
							value="quick"
							bind:group={analysisLevel}
							disabled={isLoading}
						/>
						<div class="radio-content">
							<strong>Quick Scan</strong>
							<p>Fast analysis of basic structure and major semantic issues</p>
						</div>
					</label>
				</div>
			</div>

			<!-- Analyze Button -->
			<div class="analyze-section">
				<button
					onclick={analyzeHTML}
					disabled={isLoading || !htmlContent.trim()}
					class="analyze-btn"
				>
					{#if isLoading}
						Analyzing...
					{:else}
						Analyze HTML
					{/if}
				</button>
			</div>
		</section>

		<!-- Results Section -->
		{#if results}
			<section class="results-section">
				<h2>Analysis Results</h2>

				<!-- Score Overview -->
				<div class="score-card">
					<h3>Semantic Score: {results.score}/100</h3>
					<p class="analysis-level-indicator">
						Analysis Level:
						<strong>
							{#if analysisLevel === 'full'}Full Page Scan{/if}
							{#if analysisLevel === 'semantic'}Semantic HTML Only{/if}
							{#if analysisLevel === 'quick'}Quick Scan{/if}
						</strong>
					</p>
					<div class="score-bar">
						<div class="score-fill" style="width: {results.score}%"></div>
					</div>
				</div>

				<!-- Issues and Suggestions -->
				{#if results.issues.length > 0}
					<div class="issues">
						<h3>Issues Found ({results.issues.length})</h3>
						{#each results.issues as issue}
							<div class="issue-card">
								<div class="issue-header">
									<span class="severity {issue.severity}">{issue.severity}</span>
									<strong>{issue.title}</strong>
								</div>
								<p>{issue.description}</p>
								{#if issue.suggestion}
									<div class="suggestion">
										<strong>Suggestion:</strong>
										<code>{issue.suggestion}</code>
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{/if}

				<!-- Success Message -->
				{#if results.issues.length === 0}
					<div class="success">
						<h3>🎉 Excellent! Your HTML is semantically correct.</h3>
						<p>No issues found. Your HTML follows semantic best practices.</p>
					</div>
				{/if}
			</section>
		{/if}
	</main>
</div>

<style>
	.container {
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem;
		font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
	}

	header {
		text-align: center;
		margin-bottom: 3rem;
	}

	h1 {
		color: #2c3e50;
		margin-bottom: 0.5rem;
	}

	h2, h3 {
		color: #34495e;
	}

	.input-section {
		background: #f8f9fa;
		padding: 2rem;
		border-radius: 8px;
		margin-bottom: 2rem;
	}

	.input-methods {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: 2rem;
		margin-bottom: 2rem;
	}

	.input-method {
		background: white;
		padding: 1.5rem;
		border-radius: 6px;
		box-shadow: 0 2px 4px rgba(0,0,0,0.1);
	}

	.input-method h3 {
		margin-top: 0;
		margin-bottom: 1rem;
	}

	input[type="file"] {
		width: 100%;
		padding: 0.5rem;
		border: 2px dashed #ddd;
		border-radius: 4px;
		cursor: pointer;
	}

	.url-input-group {
		display: flex;
		gap: 0.5rem;
	}

	input[type="url"] {
		flex: 1;
		padding: 0.75rem;
		border: 1px solid #ddd;
		border-radius: 4px;
	}

	textarea {
		width: 100%;
		padding: 0.75rem;
		border: 1px solid #ddd;
		border-radius: 4px;
		font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
		resize: vertical;
	}

	.analysis-level-section {
		padding: 1.5rem;
		background: #f8f9fa;
		border-radius: 6px;
		margin-bottom: 1.5rem;
	}

	.analysis-level-section h3 {
		margin-top: 0;
		margin-bottom: 1rem;
		color: #495057;
	}

	.radio-group {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.radio-option {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		padding: 1rem;
		background: white;
		border-radius: 6px;
		border: 2px solid #e9ecef;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.radio-option:hover {
		border-color: #007bff;
	}

	.radio-option:has(input:checked) {
		border-color: #007bff;
		background: #f8f9ff;
	}

	.radio-option input[type="radio"] {
		margin-top: 0.25rem;
		width: 1.2rem;
		height: 1.2rem;
		cursor: pointer;
	}

	.radio-content {
		flex: 1;
	}

	.radio-content strong {
		display: block;
		margin-bottom: 0.25rem;
		color: #2c3e50;
	}

	.radio-content p {
		margin: 0;
		color: #6c757d;
		font-size: 0.9rem;
		line-height: 1.4;
	}

	.analyze-section {
		text-align: center;
		padding-top: 1rem;
		border-top: 1px solid #e9ecef;
	}

	.analyze-btn {
		background: #007bff;
		color: white;
		border: none;
		padding: 1rem 2rem;
		border-radius: 6px;
		font-size: 1.1rem;
		cursor: pointer;
		transition: background-color 0.2s;
		min-width: 200px;
	}

	.analyze-btn:hover:not(:disabled) {
		background: #0056b3;
	}

	.analyze-btn:disabled {
		background: #6c757d;
		cursor: not-allowed;
	}

	.results-section {
		background: white;
		padding: 2rem;
		border-radius: 8px;
		box-shadow: 0 2px 4px rgba(0,0,0,0.1);
	}

	.score-card {
		background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
		color: white;
		padding: 2rem;
		border-radius: 8px;
		text-align: center;
		margin-bottom: 2rem;
	}

	.score-bar {
		background: rgba(255,255,255,0.3);
		height: 8px;
		border-radius: 4px;
		overflow: hidden;
		margin-top: 1rem;
	}

	.score-fill {
		height: 100%;
		background: rgba(255,255,255,0.8);
		transition: width 0.3s ease;
	}

	.analysis-level-indicator {
		margin-bottom: 1rem;
		font-size: 0.9rem;
		color: rgba(255,255,255,0.9);
	}

	.issues {
		margin-top: 2rem;
	}

	.issue-card {
		background: #f8f9fa;
		padding: 1.5rem;
		border-radius: 6px;
		margin-bottom: 1rem;
		border-left: 4px solid #ffc107;
	}

	.issue-card:nth-child(even) {
		background: #fff;
	}

	.issue-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
	}

	.severity {
		padding: 0.25rem 0.5rem;
		border-radius: 12px;
		font-size: 0.8rem;
		font-weight: bold;
		text-transform: uppercase;
	}

	.severity.warning {
		background: #fff3cd;
		color: #856404;
	}

	.severity.error {
		background: #f8d7da;
		color: #721c24;
	}

	.severity.info {
		background: #d1ecf1;
		color: #0c5460;
	}

	.suggestion {
		margin-top: 1rem;
		padding: 1rem;
		background: #e9ecef;
		border-radius: 4px;
	}

	.suggestion code {
		display: block;
		margin-top: 0.5rem;
		padding: 0.5rem;
		background: #2d3748;
		color: #e2e8f0;
		border-radius: 4px;
		font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
		white-space: pre-wrap;
		word-break: break-all;
	}

	.success {
		text-align: center;
		padding: 2rem;
		background: linear-gradient(135deg, #28a745, #20c997);
		color: white;
		border-radius: 8px;
	}

	@media (max-width: 768px) {
		.input-methods {
			grid-template-columns: 1fr;
		}

		.url-input-group {
			flex-direction: column;
		}

		.container {
			padding: 1rem;
		}
	}
</style>

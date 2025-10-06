import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
	const targetUrl = url.searchParams.get('url');

	if (!targetUrl) {
		return json({ error: 'URL parameter is required' }, { status: 400 });
	}

	try {
		// Validate URL format
		const urlObj = new URL(targetUrl);

		// Only allow http and https protocols
		if (!['http:', 'https:'].includes(urlObj.protocol)) {
			return json({ error: 'Only HTTP and HTTPS URLs are allowed' }, { status: 400 });
		}

		// Fetch the content with a timeout
		const controller = new AbortController();
		const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

		const response = await fetch(targetUrl, {
			signal: controller.signal,
			headers: {
				'User-Agent': 'Semantic-HTML-Validator/1.0',
				'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
			}
		});

		clearTimeout(timeoutId);

		if (!response.ok) {
			return json({ error: `Failed to fetch URL: ${response.status} ${response.statusText}` }, { status: response.status });
		}

		// Check content type
		const contentType = response.headers.get('content-type');
		if (!contentType?.includes('text/html')) {
			return json({ error: 'URL does not return HTML content' }, { status: 400 });
		}

		const html = await response.text();

		// Basic validation that we got HTML content
		if (!html.includes('<html') && !html.includes('<HTML')) {
			return json({ error: 'URL does not return valid HTML content' }, { status: 400 });
		}

		return new Response(html, {
			headers: {
				'Content-Type': 'text/html',
				'Cache-Control': 'no-cache'
			}
		});

	} catch (error) {
		if (error instanceof Error) {
			if (error.name === 'AbortError') {
				return json({ error: 'Request timed out' }, { status: 408 });
			}
			if (error.name === 'TypeError') {
				return json({ error: 'Invalid URL format' }, { status: 400 });
			}
		}

		return json({ error: 'Failed to fetch URL' }, { status: 500 });
	}
};

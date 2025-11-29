// Async Data Fetcher with Retry
// - fetchWithRetries: async/await function that retries on failure
// - mockFetch: simulated API call that randomly succeeds or fails
// Usage: `node "Async Data Fetcher with Retry.js"`

function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

// Mock fetch that randomly succeeds or fails to simulate an unstable API.
// It returns a resolved Promise with parsed JSON-like data or rejects with an Error.
function mockFetch(url) {
	return new Promise((resolve, reject) => {
		// Simulate network latency 100-300ms
		const latency = 100 + Math.floor(Math.random() * 200);
		setTimeout(() => {
			// 50% chance to succeed
			const succeed = Math.random() < 0.5;
			if (succeed) {
				resolve({ ok: true, status: 200, url, data: { message: 'ok', url, ts: Date.now() } });
			} else {
				const err = new Error('Network error: simulated failure');
				err.code = 'ECONNRESET';
				reject(err);
			}
		}, latency);
	});
}

// fetchWithRetries: tries to fetch using `fetchFn` (defaults to mockFetch)
// - url: string
// - opts: { maxRetries = 3, retryDelayMs = 1000, fetchFn = mockFetch }
// Returns resolved data on success or throws the last error after retries
async function fetchWithRetries(url, opts = {}) {
	const { maxRetries = 3, retryDelayMs = 1000, fetchFn = mockFetch } = opts;

	let attempt = 0;
	let lastError = null;

	while (attempt <= maxRetries) {
		try {
			attempt += 1;
			// Attempt the fetch
			const res = await fetchFn(url);
			// In a real fetch you'd check res.ok / parse JSON. Here mockFetch returns an object.
			return res;
		} catch (err) {
			lastError = err;
			if (attempt > maxRetries) {
				// Exhausted retries
				break;
			}
			// Wait before retrying
			await sleep(retryDelayMs);
		}
	}

	// After all attempts failed, throw the last error
	throw lastError || new Error('Unknown fetch error');
}

// Demo runner: call fetchWithRetries and log result
async function demoOnce(url, options) {
	try {
		const res = await fetchWithRetries(url, options);
		console.log(`[SUCCESS] url=${url} attempts<=${options?.maxRetries ?? 3} data=`, res.data);
	} catch (err) {
		console.error(`[FAILED ] url=${url} after ${options?.maxRetries ?? 3} retries:`, err.message);
	}
}

// Run a small demo when executed directly with Node
if (require.main === module) {
	(async () => {
		console.log('Demo: fetchWithRetries using mockFetch (1s between retries)');

		// Example 1: default retries (3)
		await demoOnce('https://api.example.com/resource/1', { maxRetries: 3, retryDelayMs: 1000 });

		// Example 2: allow more retries
		await demoOnce('https://api.example.com/resource/2', { maxRetries: 5, retryDelayMs: 1000 });

		// Example 3: quick demo of immediate single attempt (maxRetries = 0)
		await demoOnce('https://api.example.com/resource/3', { maxRetries: 0, retryDelayMs: 1000 });

		console.log('Demo finished.');
	})();
}

module.exports = { fetchWithRetries, mockFetch, sleep };

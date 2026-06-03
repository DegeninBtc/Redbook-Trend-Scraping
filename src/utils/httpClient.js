const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class RateLimitedHttpClient {
  constructor({ minIntervalMs = 1500, timeoutMs = 10000, retries = 2 } = {}) {
    this.minIntervalMs = minIntervalMs;
    this.timeoutMs = timeoutMs;
    this.retries = retries;
    this.lastRequestAt = 0;
  }

  async getText(url, { headers = {} } = {}) {
    let lastError;

    for (let attempt = 0; attempt <= this.retries; attempt += 1) {
      try {
        await this.#respectInterval();

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
          const response = await fetch(url, {
            method: "GET",
            headers,
            signal: controller.signal
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status} ${response.statusText}`);
          }

          return await response.text();
        } finally {
          clearTimeout(timeout);
        }
      } catch (error) {
        lastError = error;
        if (attempt < this.retries) {
          await sleep(600 * (attempt + 1));
        }
      }
    }

    throw lastError;
  }

  async #respectInterval() {
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < this.minIntervalMs) {
      await sleep(this.minIntervalMs - elapsed);
    }
    this.lastRequestAt = Date.now();
  }
}

export { sleep };

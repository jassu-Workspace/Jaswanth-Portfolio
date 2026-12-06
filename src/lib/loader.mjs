const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Resolves when the page is ready, but never before `min` or after `max` milliseconds. */
export async function waitForLoad(ready, min = 800, max = 1500) {
  await Promise.all([sleep(min), Promise.race([Promise.resolve(ready).catch(() => {}), sleep(max)])]);
}

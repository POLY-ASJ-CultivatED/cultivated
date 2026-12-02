import { getStore } from "@netlify/blobs";

const PRIVATE_STORE = "feedback-private";
const RATE_STORE = "feedback-rate";
const DAY = 24 * 60 * 60 * 1000;

export function privateStore() {
  return getStore({ name: PRIVATE_STORE, consistency: "strong" });
}

export function rateStore() {
  return getStore({ name: RATE_STORE, consistency: "strong" });
}

export function feedbackExpiresAt(from = Date.now()) {
  return from + 90 * DAY;
}

export async function listFeedback() {
  const store = privateStore();
  const { blobs } = await store.list({ prefix: "fb-" });
  const records = await Promise.all(blobs.map(async ({ key }) => {
    try {
      return await store.getJSON(key);
    } catch {
      return null;
    }
  }));
  return records
    .filter(Boolean)
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

export async function cleanupFeedback() {
  const now = Date.now();
  const store = privateStore();
  const { blobs } = await store.list({ prefix: "fb-" });
  let removed = 0;
  for (const { key } of blobs) {
    try {
      const item = await store.getJSON(key);
      if (item && Number(item.expiresAt || 0) <= now) {
        await store.delete(key);
        removed++;
      }
    } catch {
      // A single unreadable record must not stop the daily cleanup.
    }
  }

  const rates = rateStore();
  const { blobs: rateBlobs } = await rates.list({ prefix: "rate:" });
  for (const { key } of rateBlobs) {
    try {
      const item = await rates.getJSON(key);
      if (item && Number(item.resetAt || 0) <= now) await rates.delete(key);
    } catch {
      // Same: keep cleaning the rest.
    }
  }
  return removed;
}

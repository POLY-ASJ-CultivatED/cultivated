import { cleanupFeedback } from "./_lib/feedback.mjs";

export default async function handler() {
  const removed = await cleanupFeedback();
  console.log(`feedback cleanup: removed ${removed} expired record(s)`);
  return new Response(null, { status: 204 });
}

export const config = { schedule: "@daily" };

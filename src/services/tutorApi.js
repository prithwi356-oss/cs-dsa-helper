import { ServerBackend } from './serverBackend.js';

export async function callTutorBackend(payload) {
  try {
    if (typeof window !== 'undefined' && window.__USE_REMOTE_API_ROUTE__) {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`Serverless route HTTP ${res.status}`);
      return await res.json();
    }
  } catch (err) {
    // Fall through to local server module if remote route is unreachable
  }
  return ServerBackend.handleRequest(payload);
}

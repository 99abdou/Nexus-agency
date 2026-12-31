export function getApiBaseUrl(): string {
  // Vite
  const viteEnv = (import.meta as unknown as { env?: Record<string, string> })?.env;
  if (viteEnv?.VITE_NEXUS_API_URL) {
    return viteEnv.VITE_NEXUS_API_URL.replace(/\/$/, '');
  }
  // Fallback éventuel Next.js / Node
  const nodeEnv = (globalThis as unknown as { process?: { env?: Record<string, string> } })?.process?.env;
  if (nodeEnv?.NEXT_PUBLIC_NEXUS_API_URL) {
    return nodeEnv.NEXT_PUBLIC_NEXUS_API_URL.replace(/\/$/, '');
  }
  return 'https://nexus-agency-1.onrender.com/api/v1';
}

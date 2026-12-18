// Mock switch. A public variable injected at build time (only NEXT_PUBLIC_ prefixed
// variables are readable in the browser).
// On Vercel, setting NEXT_PUBLIC_MOCK=1 makes the whole site use the mock, with no backend.
export const MOCK = process.env.NEXT_PUBLIC_MOCK === "1";

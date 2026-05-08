export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export function hasGeminiKey(): boolean {
  return (
    !!process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
  );
}

export function isDemoMode(): boolean {
  return (
    process.env.DEMO_MODE === "true" ||
    !process.env.NOTION_API_KEY ||
    process.env.NOTION_API_KEY === "secret_your_notion_api_key_here"
  );
}

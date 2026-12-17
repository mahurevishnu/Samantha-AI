
export async function onRequestGet() {
  return new Response(
    JSON.stringify({
      name: "Samantha AI",
      version: "2.0",
      status: "online",
      capabilities: {
        chatApi: true,
        openAI: true,
        gemini: true,
        localMemory: true,
        voice: "browser-supported",
        vision: "provider-dependent",
        offlineFallback: true
      },
      limitations: {
        autonomousExecution: false,
        nativeAndroidControl: false,
        cloudMemory: false
      }
    }),
    {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
      }
    }
  );
}

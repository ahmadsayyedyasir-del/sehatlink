// Loads the sentence model when the server starts, so the first patient does not wait.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { embed } = await import("./lib/triage/embed");
    // Not awaited: the server must not wait for the model to start answering.
    void embed("warm up").catch(() => {
      console.warn("The symptom model is not ready. Run: npm run model:download");
    });
  }
}

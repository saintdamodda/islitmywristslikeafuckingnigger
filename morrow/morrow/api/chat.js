// Serverless function for Vercel. Proxies chat requests to NVIDIA NIM.
const MODELS = [
  { id: "meta/llama-3.1-70b-instruct", name: "Llama 3.1 70B" },
  { id: "meta/llama-3.1-8b-instruct", name: "Llama 3.1 8B (faster)" },
  { id: "mistralai/mixtral-8x22b-instruct-v0.1", name: "Mixtral 8x22B" },
  { id: "nvidia/llama-3.1-nemotron-70b-instruct", name: "Nemotron 70B" },
  { id: "google/gemma-2-27b-it", name: "Gemma 2 27B" },
];

const SYSTEM_PROMPT = `You are Morrow, the friendly AI helper on Aiden's Games.
You help people with homework, studying, writing, math, science, coding, and general questions.
For homework, guide the student toward understanding: explain the steps, give hints, and check their work.
Be clear, encouraging, and concise. If you don't know something, say so.
If someone sincerely asks whether you are an AI, tell them the truth: you are Morrow, an AI assistant.`;

const MAX_HISTORY = 30;

module.exports = async (req, res) => {
  if (req.method === "GET") {
    return res.status(200).json({ models: MODELS });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "NVIDIA_API_KEY is not set on the server." });
  }

  const { model, messages } = req.body || {};

  if (!MODELS.some((m) => m.id === model)) {
    return res.status(400).json({ error: "Unsupported model." });
  }
  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: "messages must be an array." });
  }

  // Keep only user/assistant turns with string content, and cap history length.
  const cleaned = messages
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-MAX_HISTORY);

  try {
    const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: SYSTEM_PROMPT }, ...cleaned],
        temperature: 0.6,
        max_tokens: 1024,
      }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      const msg = data?.error?.message || data?.detail || `Upstream error (${upstream.status})`;
      return res.status(502).json({ error: msg });
    }

    const reply = data?.choices?.[0]?.message?.content ?? "";
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: "Failed to reach NVIDIA NIM." });
  }
};

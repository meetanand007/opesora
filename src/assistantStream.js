export function filterCloudHistory(messages) {
  return (Array.isArray(messages) ? messages : [])
    .filter((item) => {
      if (item?.role === "user") return true;
      if (item?.role !== "assistant") return false;
      return item.kind !== "personal" && !String(item.kind || "").startsWith("action");
    })
    .slice(-10)
    .map((item) => ({ role: item.role, content: item.text }));
}

export function extractChatDelta(payload) {
  if (!payload || typeof payload !== "object") return "";
  if (payload.error) throw new Error(typeof payload.error === "string" ? payload.error : "The AI service returned an error.");
  const content = payload.choices?.[0]?.delta?.content;
  return typeof content === "string" ? content : "";
}

export async function streamAssistantReply({ supabase, messages, context = "", onToken = () => {}, signal }) {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error("We couldn't verify your sign-in. Please sign in again.");
  const token = data?.session?.access_token;
  if (!token) throw new Error("Sign in to use cloud AI. Your offline assistant is still available.");

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ messages, context }),
    signal
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const error = new Error(payload.error || "Opesora AI couldn't complete that reply.");
    error.status = response.status;
    throw error;
  }
  if (!response.body) throw new Error("This browser doesn't support streaming chat responses.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let answer = "";

  const consumeLine = (line) => {
    if (!line.startsWith("data:")) return;
    const raw = line.slice(5).trim();
    if (!raw || raw === "[DONE]") return;
    let payload;
    try { payload = JSON.parse(raw); } catch { return; }
    const tokenText = extractChatDelta(payload);
    if (tokenText) {
      answer += tokenText;
      onToken(answer);
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      lines.forEach(consumeLine);
      if (done) break;
    }
    if (buffer) consumeLine(buffer);
  } finally {
    reader.releaseLock();
  }

  if (!answer.trim()) throw new Error("Opesora AI returned an empty reply. Please try again.");
  return answer.trim();
}

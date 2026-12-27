const MAX_EXCERPT_LENGTH = 620;

export function buildKnowledgeFallback(sources = []) {
  const lead = sources[0];
  const passage = String(lead?.excerpt || "").trim();
  if (!lead || !passage) {
    return "I couldn't find a close match in the current India-focused financial knowledge library. Try asking about budgeting, UPI safety, payment fraud, saving, borrowing or investment risks.";
  }
  const concise = passage.length > MAX_EXCERPT_LENGTH
    ? passage.slice(0, MAX_EXCERPT_LENGTH - 3).replace(/\s+\S*$/, "") + "…"
    : passage;
  return `Here's the relevant guidance I found: ${concise}\n\nThis is a summary of the linked ${lead.source || "reference"} material, not personalised financial advice. You can enable on-device AI for a more conversational response.`;
}

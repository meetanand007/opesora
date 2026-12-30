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

export function localConversationReply(question) {
  const text = String(question || "").trim().toLowerCase().replace(/[.!?,]+$/g, "");
  if (/^(hi|hii+|hello|hey|heyy+|hiya|yo|good morning|good afternoon|good evening)$/.test(text)) {
    return "Hey! 👋 I'm here. You can ask me about your budget, spending, saving, or Indian payment safety. I can also help prepare expense and budget changes for you to review.";
  }
  if (/^(thanks|thank you|thankyou|thx)$/.test(text)) {
    return "You're welcome! 😊 What would you like to work on next?";
  }
  if (/^(who are you|what are you)$/.test(text)) {
    return "I'm Opesora, your student-friendly money companion. I can explain financial topics, help review your budget, and prepare changes for your approval.";
  }
  return null;
}

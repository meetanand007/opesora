import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const model = new Supabase.ai.Session("gte-small");
const knowledgeBase = [
  {
    slug: "student-budgeting-basics",
    title: "Budgeting basics for students",
    topic: "budgeting",
    source_name: "Reserve Bank of India — Financial Education",
    source_url: "https://www.rbi.org.in/financialeducation/",
    content: "A budget is a simple plan for income and spending over a chosen period. Start by listing money expected from allowances, scholarships, part-time work or other sources. Record fixed commitments first, such as rent, transport, fees and subscriptions. Then estimate flexible spending such as food, shopping and entertainment. Compare the plan with actual expenses regularly and adjust it when circumstances change. Separate needs from wants without treating every enjoyable purchase as wrong. A budget is a guide for making informed choices, not a punishment. These are general financial-literacy principles; Opesora should calculate personal totals from the signed-in user's own records."
  },
  {
    slug: "upi-payment-safety",
    title: "UPI payment safety",
    topic: "upi_safety",
    source_name: "National Payments Corporation of India — UPI FAQs",
    source_url: "https://www.npci.org.in/what-we-do/upi/faqs",
    content: "A UPI PIN is a confidential passcode used to authorise bank transactions. Never share a UPI PIN or OTP with another person, including someone claiming to be bank or app support. Check the payee and amount before approving a payment. A request to receive money does not require you to disclose your PIN. Enter the PIN only in the genuine UPI app's authorisation screen. If a request or payment looks unfamiliar, decline it and contact the bank or payment app through its official support channel."
  },
  {
    slug: "upi-collect-requests",
    title: "Understanding UPI collect requests",
    topic: "upi_safety",
    source_name: "National Payments Corporation of India — UPI FAQs",
    source_url: "https://www.npci.org.in/what-we-do/upi/faqs",
    content: "A UPI collect request asks the recipient to approve a payment. Review who raised the request, the amount and the purpose before approving it. Approving a collect request with a UPI PIN authorises money to be debited; it is not a step required simply to receive money. Do not approve unexpected collect requests, prize claims, refunds or requests from strangers. If money is debited but the recipient does not receive it, check the transaction status and raise a complaint through the UPI app or your bank."
  },
  {
    slug: "digital-payment-fraud",
    title: "Recognising digital payment fraud",
    topic: "fraud_prevention",
    source_name: "Reserve Bank of India — BE(A)WARE",
    source_url: "https://www.rbi.org.in/commonman/Upload/english/Content/PDFs/English%20BEAWARE.pdf",
    content: "Common digital-payment risks include impersonation, phishing links, fake customer-care numbers, suspicious apps and messages that create urgency. Do not share passwords, card details, CVV, OTP or UPI PIN. Avoid financial transactions on public or untrusted Wi-Fi. Do not install remote-access apps at the request of an unknown caller. Verify support contact details using the bank's official website or app. If you suspect fraud, contact your bank immediately and report the incident through official channels. Never rely on a message or caller's claimed identity alone."
  },
  {
    slug: "saving-and-emergency-funds",
    title: "Building a saving habit and emergency buffer",
    topic: "saving",
    source_name: "Reserve Bank of India — FAME financial awareness material",
    source_url: "https://www.rbi.org.in/FinancialEducation/fame.aspx",
    content: "Saving means setting aside part of available money for a future need or goal. A practical habit is to decide on a small, realistic amount after essential commitments and move it aside consistently when money arrives. An emergency buffer is intended for unexpected necessary costs, not routine discretionary purchases. The right amount depends on a person's circumstances, so avoid treating a fixed target as universal. Keep short-term emergency money accessible and understand the terms, risks and access conditions of any account or product used."
  },
  {
    slug: "borrowing-and-credit-discipline",
    title: "Borrowing and credit discipline",
    topic: "credit",
    source_name: "Reserve Bank of India — Financial Education",
    source_url: "https://www.rbi.org.in/financialeducation/",
    content: "Borrowing creates a repayment obligation. Before taking credit, understand the amount received, interest rate, fees, repayment schedule, late-payment consequences and total amount payable. Compare the repayment with reliable income rather than assuming future money will arrive. Missing repayments can create additional costs and affect credit history. Be cautious of instant-loan apps or lenders whose identity, terms or permissions are unclear. Read the lender's official agreement and use regulated channels. This is educational information, not a recommendation to borrow or choose a particular product."
  },
  {
    slug: "investing-risk-and-scams",
    title: "Investment risk and avoiding unrealistic promises",
    topic: "investor_education",
    source_name: "SEBI Investor Education",
    source_url: "https://investor.sebi.gov.in/",
    content: "Investments involve different levels of risk, and returns are not guaranteed. Understand the product, its costs, liquidity, time horizon and the possibility of losing money before making a decision. Be sceptical of guaranteed high returns, pressure to act immediately, unsolicited tips and unregistered intermediaries. Verify investment professionals and entities through official regulator resources. A student expense tracker should explain basic concepts and risks, not make personalised investment recommendations or promise returns."
  },
  {
    slug: "failed-upi-transaction-help",
    title: "What to do when a UPI transaction fails or is pending",
    topic: "upi_support",
    source_name: "National Payments Corporation of India — UPI FAQs",
    source_url: "https://www.npci.org.in/what-we-do/upi/faqs",
    content: "A UPI transaction may show pending when confirmation is delayed, including because of an issue at the beneficiary bank. Check the transaction status in the UPI app and review the bank message or statement before trying again, to avoid paying twice. For a failed or disputed transaction, use the complaint or help option in the UPI app or contact the bank through official channels. Keep the transaction reference and relevant details. Do not share your PIN or OTP with anyone offering to resolve the issue."
  }
];

async function makeEmbedding(text: string): Promise<number[]> {
  const result = await model.run(text, { mean_pool: true, normalize: true });
  const vector = Array.from(result as Iterable<number>);
  if (vector.length !== 384) throw new Error("Unexpected embedding dimensions.");
  return vector;
}

async function ensureKnowledgeBase(admin: ReturnType<typeof createClient>) {
  const { data: existing, error: readError } = await admin
    .from("financial_knowledge")
    .select("slug")
    .not("slug", "is", null);

  if (readError) throw readError;
  const known = new Set((existing ?? []).map((row: { slug: string }) => row.slug));
  const missing = knowledgeBase.filter((doc) => !known.has(doc.slug));

  for (const doc of missing) {
    const embedding = await makeEmbedding(doc.title + ". " + doc.content);
    const { error } = await admin.from("financial_knowledge").upsert({
      ...doc,
      country_code: "IN",
      language_code: "en",
      is_published: true,
      embedding: JSON.stringify(embedding),
      metadata: { audience: "college_students", reviewed_source: doc.source_name },
      updated_at: new Date().toISOString(),
    }, { onConflict: "slug" });
    if (error) throw error;
  }

  return { inserted: missing.length, total: knowledgeBase.length };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: corsHeaders },
    );
  }

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return Response.json(
        { error: "Sign in to search Opesora's financial knowledge." },
        { status: 401, headers: corsHeaders },
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error("Supabase environment is not configured.");
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: authError } = await userClient.auth.getUser();
    if (authError || !userData.user) {
      return Response.json(
        { error: "Your session is invalid or expired. Please sign in again." },
        { status: 401, headers: corsHeaders },
      );
    }

    const body = await req.json().catch(() => ({}));
    const query = typeof body.query === "string" ? body.query.trim() : "";
    if (!query || query.length > 1000) {
      return Response.json(
        { error: "Provide a question between 1 and 1000 characters." },
        { status: 400, headers: corsHeaders },
      );
    }

    const requestedCount = Number(body.match_count ?? 5);
    const matchCount = Number.isFinite(requestedCount)
      ? Math.min(Math.max(Math.floor(requestedCount), 1), 8)
      : 5;
    const topic = typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim().slice(0, 80)
      : null;

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const seed = await ensureKnowledgeBase(admin);

    const embedding = await makeEmbedding(query);
    const { data, error } = await userClient.rpc("search_financial_knowledge", {
      query_embedding: JSON.stringify(embedding),
      match_count: matchCount,
      filter_topic: topic,
      filter_country: "IN",
    });

    if (error) {
      console.error("Knowledge search failed:", error.message);
      return Response.json(
        { error: "Knowledge search is temporarily unavailable." },
        { status: 500, headers: corsHeaders },
      );
    }

    return Response.json(
      {
        query,
        results: data ?? [],
        knowledge_base: { seeded: seed.inserted > 0, total_documents: seed.total },
        source: "opesora_india_financial_knowledge",
        answer_generation: "not_configured",
      },
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Opesora knowledge search error:", error);
    return Response.json(
      { error: "Unable to complete the knowledge search right now." },
      { status: 500, headers: corsHeaders },
    );
  }
});
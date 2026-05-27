import { getConversations, saveConversations } from "@/lib/store";

export async function GET() {
  const conversations = await getConversations();
  return Response.json({ conversations });
}

export async function POST(request) {
  const { agentIds, text } = await request.json();

  if (!Array.isArray(agentIds) || agentIds.length === 0 || !text?.trim()) {
    return Response.json({ error: "Missing message fields" }, { status: 400 });
  }

  const conversations = await getConversations();
  const userMessage = { from: "user", text: text.trim(), at: new Date().toISOString() };

  for (const agentId of agentIds) {
    const history = conversations[agentId] ?? [];
    conversations[agentId] = [...history, userMessage];
  }

  await saveConversations(conversations);

  return Response.json({ conversations });
}

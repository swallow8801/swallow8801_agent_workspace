import { getAgents, saveAgents } from "@/lib/store";

export async function GET() {
  const agents = await getAgents();
  return Response.json({ agents });
}

export async function PUT(request) {
  const nextAgent = await request.json();
  const agents = await getAgents();
  const index = agents.findIndex((agent) => agent.id === nextAgent.id);

  if (index === -1) {
    return Response.json({ error: "Agent not found" }, { status: 404 });
  }

  const updated = {
    ...agents[index],
    ...nextAgent,
    id: agents[index].id
  };

  const nextAgents = [...agents];
  nextAgents[index] = updated;
  await saveAgents(nextAgents);

  return Response.json({ agent: updated });
}

export async function POST(request) {
  const newAgent = await request.json();
  const agents = await getAgents();
  const id =
    newAgent.id ||
    `${newAgent.name || "agent"}-${Date.now()}`
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/gi, "-")
      .replace(/^-|-$/g, "");

  const agent = {
    id,
    name: newAgent.name || "새 에이전트",
    role: newAgent.role || "역할 미정",
    status: newAgent.status || "available",
    accent: newAgent.accent || "#48d7ff",
    desk: newAgent.desk || "Agent Station",
    prompt: newAgent.prompt || "You are a helpful development agent.",
    profileImage: "",
    bodyImage: "",
    specialties: newAgent.specialties || [],
    greeting: newAgent.greeting || "안녕하세요. 어떤 일을 도와드릴까요?"
  };

  const nextAgents = [...agents, agent];
  await saveAgents(nextAgents);

  return Response.json({ agent });
}

export async function DELETE(request) {
  const { id } = await request.json();
  const agents = await getAgents();
  const nextAgents = agents.filter((agent) => agent.id !== id);

  if (nextAgents.length === agents.length) {
    return Response.json({ error: "Agent not found" }, { status: 404 });
  }

  await saveAgents(nextAgents);
  return Response.json({ agents: nextAgents });
}

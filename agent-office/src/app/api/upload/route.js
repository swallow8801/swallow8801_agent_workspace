import { getAgents, saveAgents, safeUploadName, uploadDiskPath, uploadPublicPath } from "@/lib/store";
import { promises as fs } from "fs";

export async function POST(request) {
  const formData = await request.formData();
  const file = formData.get("file");
  const agentId = formData.get("agentId");
  const imageType = formData.get("imageType");

  if (!file || !agentId || !["profileImage", "bodyImage"].includes(imageType)) {
    return Response.json({ error: "Invalid upload request" }, { status: 400 });
  }

  const agents = await getAgents();
  const index = agents.findIndex((agent) => agent.id === agentId);
  if (index === -1) {
    return Response.json({ error: "Agent not found" }, { status: 404 });
  }

  const filename = safeUploadName(agentId, file.name);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(uploadDiskPath(filename), buffer);

  const publicPath = uploadPublicPath(filename);
  const nextAgents = [...agents];
  nextAgents[index] = {
    ...nextAgents[index],
    [imageType]: publicPath
  };
  await saveAgents(nextAgents);

  return Response.json({ agent: nextAgents[index], path: publicPath });
}

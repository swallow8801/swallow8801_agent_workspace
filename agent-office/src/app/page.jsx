"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bot,
  Check,
  ChevronRight,
  CircuitBoard,
  ImagePlus,
  MessageSquare,
  Plus,
  Save,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  User,
  Users,
  X
} from "lucide-react";

const emptyAgent = {
  name: "",
  role: "",
  status: "available",
  accent: "#48d7ff",
  prompt: "",
  greeting: "",
  specialtiesText: ""
};

const bodyCrop = {
  width: 800,
  height: 1280
};

function getContainedImageRect(containerWidth, containerHeight, imageWidth, imageHeight) {
  const scale = Math.min(containerWidth / imageWidth, containerHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    x: (containerWidth - width) / 2,
    y: (containerHeight - height) / 2,
    width,
    height
  };
}

const opsPanels = [
  { title: "세션", value: "Resume", detail: "개별/팀 대화 이어가기" },
  { title: "작업 큐", value: "3", detail: "대기 중인 개발 태스크" },
  { title: "툴 로그", value: "Ready", detail: "파일/쉘/브라우저 호출 기록" },
  { title: "품질 게이트", value: "Review", detail: "완료 전 리뷰 체크" },
  { title: "토큰/비용", value: "Budget", detail: "에이전트별 사용량 추적" },
  { title: "메모리", value: "Context", detail: "프로젝트 규칙과 선호 저장" }
];

const taskQueue = [
  { title: "UI 상태 분리", owner: "서연", state: "진행 준비" },
  { title: "API 저장 구조 점검", owner: "도윤", state: "대기" },
  { title: "업로드 플로우 테스트", owner: "민서", state: "검증 필요" }
];

function initials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function statusLabel(status) {
  if (status === "focus") return "집중";
  if (status === "away") return "자리비움";
  return "대기";
}

function toDraft(agent) {
  return {
    ...agent,
    specialtiesText: (agent.specialties ?? []).join(", ")
  };
}

function fromDraft(draft) {
  return {
    ...draft,
    specialties: draft.specialtiesText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  };
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

export default function Home() {
  const [agents, setAgents] = useState([]);
  const [conversations, setConversations] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [summonedIds, setSummonedIds] = useState([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [viewMode, setViewMode] = useState("activity");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState("manage");
  const [draft, setDraft] = useState(null);
  const [newAgent, setNewAgent] = useState(emptyAgent);
  const [isSaving, setIsSaving] = useState(false);
  const [crop, setCrop] = useState(null);
  const [cropDrag, setCropDrag] = useState(null);
  const [cropPreview, setCropPreview] = useState("");

  useEffect(() => {
    async function load() {
      const [agentsRes, conversationsRes] = await Promise.all([
        fetch("/api/agents"),
        fetch("/api/conversations")
      ]);
      const agentsData = await agentsRes.json();
      const conversationData = await conversationsRes.json();
      setAgents(agentsData.agents);
      setConversations(conversationData.conversations);
      setSelectedId(agentsData.agents[0]?.id ?? "");
    }

    load();
  }, []);

  const selectedAgent = agents.find((agent) => agent.id === selectedId) ?? agents[0];
  const multiAgents = agents.filter((agent) => summonedIds.includes(agent.id));
  const messageTargetIds =
    viewMode === "multi"
      ? summonedIds
      : viewMode === "chat" && selectedAgent
        ? [selectedAgent.id]
        : [];

  const visibleAgents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return agents;
    return agents.filter((agent) =>
      [agent.name, agent.role, ...(agent.specialties ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    );
  }, [agents, query]);

  const activeMessages = useMemo(() => {
    if (!selectedAgent) return [];
    return conversations[selectedAgent.id] ?? [{ from: "agent", text: selectedAgent.greeting }];
  }, [conversations, selectedAgent]);

  const statusCounts = useMemo(
    () => ({
      available: agents.filter((agent) => agent.status === "available").length,
      focus: agents.filter((agent) => agent.status === "focus").length,
      away: agents.filter((agent) => agent.status === "away").length
    }),
    [agents]
  );

  useEffect(() => {
    if (selectedAgent) setDraft(toDraft(selectedAgent));
  }, [selectedAgent?.id]);

  useEffect(() => {
    let cancelled = false;

    async function renderPreview() {
      if (!crop?.url || !crop?.box) {
        setCropPreview("");
        return;
      }

      const image = await loadImage(crop.url);
      if (cancelled) return;

      const canvas = document.createElement("canvas");
      canvas.width = 250;
      canvas.height = 400;
      const context = canvas.getContext("2d");
      const sourceX = (crop.box.x / 100) * image.width;
      const sourceY = (crop.box.y / 100) * image.height;
      const sourceWidth = (crop.box.w / 100) * image.width;
      const sourceHeight = (crop.box.h / 100) * image.height;

      const backgroundScale = Math.max(canvas.width / image.width, canvas.height / image.height);
      const backgroundWidth = image.width * backgroundScale;
      const backgroundHeight = image.height * backgroundScale;
      context.filter = "blur(12px) brightness(0.55)";
      context.drawImage(
        image,
        (canvas.width - backgroundWidth) / 2,
        (canvas.height - backgroundHeight) / 2,
        backgroundWidth,
        backgroundHeight
      );
      context.filter = "none";
      context.fillStyle = "rgba(7, 11, 17, 0.26)";
      context.fillRect(0, 0, canvas.width, canvas.height);

      const foregroundScale = Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight);
      const foregroundWidth = sourceWidth * foregroundScale;
      const foregroundHeight = sourceHeight * foregroundScale;
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        (canvas.width - foregroundWidth) / 2,
        (canvas.height - foregroundHeight) / 2,
        foregroundWidth,
        foregroundHeight
      );
      setCropPreview(canvas.toDataURL("image/png"));
    }

    renderPreview();

    return () => {
      cancelled = true;
    };
  }, [crop?.url, crop?.box?.x, crop?.box?.y, crop?.box?.w, crop?.box?.h]);

  function selectAgent(agent) {
    setSelectedId(agent.id);
    setDraft(toDraft(agent));
  }

  function openSettings(tab = "manage") {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }

  function toggleSummon(agentId) {
    setSummonedIds((current) =>
      current.includes(agentId) ? current.filter((id) => id !== agentId) : [...current, agentId]
    );
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!message.trim() || messageTargetIds.length === 0) return;

    const text = message.trim();
    setMessage("");

    const optimistic = { from: "user", text, at: new Date().toISOString() };
    setConversations((current) => {
      const next = { ...current };
      for (const id of messageTargetIds) next[id] = [...(next[id] ?? []), optimistic];
      return next;
    });

    const response = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agentIds: messageTargetIds, text })
    });
    const data = await response.json();
    setConversations(data.conversations);
  }

  async function saveDraft() {
    if (!draft) return;
    setIsSaving(true);
    const response = await fetch("/api/agents", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fromDraft(draft))
    });
    const data = await response.json();
    setAgents((current) => current.map((agent) => (agent.id === data.agent.id ? data.agent : agent)));
    setDraft(toDraft(data.agent));
    setIsSaving(false);
  }

  async function createAgent(event) {
    event.preventDefault();
    setIsSaving(true);
    const response = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fromDraft(newAgent))
    });
    const data = await response.json();
    setAgents((current) => [...current, data.agent]);
    setSelectedId(data.agent.id);
    setDraft(toDraft(data.agent));
    setNewAgent(emptyAgent);
    setSettingsTab("manage");
    setViewMode("chat");
    setIsSaving(false);
  }

  async function deleteSelectedAgent() {
    if (!draft || agents.length <= 1) return;
    const response = await fetch("/api/agents", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: draft.id })
    });
    const data = await response.json();
    setAgents(data.agents);
    setSummonedIds((current) => current.filter((id) => id !== draft.id));
    setSelectedId(data.agents[0]?.id ?? "");
  }

  async function uploadFile(file, imageType) {
    if (!file || !selectedAgent) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("agentId", selectedAgent.id);
    formData.append("imageType", imageType);

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData
    });
    const data = await response.json();
    setAgents((current) => current.map((agent) => (agent.id === data.agent.id ? data.agent : agent)));
    setDraft(toDraft(data.agent));
  }

  function openBodyCrop(file) {
    if (!file) return;
    setCrop({
      file,
      url: URL.createObjectURL(file),
      box: { x: 20, y: 8, w: 60, h: 84 }
    });
  }

  async function applyBodyCrop() {
    if (!crop) return;

    const outputWidth = bodyCrop.width;
    const outputHeight = bodyCrop.height;
    const image = await loadImage(crop.url);
    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, outputWidth, outputHeight);

    const cropBox = crop.box;
    const sourceX = (cropBox.x / 100) * image.width;
    const sourceY = (cropBox.y / 100) * image.height;
    const sourceWidth = (cropBox.w / 100) * image.width;
    const sourceHeight = (cropBox.h / 100) * image.height;

    const backgroundScale = Math.max(outputWidth / image.width, outputHeight / image.height);
    const backgroundWidth = image.width * backgroundScale;
    const backgroundHeight = image.height * backgroundScale;
    context.filter = "blur(28px) brightness(0.55)";
    context.drawImage(
      image,
      (outputWidth - backgroundWidth) / 2,
      (outputHeight - backgroundHeight) / 2,
      backgroundWidth,
      backgroundHeight
    );
    context.filter = "none";
    context.fillStyle = "rgba(7, 11, 17, 0.26)";
    context.fillRect(0, 0, outputWidth, outputHeight);

    const foregroundScale = Math.min(outputWidth / sourceWidth, outputHeight / sourceHeight);
    const foregroundWidth = sourceWidth * foregroundScale;
    const foregroundHeight = sourceHeight * foregroundScale;
    context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      (outputWidth - foregroundWidth) / 2,
      (outputHeight - foregroundHeight) / 2,
      foregroundWidth,
      foregroundHeight
    );

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png", 0.95));
    const croppedFile = new File([blob], `body-${Date.now()}.png`, { type: "image/png" });
    await uploadFile(croppedFile, "bodyImage");
    URL.revokeObjectURL(crop.url);
    setCrop(null);
  }

  function closeCrop() {
    if (crop?.url) URL.revokeObjectURL(crop.url);
    setCrop(null);
    setCropDrag(null);
    setCropPreview("");
  }

  function startCropDrag(mode, event) {
    event.preventDefault();
    event.stopPropagation();
    const editor = event.currentTarget.closest(".crop-editor");
    const image = editor.querySelector("img");
    const rect = image.getBoundingClientRect();
    setCropDrag({
      mode,
      rect,
      startX: event.clientX,
      startY: event.clientY,
      startBox: { ...crop.box }
    });
  }

  function moveCropBox(event) {
    if (!cropDrag || !crop) return;
    const dx = ((event.clientX - cropDrag.startX) / cropDrag.rect.width) * 100;
    const dy = ((event.clientY - cropDrag.startY) / cropDrag.rect.height) * 100;
      const minSize = 18;
      let next = { ...cropDrag.startBox };

    if (cropDrag.mode === "move") {
      next.x = Math.max(0, Math.min(100 - next.w, cropDrag.startBox.x + dx));
      next.y = Math.max(0, Math.min(100 - next.h, cropDrag.startBox.y + dy));
    } else {
      next.w = Math.max(minSize, Math.min(100 - next.x, cropDrag.startBox.w + dx));
      next.h = Math.max(minSize, Math.min(100 - next.y, cropDrag.startBox.h + dy));
    }

    setCrop({ ...crop, box: next });
  }

  async function initializeCropImage(event) {
    if (!crop) return;
    const image = event.currentTarget;
    const editor = image.closest(".crop-editor");
    const editorRect = editor.getBoundingClientRect();
    const contained = getContainedImageRect(editorRect.width, editorRect.height, image.naturalWidth, image.naturalHeight);
    setCrop((current) => ({
      ...current,
      imageRect: contained,
      box: {
        x: 20,
        y: 8,
        w: 60,
        h: 84
      }
    }));
  }

  return (
    <main className="office-shell">
      <aside className="guild-panel">
        <div className="brand">
          <div className="brand-mark">
            <CircuitBoard size={22} />
          </div>
          <div>
            <p>AI Development Lab</p>
            <h1>Agent Office</h1>
          </div>
        </div>

        <button className="me-row" type="button">
          <span className="avatar user-avatar">
            <User size={18} />
          </span>
          <span className="agent-row-main">
            <strong>나 &lt;</strong>
            <small>개발자 / 오너</small>
          </span>
        </button>

        <label className="search-box">
          <Search size={16} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="에이전트 검색" />
        </label>

        <div className="sidebar-actions">
          <button type="button" onClick={() => openSettings("manage")}>
            <Settings size={15} />
            에이전트 관리
          </button>
          <button type="button" onClick={() => openSettings("add")}>
            <Plus size={15} />
            에이전트 추가
          </button>
        </div>

        <div className="section-title">
          <Users size={15} />
          <span>개발 에이전트</span>
        </div>

        <div className="agent-list">
          {visibleAgents.map((agent) => (
            <button
              className={`agent-row ${selectedAgent?.id === agent.id ? "active" : ""}`}
              key={agent.id}
              onClick={() => selectAgent(agent)}
              type="button"
            >
              <span className="avatar" style={{ "--accent": agent.accent }}>
                {agent.profileImage ? <img src={agent.profileImage} alt="" /> : initials(agent.name)}
              </span>
              <span className="agent-row-main">
                <strong>{agent.name}</strong>
                <small>{agent.role}</small>
              </span>
              <span className={`status ${agent.status}`}>{statusLabel(agent.status)}</span>
            </button>
          ))}
        </div>
      </aside>

      <section className="chat-panel">
        <header className="chat-header">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} />
              Agent Workspace
            </span>
            <h2>
              {viewMode === "activity" && "활동 상태"}
              {viewMode === "chat" && (selectedAgent?.name ?? "개별 채팅")}
              {viewMode === "multi" && "멀티 에이전트"}
            </h2>
          </div>
          <button className="icon-button" onClick={() => openSettings("manage")} type="button" aria-label="설정">
            <Settings size={19} />
          </button>
        </header>

        <div className="main-tabs">
          <button className={viewMode === "activity" ? "active" : ""} onClick={() => setViewMode("activity")} type="button">
            <Activity size={15} />
            활동 상태
          </button>
          <button className={viewMode === "chat" ? "active" : ""} onClick={() => setViewMode("chat")} type="button">
            <MessageSquare size={15} />
            개별 채팅
          </button>
          <button className={viewMode === "multi" ? "active" : ""} onClick={() => setViewMode("multi")} type="button">
            <Users size={15} />
            멀티 에이전트
          </button>
        </div>

        {viewMode === "activity" && (
          <div className="activity-view">
            <div className="status-summary">
              <div>
                <strong>{agents.length}</strong>
                <span>전체</span>
              </div>
              <div>
                <strong>{statusCounts.available}</strong>
                <span>대기</span>
              </div>
              <div>
                <strong>{statusCounts.focus}</strong>
                <span>집중</span>
              </div>
              <div>
                <strong>{statusCounts.away}</strong>
                <span>자리비움</span>
              </div>
            </div>
            <div className="ops-overview">
              {opsPanels.map((panel) => (
                <div key={panel.title}>
                  <span>{panel.title}</span>
                  <strong>{panel.value}</strong>
                  <p>{panel.detail}</p>
                </div>
              ))}
            </div>
            <div className="task-queue">
              <div className="task-queue-header">
                <strong>작업 큐</strong>
                <span>운영 패널 초안</span>
              </div>
              {taskQueue.map((task) => (
                <div className="task-row" key={task.title}>
                  <span>{task.title}</span>
                  <small>{task.owner}</small>
                  <b>{task.state}</b>
                </div>
              ))}
            </div>
            <div className="activity-grid">
              {agents.map((agent) => (
                <button
                  className="activity-card"
                  key={agent.id}
                  onClick={() => {
                    selectAgent(agent);
                    setViewMode("chat");
                  }}
                  type="button"
                  style={{ "--accent": agent.accent }}
                >
                  <span className="avatar" style={{ "--accent": agent.accent }}>
                    {agent.profileImage ? <img src={agent.profileImage} alt="" /> : initials(agent.name)}
                  </span>
                  <strong>{agent.name}</strong>
                  <small>{agent.role}</small>
                  <span className={`status ${agent.status}`}>{statusLabel(agent.status)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {viewMode === "chat" && (
          <>
            <div className="single-chat-bar">
              <span>{selectedAgent?.role}</span>
              <button type="button" onClick={() => openSettings("manage")}>
                설정 수정
              </button>
            </div>
            <MessageList messages={activeMessages} selectedAgent={selectedAgent} />
            <Composer
              message={message}
              setMessage={setMessage}
              onSubmit={sendMessage}
              disabled={!selectedAgent}
              placeholder={`${selectedAgent?.name ?? "에이전트"}에게 메시지`}
            />
          </>
        )}

        {viewMode === "multi" && (
          <>
            <div className="summon-strip">
              {agents.map((agent) => (
                <button
                  className={`summon-chip ${summonedIds.includes(agent.id) ? "picked" : ""}`}
                  key={agent.id}
                  onClick={() => toggleSummon(agent.id)}
                  style={{ "--accent": agent.accent }}
                  type="button"
                >
                  {summonedIds.includes(agent.id) && <Check size={13} />}
                  {agent.name}
                </button>
              ))}
            </div>
            <div className="multi-panel">
              <div className="multi-roster">
                {multiAgents.length === 0 ? (
                  <p>위에서 회의에 참여할 에이전트를 선택하세요.</p>
                ) : (
                  multiAgents.map((agent) => (
                    <span key={agent.id} style={{ "--accent": agent.accent }}>
                      {agent.name} · {agent.role}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="team-context">
              <div>
                <strong>협업 방식</strong>
                <p>선택한 에이전트가 같은 컨텍스트를 보고 순차적으로 의견을 내는 구조로 확장 예정입니다.</p>
              </div>
              <div>
                <strong>@멘션 라우팅</strong>
                <p>@에이전트이름, @team, @나 같은 호출 규칙을 붙이면 단체 채팅이 덜 혼잡해집니다.</p>
              </div>
              <div>
                <strong>공유 메모리</strong>
                <p>프로젝트 규칙, 코드 스타일, 최근 결정사항을 팀 프롬프트로 주입할 수 있게 만들 수 있습니다.</p>
              </div>
            </div>
            <MessageList messages={activeMessages} selectedAgent={selectedAgent} />
            <Composer
              message={message}
              setMessage={setMessage}
              onSubmit={sendMessage}
              disabled={summonedIds.length === 0}
              placeholder="선택한 에이전트들에게 메시지"
            />
          </>
        )}
      </section>

      <aside className={`visual-panel ${viewMode === "chat" ? "chat-focus" : ""}`}>
        <div className="visual-header">
          <span className="profile-portrait" style={{ "--accent": selectedAgent?.accent }}>
            {selectedAgent?.profileImage ? <img src={selectedAgent.profileImage} alt="" /> : initials(selectedAgent?.name)}
          </span>
          <div>
            <span className="eyebrow">Selected Agent</span>
            <h3>{selectedAgent?.name ?? "에이전트"}</h3>
            <p>{selectedAgent?.role}</p>
          </div>
          <span className={`status ${selectedAgent?.status}`}>{statusLabel(selectedAgent?.status)}</span>
        </div>
        <div className="character-stage">
          <div className="holo-pad" style={{ "--accent": selectedAgent?.accent }} />
          {selectedAgent?.bodyImage ? (
            <img className="body-image" src={selectedAgent.bodyImage} alt="" />
          ) : (
            <div className="body-placeholder" style={{ "--accent": selectedAgent?.accent }}>
              <Bot size={78} />
              <span>{selectedAgent ? initials(selectedAgent.name) : "AO"}</span>
            </div>
          )}
        </div>
        <div className="dialogue-card">
          <strong>{selectedAgent?.role}</strong>
          <p>{selectedAgent?.greeting}</p>
          <div className="specialties">
            {selectedAgent?.specialties?.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
          <div className="agent-side-actions">
            <button type="button" onClick={() => setViewMode("chat")}>개별 채팅</button>
            <button type="button" onClick={() => openSettings("manage")}>프로필 편집</button>
          </div>
        </div>
        <div className="ops-card">
          <div className="ops-card-header">
            <strong>Agent Ops</strong>
            <span>준비됨</span>
          </div>
          <div className="ops-metrics">
            <div>
              <b>{conversations[selectedAgent?.id]?.length ?? 0}</b>
              <small>메시지</small>
            </div>
            <div>
              <b>{selectedAgent?.specialties?.length ?? 0}</b>
              <small>전문영역</small>
            </div>
            <div>
              <b>{summonedIds.includes(selectedAgent?.id) ? "ON" : "OFF"}</b>
              <small>팀세션</small>
            </div>
          </div>
          <div className="ops-roadmap">
            <span>툴 호출 로그</span>
            <span>파일 첨부</span>
            <span>참조/출처</span>
            <span>작업 메모리</span>
            <span>세션 재개</span>
            <span>리뷰 게이트</span>
          </div>
        </div>
      </aside>

      {settingsOpen && draft && (
        <div className="settings-backdrop" onMouseDown={() => setSettingsOpen(false)}>
          <section className="settings-drawer" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <div>
                <span className="eyebrow">Agent Settings</span>
                <h2>{settingsTab === "add" ? "에이전트 추가" : "에이전트 관리"}</h2>
              </div>
              <button className="icon-button" onClick={() => setSettingsOpen(false)} type="button" aria-label="닫기">
                <ChevronRight size={20} />
              </button>
            </header>

            <div className="settings-tabs">
              <button className={settingsTab === "manage" ? "active" : ""} type="button" onClick={() => setSettingsTab("manage")}>
                에이전트 관리
              </button>
              <button className={settingsTab === "add" ? "active" : ""} type="button" onClick={() => setSettingsTab("add")}>
                에이전트 추가
              </button>
            </div>

            {settingsTab === "manage" ? (
              <>
                <AgentForm draft={draft} setDraft={setDraft} />
                <div className="upload-row">
                  <label className="upload-tile">
                    <ImagePlus size={20} />
                    프로필 이미지
                    <input type="file" accept="image/*" onChange={(event) => uploadFile(event.target.files?.[0], "profileImage")} />
                  </label>
                  <label className="upload-tile">
                    <ImagePlus size={20} />
                    전신 이미지 자르기
                    <input type="file" accept="image/*" onChange={(event) => openBodyCrop(event.target.files?.[0])} />
                  </label>
                </div>
                <div className="drawer-actions">
                  <button className="danger-button" onClick={deleteSelectedAgent} type="button" disabled={agents.length <= 1}>
                    <Trash2 size={17} />
                    삭제
                  </button>
                  <button className="save-button" onClick={saveDraft} type="button">
                    <Save size={18} />
                    {isSaving ? "저장 중" : "설정 저장"}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={createAgent}>
                <AgentForm draft={newAgent} setDraft={setNewAgent} />
                <button className="save-button add-save" type="submit">
                  <Plus size={18} />
                  {isSaving ? "추가 중" : "에이전트 추가"}
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {crop && (
        <div
          className="crop-backdrop"
          onPointerMove={moveCropBox}
          onPointerUp={() => setCropDrag(null)}
          onPointerLeave={() => setCropDrag(null)}
        >
          <section className="crop-modal">
            <header>
              <div>
                <span className="eyebrow">Body Image Crop</span>
                <h2>전신 이미지 자르기</h2>
              </div>
              <button className="icon-button" onClick={closeCrop} type="button" aria-label="닫기">
                <X size={19} />
              </button>
            </header>
            <div className="crop-layout">
              <div className="crop-editor">
                <img src={crop.url} alt="" draggable="false" onLoad={initializeCropImage} />
                <div
                  className="crop-box"
                  style={{
                    left: `${crop.imageRect?.x ?? 0}px`,
                    top: `${crop.imageRect?.y ?? 0}px`,
                    width: `${crop.imageRect?.width ?? 0}px`,
                    height: `${crop.imageRect?.height ?? 0}px`,
                    "--box-left": `${crop.box.x}%`,
                    "--box-top": `${crop.box.y}%`,
                    "--box-width": `${crop.box.w}%`,
                    "--box-height": `${crop.box.h}%`
                  }}
                >
                  <span className="crop-inner" onPointerDown={(event) => startCropDrag("move", event)}>
                    <span className="crop-handle" onPointerDown={(event) => startCropDrag("resize", event)} />
                  </span>
                </div>
              </div>
              <div className="crop-result">
                <span>미리보기</span>
                <div className="crop-result-frame">
                  {cropPreview && <img src={cropPreview} alt="" draggable="false" />}
                </div>
              </div>
            </div>
            <div className="crop-controls">
              <p>인물이 잘 보이게 자유롭게 선택하세요. 저장할 때 오른쪽 패널 비율에 맞춰 흐릿한 배경 여백을 자동으로 채웁니다.</p>
            </div>
            <button className="save-button crop-save" onClick={applyBodyCrop} type="button">
              <Save size={18} />
              자른 이미지 저장
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

function MessageList({ messages, selectedAgent }) {
  return (
    <div className="message-scroll">
      {messages.map((item, index) => (
        <div className={`message ${item.from}`} key={`${item.text}-${index}`}>
          <span>{item.from === "user" ? "You" : selectedAgent?.name}</span>
          <p>{item.text}</p>
        </div>
      ))}
      <div className="message agent muted">
        <span>System</span>
        <p>현재는 UI 우선 버전입니다. Claude API 연결 전이라 응답 생성은 다음 단계에서 붙이면 됩니다.</p>
      </div>
    </div>
  );
}

function Composer({ message, setMessage, onSubmit, disabled, placeholder }) {
  return (
    <form className="composer" onSubmit={onSubmit}>
      <MessageSquare size={19} />
      <input
        value={message}
        disabled={disabled}
        onChange={(event) => setMessage(event.target.value)}
        placeholder={disabled ? "먼저 에이전트를 선택하세요" : placeholder}
      />
      <button type="submit" aria-label="전송" disabled={disabled}>
        <Send size={18} />
      </button>
    </form>
  );
}

function AgentForm({ draft, setDraft }) {
  return (
    <div className="settings-grid">
      <label>
        이름
        <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
      </label>
      <label>
        역할
        <input value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })} />
      </label>
      <label>
        상태
        <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
          <option value="available">대기</option>
          <option value="focus">집중</option>
          <option value="away">자리비움</option>
        </select>
      </label>
      <label>
        강조 색상
        <input value={draft.accent} onChange={(event) => setDraft({ ...draft, accent: event.target.value })} />
      </label>
      <label className="wide">
        전문 영역
        <input
          value={draft.specialtiesText}
          onChange={(event) => setDraft({ ...draft, specialtiesText: event.target.value })}
          placeholder="쉼표로 구분해서 입력"
        />
      </label>
      <label className="wide">
        인사말
        <input value={draft.greeting} onChange={(event) => setDraft({ ...draft, greeting: event.target.value })} />
      </label>
      <label className="wide">
        시스템 프롬프트
        <textarea value={draft.prompt} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} />
      </label>
    </div>
  );
}

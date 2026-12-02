// Trình sửa flow, phần (a): kéo node, nối đường, thêm/xoá node, đổi tên + loại + prompt, chọn dự án, lưu.
// Ý tưởng từ graph-studio graph-editor.tsx (MIT, sajov 532ed9f); viết gọn lại, không chép 2487 dòng.
// Phần (b) (bảng cấu hình đầy đủ: skills, fields, routing, giới hạn…) làm sau.
//
// shortcut: id node cố định sau khi tạo (chỉ đổi nhãn), nên không cần logic đổi id kéo theo đường nối.
// shortcut: node mới chưa có vị trí → bố cục tự tính đặt; kéo đi thì vị trí được lưu cùng flow.
import { useCallback, useMemo, useState } from "react";
import { GraphCanvas } from "./graph-canvas";
import {
  END_NODE,
  START_NODE,
  edgeSchema,
  graphSchema,
  nodeSchema,
  validateGraph,
  type Graph,
  type GraphEdge,
  type GraphNode,
  type Role,
} from "./lib/graph";
import { EdgeConfig, NodeAdvanced, type MemberOption, type ProviderOption, type SkillOption } from "./node-config";
import { useSettings } from "@get-bb/plugin-sdk/app";
import { toLang } from "../../i18n";
import { useT } from "../use-t";

const KINDS = ["agent", "dialog", "human", "note", "subgraph", "member"] as const;
type EditableKind = (typeof KINDS)[number];

/** Đổi loại node: xoá các ô chỉ có nghĩa ở loại cũ để không để lại dữ liệu mồ côi (validator cảnh báo subgraph có prompt, member có skills). */
function kindPatch(kind: EditableKind): Partial<GraphNode> {
  const reset: Partial<GraphNode> = { kind, graphId: "", member: "" };
  if (kind === "subgraph") return { ...reset, prompt: "", fields: [], roleId: "", instructions: "", providerId: null, model: null, skills: [] };
  if (kind === "member") return { ...reset, skills: [], providerId: null, model: null };
  return reset;
}

export type ProjectOption = { id: string; name: string };

export function FlowEditor({
  graph,
  projects,
  roles,
  providers,
  skills,
  members,
  graphChoices,
  resolve,
  onSave,
  onClose,
}: {
  graph: Graph;
  projects: ProjectOption[];
  roles: Role[];
  providers: ProviderOption[];
  skills: SkillOption[];
  /** Thành viên Crew; rỗng (chưa cài Crew / lỗi) → gõ địa chỉ tay. */
  members: MemberOption[];
  /** Các flow khác có thể gọi làm subgraph. */
  graphChoices: { id: string; name: string }[];
  /** Tìm flow khác trong thư viện, để kiểm node subgraph. */
  resolve: (id: string) => Graph | null;
  /** Ném lỗi (Error.message) nếu server từ chối. */
  onSave: (graph: Graph) => Promise<void>;
  onClose: () => void;
}) {
  const t = useT();
  const lang = toLang(useSettings().values?.language);
  const [history, setHistory] = useState({ draft: graph, past: [] as Graph[] });
  const draft = history.draft;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(graph), [draft, graph]);
  const problems = useMemo(() => validateGraph(draft, resolve, undefined, undefined, lang, (id) => roles.some((r) => r.id === id)), [draft, resolve, lang, roles]);
  // Ô nhập đã kẹp số, nhưng tên field sai mẫu thì schema vẫn từ chối: báo sớm thay vì để server báo lúc lưu.
  const schemaIssue = useMemo(() => {
    const r = graphSchema.safeParse(draft);
    return r.success ? null : `${r.error.issues[0]!.path.join(".")}: ${r.error.issues[0]!.message}`;
  }, [draft]);
  const blocking = problems.filter((p) => p.level === "error");

  // Kéo node bắn nhiều lần: mỗi thay đổi một bước hoàn tác là đủ dùng.
  const change = useCallback((fn: (g: Graph) => Graph) => {
    setHistory((s) => {
      const next = fn(s.draft);
      return next === s.draft ? s : { draft: next, past: [...s.past.slice(-49), s.draft] };
    });
  }, []);
  const undo = () => setHistory((s) => (s.past.length ? { draft: s.past[s.past.length - 1]!, past: s.past.slice(0, -1) } : s));

  const patchNode = (id: string, patch: Partial<GraphNode>) =>
    change((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));

  const freeId = () => {
    let n = draft.nodes.length + 1;
    while (draft.nodes.some((node) => node.id === `step${n}`)) n += 1;
    return { id: `step${n}`, n };
  };

  const addNode = () => {
    const { id, n } = freeId();
    change((g) => ({ ...g, nodes: [...g.nodes, nodeSchema.parse({ id, label: `Step ${n}`, prompt: "{{input}}" })] }));
    setSelectedId(id);
  };

  const removeNode = (id: string) => {
    change((g) => ({
      ...g,
      nodes: g.nodes.filter((n) => n.id !== id),
      edges: g.edges.filter((e) => e.from !== id && e.to !== id),
      positions: Object.fromEntries(Object.entries(g.positions).filter(([k]) => k !== id)),
    }));
    setSelectedId(null);
  };

  const connect = (from: string, to: string) => {
    if (from === END_NODE || to === START_NODE) return;
    change((g) =>
      // Cùng một mũi tên không điều kiện hai lần chắc chắn là nhầm: target chạy 2 lần song song.
      g.edges.some((e) => e.from === from && e.to === to && e.when === null)
        ? g
        : { ...g, edges: [...g.edges, edgeSchema.parse({ from, to })] },
    );
  };

  // Chèn node vào giữa một đường: đường cũ giữ điều kiện và đi tới node mới, node mới đi tiếp tới đích cũ.
  const insertOnEdge = (from: string, to: string) => {
    const { id, n } = freeId();
    change((g) => {
      const at = g.edges.findIndex((e) => e.from === from && e.to === to);
      if (at < 0) return g;
      return {
        ...g,
        nodes: [...g.nodes, nodeSchema.parse({ id, label: `Step ${n}`, prompt: "{{input}}" })],
        edges: [...g.edges.slice(0, at), { ...g.edges[at]!, to: id }, edgeSchema.parse({ from: id, to }), ...g.edges.slice(at + 1)],
      };
    });
    setSelectedId(id);
  };

  const patchEdge = (index: number, patch: Partial<GraphEdge>) =>
    change((g) => ({ ...g, edges: g.edges.map((e, i) => (i === index ? { ...e, ...patch } : e)) }));

  const removeEdge = (index: number) => change((g) => ({ ...g, edges: g.edges.filter((_, i) => i !== index) }));

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(draft);
    } catch (e) {
      setError(String((e as Error).message ?? e));
    } finally {
      setSaving(false);
    }
  };

  const leave = () => (dirty && !confirmLeave ? setConfirmLeave(true) : onClose());

  const label = (id: string) =>
    id === START_NODE ? t("Bắt đầu", "Start") : id === END_NODE ? t("Kết thúc", "End") : draft.nodes.find((n) => n.id === id)?.label ?? id;
  // Ô chọn vai chỉ hiện vai chung + vai của dự án sở hữu flow; vai đang gắn vào node vẫn hiện để không mất.
  const rolesFor = (node: GraphNode) => roles.filter((r) => r.projectId === null || r.projectId === draft.projectId || r.id === node.roleId);
  const selected = draft.nodes.find((n) => n.id === selectedId) ?? null;
  const selectedEdges = selectedId ? draft.edges.map((edge, index) => ({ edge, index })).filter(({ edge }) => edge.from === selectedId) : [];

  return (
    <div className="hagi-flowedit">
      <div className="hagi-flowedit__bar">
        <input
          className="hagi-flow__input"
          value={draft.name}
          aria-label={t("Tên flow", "Flow name")}
          onChange={(e) => change((g) => ({ ...g, name: e.target.value }))}
        />
        <select
          className="hagi-flow__input hagi-flowedit__select"
          value={draft.projectId ?? ""}
          aria-label={t("Dự án sở hữu flow", "Project that owns the flow")}
          onChange={(e) => change((g) => ({ ...g, projectId: e.target.value || null }))}
        >
          <option value="">{t("Dùng chung (mọi dự án)", "Shared (all projects)")}</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
          {draft.projectId && !projects.some((p) => p.id === draft.projectId) ? <option value={draft.projectId}>{draft.projectId}</option> : null}
        </select>
      </div>

      <div className="hagi-flowedit__bar">
        <button type="button" className="hagi-flow__btn" onClick={addNode}>{t("＋ Thêm node", "＋ Add node")}</button>
        <button type="button" className="hagi-flow__btn" disabled={history.past.length === 0} onClick={undo}>{t("Hoàn tác", "Undo")}</button>
        {Object.keys(draft.positions).length > 0 ? (
          <button type="button" className="hagi-flow__btn" onClick={() => change((g) => ({ ...g, positions: {} }))}>{t("Xếp lại tự động", "Auto layout")}</button>
        ) : null}
        <span className="hagi-flow__muted hagi-flowedit__hint">
          {t("Kéo node để di chuyển; kéo từ chấm dưới node sang node khác để nối đường.", "Drag a node to move it; drag from the dot under a node to another node to connect.")}
        </span>
      </div>

      <GraphCanvas
        graph={draft}
        className="max-h-[520px]"
        selectedId={selectedId}
        onSelect={setSelectedId}
        terminalsSelectable
        onConnect={connect}
        onEdgeSelect={setSelectedId}
        onInsertOnEdge={insertOnEdge}
        onMoveNode={(id, x, y) => change((g) => ({ ...g, positions: { ...g.positions, [id]: { x, y } } }))}
      />

      {selectedId ? (
        <div className="hagi-flowedit__card">
          <div className="hagi-flow__head">
            <span className="hagi-flow__name">{selected ? selected.label : label(selectedId)}</span>
            <span className="hagi-flow__muted">{selected ? selected.id : t("điểm đầu/cuối", "terminal")}</span>
          </div>
          {selected ? (
            <>
              <label className="hagi-flowedit__field">
                <span className="hagi-flow__muted">{t("Nhãn", "Label")}</span>
                <input className="hagi-flow__input" value={selected.label} onChange={(e) => patchNode(selected.id, { label: e.target.value })} />
              </label>
              <label className="hagi-flowedit__field">
                <span className="hagi-flow__muted">{t("Loại", "Kind")}</span>
                <select
                  className="hagi-flow__input"
                  value={selected.kind}
                  onChange={(e) => patchNode(selected.id, kindPatch(e.target.value as EditableKind))}
                >
                  {(KINDS as readonly string[]).includes(selected.kind) ? null : <option value={selected.kind}>{selected.kind}</option>}
                  <option value="agent">{t("Agent (thread riêng)", "Agent (own thread)")}</option>
                  <option value="dialog">{t("Hỏi đáp (hỏi bạn, chờ trả lời)", "Dialogue (asks you)")}</option>
                  <option value="human">{t("Duyệt (chờ bạn)", "Approval (waits for you)")}</option>
                  <option value="note">{t("Ghi chú (không làm gì)", "Note (does nothing)")}</option>
                  <option value="subgraph">{t("Subgraph (chạy flow khác)", "Subgraph (runs another flow)")}</option>
                  <option value="member">{t("Crew member (thread có sẵn)", "Crew member (existing thread)")}</option>
                </select>
              </label>
              {selected.kind === "subgraph" ? (
                <label className="hagi-flowedit__field">
                  <span className="hagi-flow__muted">{t("Flow sẽ chạy", "Flow to run")}</span>
                  <select className="hagi-flow__input" value={selected.graphId} onChange={(e) => patchNode(selected.id, { graphId: e.target.value })}>
                    <option value="">{t("— chọn flow —", "— pick a flow —")}</option>
                    {graphChoices.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.id})</option>)}
                    {selected.graphId && !graphChoices.some((g) => g.id === selected.graphId) ? <option value={selected.graphId}>{selected.graphId} ({t("không có trong danh sách", "not in the list")})</option> : null}
                  </select>
                </label>
              ) : null}
              {selected.kind === "member" ? (
                <label className="hagi-flowedit__field">
                  <span className="hagi-flow__muted">{t("Thành viên Crew (member@crew)", "Crew member (member@crew)")}</span>
                  {members.length > 0 ? (
                    <select className="hagi-flow__input" value={selected.member} onChange={(e) => patchNode(selected.id, { member: e.target.value })}>
                      <option value="">{t("— chọn thành viên —", "— pick a member —")}</option>
                      {members.map((m) => <option key={m.address} value={m.address}>{m.address}{m.role ? ` — ${m.role}` : ""}</option>)}
                      {selected.member && !members.some((m) => m.address === selected.member) ? <option value={selected.member}>{selected.member} ({t("không có trong danh sách", "not in the list")})</option> : null}
                    </select>
                  ) : (
                    // shortcut: Crew chưa cài / dự án chưa chọn → không có danh sách, gõ địa chỉ tay (validator kiểm dạng "tên@crew").
                    <input className="hagi-flow__input" value={selected.member} placeholder="name@crew" onChange={(e) => patchNode(selected.id, { member: e.target.value })} />
                  )}
                </label>
              ) : null}
              {selected.kind === "subgraph" ? null : (
                <label className="hagi-flowedit__field">
                  <span className="hagi-flow__muted">{selected.kind === "member" ? t("Việc giao cho thành viên (prompt)", "Task for the member (prompt)") : "Prompt"}</span>
                  <textarea className="hagi-flow__input" rows={5} value={selected.prompt} onChange={(e) => patchNode(selected.id, { prompt: e.target.value })} />
                </label>
              )}
              <NodeAdvanced node={selected} roles={rolesFor(selected)} providers={providers} skills={skills} onPatch={(patch) => patchNode(selected.id, patch)} />
            </>
          ) : null}
          <div className="hagi-flow__muted">{t("Đường đi ra", "Edges out")}</div>
          {selectedEdges.length === 0 ? <div className="hagi-flow__muted">{t("Chưa có — kéo từ chấm dưới node.", "None — drag from the dot under the node.")}</div> : null}
          {selectedEdges.map(({ edge, index }) => (
            <div key={index} className="hagi-flowedit__card">
              <div className="hagi-flowedit__edge">
                <span className="hagi-flow__truncate">→ {label(edge.to)}{edge.when ? ` (${t("có điều kiện", "conditional")})` : ""}{edge.fanOutOver ? " (fan-out)" : ""}{edge.handoffFrom ? " (handoff)" : ""}</span>
                <button type="button" className="hagi-flow__btn hagi-flow__btn--danger" onClick={() => removeEdge(index)}>{t("Xoá đường", "Remove edge")}</button>
              </div>
              <EdgeConfig edge={edge} source={selected} onPatch={(patch) => patchEdge(index, patch)} />
            </div>
          ))}
          {selected ? (
            <div>
              <button type="button" className="hagi-flow__btn hagi-flow__btn--danger" disabled={draft.nodes.length <= 1} onClick={() => removeNode(selected.id)}>
                {t("Xoá node", "Remove node")}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {problems.map((p, i) => (
        <p key={i} className={p.level === "error" ? "hagi-flow__error" : "hagi-flow__muted"}>
          {p.level === "error" ? "✗ " : "⚠ "}{p.message}
        </p>
      ))}
      {schemaIssue ? <p className="hagi-flow__error">✗ {schemaIssue}</p> : null}
      {error ? <p className="hagi-flow__error">{error}</p> : null}

      <div className="hagi-flowpage__actions">
        <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" disabled={saving || !dirty || blocking.length > 0 || schemaIssue !== null || !draft.name.trim()} onClick={save}>
          {saving ? t("Đang lưu…", "Saving…") : t("Lưu", "Save")}
        </button>
        <button type="button" className="hagi-flow__btn" onClick={leave}>
          {confirmLeave ? t("Bỏ thay đổi? Bấm lần nữa", "Discard changes? Press again") : dirty ? t("Huỷ", "Cancel") : t("Đóng", "Close")}
        </button>
      </div>
    </div>
  );
}

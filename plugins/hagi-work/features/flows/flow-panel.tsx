// Trang "Flow" ở thanh trái: danh sách flow (của dự án / dùng chung / mẫu), xem sơ đồ, dùng mẫu, xoá, xem các run gần đây.
// Ý tưởng từ graph-studio graph-studio-panel.tsx + graph-picker.tsx (MIT, sajov 532ed9f); viết gọn lại. Trình sửa: flow-editor.tsx (bước 3a).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useBbContext, useBbNavigate, useRealtime, useRpc, type PluginNavPanelProps } from "@get-bb/plugin-sdk/app";
import type { Graph, Role } from "./lib/graph";
import type { RunDto, rpcContract } from "./server";
import { GraphCanvas } from "./graph-canvas";
import { FlowEditor, type ProjectOption } from "./flow-editor";
import type { MemberOption, ProviderOption, SkillOption } from "./node-config";
import { RolesManager } from "./roles-manager";
import { REALTIME, RunView, isLive, runStatusText, useFlowsOn } from "./run-card";
import { useT } from "../use-t";

export const FLOW_PANEL_PATH = "flow";

/** subPath: "" | "graphs/<id>" | "graphs/<id>/edit" | "runs/<id>" | "roles/<id|new>" (đã mã hoá %). */
function parseSubPath(subPath: string): { kind: "graph" | "run" | "role" | null; id: string; edit: boolean } {
  const [kind, id, mode] = subPath.split("/");
  if ((kind === "graphs" || kind === "runs" || kind === "roles") && id) return { kind: kind === "graphs" ? "graph" : kind === "runs" ? "run" : "role", id: decodeURIComponent(id), edit: kind === "graphs" && mode === "edit" };
  return { kind: null, id: "", edit: false };
}

export function FlowPanel({ subPath }: PluginNavPanelProps) {
  const t = useT();
  const on = useFlowsOn();
  const rpc = useRpc<typeof rpcContract>();
  const navigate = useBbNavigate();
  const { projectId } = useBbContext();
  const [graphs, setGraphs] = useState<Graph[] | null>(null);
  const [templateIds, setTemplateIds] = useState<Set<string>>(new Set());
  const [runs, setRuns] = useState<RunDto[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [skills, setSkills] = useState<SkillOption[]>([]);
  const [members, setMembers] = useState<MemberOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const current = parseSubPath(subPath);

  const refetch = useCallback(() => {
    if (!on) return;
    rpc.call("listGraphs", null).then(
      (r) => { setGraphs(r.graphs); setTemplateIds(new Set(r.templates.map((g) => g.id))); },
      (e) => setError(String(e?.message ?? e)),
    );
    rpc.call("listRuns", { threadId: null }).then((r) => setRuns(r.runs.slice(0, 20)), () => {});
    rpc.call("listProjects", null).then((r) => setProjects(r.projects), () => {});
    rpc.call("listRoles", null).then((r) => setRoles(r.roles), () => {});
  }, [rpc, on]);
  useEffect(refetch, [refetch]);
  useRealtime(REALTIME, refetch);
  useEffect(() => setConfirmDelete(false), [subPath]);
  // Hỏi từng provider khá chậm → chỉ nạp khi mở trình sửa, không nạp theo mỗi lần realtime.
  useEffect(() => {
    if (on && current.edit) rpc.call("listModels", null).then((r) => setProviders(r.providers), () => {});
  }, [rpc, on, current.edit]);
  // Skill theo dự án đang chọn, không có thì theo dự án của flow, không có nữa thì server dùng dự án cá nhân.
  const skillProject = projectId ?? (graphs ?? []).find((g) => g.id === current.id)?.projectId ?? null;
  useEffect(() => {
    if (!on || !current.edit) return;
    rpc.call("listSkills", { threadId: null, projectId: skillProject }).then((r) => setSkills(r.skills), () => {});
    // Crew có thể chưa cài / flow dùng chung (không có dự án): danh sách rỗng, ô nhập địa chỉ tay vẫn dùng được.
    rpc.call("listCrewMembers", { threadId: null, projectId: skillProject }).then((r) => setMembers(r.members.map((m) => ({ address: m.address, role: m.role }))), () => setMembers([]));
  }, [rpc, on, current.edit, skillProject]);

  const open = (kind: "graphs" | "runs" | "roles", id: string, edit = false) =>
    navigate.toPluginPanel(FLOW_PANEL_PATH, { subPath: `${kind}/${id}${edit ? "/edit" : ""}` });

  // Có dự án đang chọn thì chỉ hiện flow của dự án đó + flow dùng chung.
  const visible = useMemo(
    () => (graphs ?? []).filter((g) => !projectId || g.projectId === null || g.projectId === projectId),
    [graphs, projectId],
  );
  const visibleRoles = roles.filter((x) => !projectId || x.projectId === null || x.projectId === projectId);
  const own = visible.filter((g) => !templateIds.has(g.id));
  const templates = visible.filter((g) => templateIds.has(g.id));
  const graph = current.kind === "graph" ? (graphs ?? []).find((g) => g.id === current.id) ?? null : null;
  const run = current.kind === "run" ? runs.find((r) => r.id === current.id) ?? null : null;

  const use = async (template: Graph) => {
    setError(null);
    try {
      const id = `${template.id.slice(0, 42)}-${Math.random().toString(36).slice(2, 5)}`;
      const { graph: made } = await rpc.call("cloneTemplate", { templateId: template.id, id, name: template.name });
      // Flow riêng từng dự án: bản sao thuộc dự án đang chọn.
      if (projectId) await rpc.call("saveGraph", { graph: { ...made, projectId }, threadId: null });
      refetch();
      // Mở thẳng trình sửa: ở đây chọn dự án cho bản sao (trang này không biết dự án đang chọn).
      open("graphs", id, true);
    } catch (e) {
      setError(String((e as Error).message ?? e));
    }
  };

  const remove = async (target: Graph) => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    try {
      await rpc.call("deleteGraph", { id: target.id });
      navigate.toPluginPanel(FLOW_PANEL_PATH, { subPath: "" });
      refetch();
    } catch (e) {
      setError(String((e as Error).message ?? e));
    }
  };

  if (!on) return <div className="hagi-flowpage"><p className="hagi-flow__muted">{t("Flow đang tắt trong cài đặt hagi-work.", "Flow is off in hagi-work settings.")}</p></div>;

  const scope = (g: Graph) => (templateIds.has(g.id) ? t("mẫu", "template") : g.projectId ? t("dự án", "project") : t("chung", "shared"));
  const row = (g: Graph) => (
    <button key={g.id} type="button" className="hagi-flowpage__row" aria-current={graph?.id === g.id} onClick={() => open("graphs", g.id)}>
      <span className="hagi-flow__truncate">{g.name}</span>
      <span className="hagi-flow__muted">{scope(g)}</span>
    </button>
  );

  return (
    <div className="hagi-flowpage">
      <nav className="hagi-flowpage__list" aria-label="Flow">
        <h3>{t("Flow của dự án", "Project flows")}</h3>
        {graphs === null ? <p className="hagi-flow__muted">{t("Đang tải…", "Loading…")}</p> : null}
        {graphs && own.length === 0 ? <p className="hagi-flow__muted">{t("Chưa có flow riêng. Chọn một mẫu bên dưới rồi bấm “Dùng mẫu này”.", "No flows of your own yet. Pick a template below and press “Use template”.")}</p> : null}
        {own.map(row)}
        <h3>{t("Mẫu", "Templates")} ({templates.length})</h3>
        {templates.map(row)}
        <h3>{t("Vai", "Roles")} ({visibleRoles.length})</h3>
        {visibleRoles.map((x) => (
          <button key={x.id} type="button" className="hagi-flowpage__row" aria-current={current.kind === "role" && current.id === x.id} onClick={() => open("roles", x.id)}>
            <span className="hagi-flow__truncate">{x.name}</span>
            <span className="hagi-flow__muted">{x.projectId ? t("dự án", "project") : t("chung", "shared")}</span>
          </button>
        ))}
        <button type="button" className="hagi-flow__btn" onClick={() => open("roles", "new")}>{t("＋ Vai mới", "＋ New role")}</button>
        <h3>{t("Run gần đây", "Recent runs")}</h3>
        {runs.length === 0 ? <p className="hagi-flow__muted">{t("Chưa có run nào.", "No runs yet.")}</p> : null}
        {runs.map((r) => (
          <button key={r.id} type="button" className="hagi-flowpage__row" aria-current={run?.id === r.id} onClick={() => open("runs", r.id)}>
            <span className="hagi-flow__truncate">{r.graph.name}</span>
            <span className="hagi-flow__status" data-status={r.status}>{runStatusText(t, r.status)}</span>
          </button>
        ))}
      </nav>

      <section className="hagi-flowpage__main">
        {error ? <p className="hagi-flow__error">{error}</p> : null}
        {graph && current.edit && !templateIds.has(graph.id) ? (
          <FlowEditor
            key={graph.id}
            graph={graph}
            projects={projects}
            roles={roles}
            providers={providers}
            skills={skills}
            members={members}
            graphChoices={(graphs ?? []).filter((g) => g.id !== graph.id).map((g) => ({ id: g.id, name: g.name }))}
            resolve={(id) => (graphs ?? []).find((g) => g.id === id) ?? null}
            onSave={async (next) => {
              await rpc.call("saveGraph", { graph: next, threadId: null });
              refetch();
              open("graphs", graph.id);
            }}
            onClose={() => open("graphs", graph.id)}
          />
        ) : graph ? (
          <>
            <div className="hagi-flow__head">
              <span className="hagi-flow__name">{graph.name}</span>
              <span className="hagi-flow__muted">{scope(graph)} · {graph.nodes.length} node</span>
            </div>
            {graph.description ? <p>{graph.description}</p> : null}
            <GraphCanvas graph={graph} className="max-h-[480px]" />
            <div className="hagi-flowpage__actions">
              {templateIds.has(graph.id) ? (
                <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" onClick={() => use(graph)}>{t("Dùng mẫu này", "Use template")}</button>
              ) : (
                <>
                  <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" onClick={() => open("graphs", graph.id, true)}>{t("Sửa", "Edit")}</button>
                  <button type="button" className="hagi-flow__btn hagi-flow__btn--danger" onClick={() => remove(graph)}>
                    {confirmDelete ? t("Bấm lần nữa để xoá", "Press again to delete") : t("Xoá flow", "Delete flow")}
                  </button>
                </>
              )}
            </div>
            <p className="hagi-flow__muted">
              {t("Để chạy: nhắn trong chat", "To run: say in a chat")} <code>{t(`chạy flow ${graph.id} với việc …`, `run flow ${graph.id} with the task …`)}</code>
              {graph.example ? <> — {t("ví dụ", "e.g.")} “{graph.example}”</> : null}
            </p>
          </>
        ) : current.kind === "role" ? (
          <RolesManager
            roles={roles}
            projects={projects}
            selectedId={current.id === "new" ? "new" : current.id}
            onSelect={(id) => open("roles", id || "")}
            onChanged={refetch}
          />
        ) : run ? (
          <div className="hagi-flowpage__run">
            <div className="hagi-flow__head">
              <span className="hagi-flow__name">{run.graph.name}</span>
              <span className="hagi-flow__status" data-status={run.status}>{runStatusText(t, run.status)}{isLive(run) ? "…" : ""}</span>
            </div>
            <RunView run={run} refetch={refetch} graphClassName="max-h-[640px]" />
          </div>
        ) : (
          <p className="hagi-flow__muted">{t("Chọn một flow hoặc một run ở cột bên trái.", "Pick a flow or a run on the left.")}</p>
        )}
      </section>
    </div>
  );
}

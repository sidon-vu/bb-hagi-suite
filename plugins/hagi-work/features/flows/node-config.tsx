// Trình sửa flow, phần (b): cấu hình đầy đủ cho node và đường nối. Dùng bởi flow-editor.tsx.
// Các ràng buộc (min/max, tên field) lấy từ nodeSchema/fieldSchema trong lib/graph.ts; nhập sai thì ô tự kẹp lại.
//
// shortcut: skills chọn từ danh sách skill (dự án đang chọn → dự án của flow → dự án cá nhân; listSkills, environmentId null → bỏ sót skill chỉ có trong worktree); không có danh sách thì gõ tay; chưa có ô tìm/nhóm theo phạm vi.
// shortcut: chưa có model dự phòng (fallback) và model theo tài khoản (chờ hagi-ledger); fan-out/handoff chỉ gợi ý field của node nguồn (khoá dạng "node.field" của flow cũ vẫn giữ); thêm khi cần.
import { useT } from "../use-t";
import {
  FIELD_TYPES,
  ROUTING_MODES,
  type ConditionOp,
  type GraphEdge,
  type GraphField,
  type GraphNode,
  type Role,
} from "./lib/graph";

/** Số nguyên trong [min, max]; ô trống hoặc chữ thì giữ giá trị cũ. */
const clampInt = (raw: string, min: number, max: number, keep: number) => {
  const n = Math.trunc(Number(raw));
  return raw.trim() === "" || !Number.isFinite(n) ? keep : Math.min(max, Math.max(min, n));
};

const splitList = (raw: string) => raw.split(",").map((s) => s.trim()).filter(Boolean);

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <label className="hagi-flowedit__field">
      <span className="hagi-flow__muted">{label}</span>
      <input className="hagi-flow__input" type="number" min={min} max={max} value={value} onChange={(e) => onChange(clampInt(e.target.value, min, max, value))} />
    </label>
  );
}

export type ProviderOption = { id: string; name: string; models: { model: string; name: string }[] };

export type SkillOption = { id: string; name: string; description: string | null };

/** Thành viên Crew có sẵn (địa chỉ "member@crew") để node `member` chọn. */
export type MemberOption = { address: string; role: string | null };

export function NodeAdvanced({ node, roles, providers, skills, onPatch }: { node: GraphNode; roles: Role[]; providers: ProviderOption[]; skills: SkillOption[]; onPatch: (patch: Partial<GraphNode>) => void }) {
  const t = useT();
  const member = node.kind === "member";
  const works = node.kind === "agent" || node.kind === "dialog" || member;
  // Tên bắt đầu bằng "." là thư mục tạm của BB (.replaced-…), bỏ. Danh sách rỗng (chưa chọn dự án / lỗi) → ô gõ tay. Skill đã lưu mà không có trong danh sách vẫn hiện để bỏ chọn được.
  const skillNames = skills.length === 0 ? [] : [...new Set([...skills.map((s) => s.name).filter((n) => !n.startsWith(".")), ...node.skills])].sort();
  const models = providers.find((p) => p.id === node.providerId)?.models ?? [];
  const setField = (i: number, patch: Partial<GraphField>) =>
    onPatch({ fields: node.fields.map((f, j) => (j === i ? { ...f, ...patch } : f)) });
  const addField = () => {
    let n = node.fields.length + 1;
    while (node.fields.some((f) => f.name === `field${n}`)) n += 1;
    onPatch({ fields: [...node.fields, { name: `field${n}`, type: "string", options: [], description: "" }] });
  };

  // Note/human/subgraph không chạy worker: các ô dưới đây vô nghĩa với chúng.
  if (!works) return null;
  return (
    <details>
      <summary className="hagi-flow__muted">{t("Nâng cao (vai, model, skills, fields, giới hạn)", "Advanced (role, model, skills, fields, limits)")}</summary>
      <div className="hagi-flowedit__card">
        <label className="hagi-flowedit__field">
          <span className="hagi-flow__muted">{t("Vai", "Role")}</span>
          <select className="hagi-flow__input" value={node.roleId} onChange={(e) => onPatch({ roleId: e.target.value })}>
            <option value="">{t("Không dùng vai", "No role")}</option>
            {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            {node.roleId && !roles.some((r) => r.id === node.roleId) ? <option value={node.roleId}>{node.roleId} ({t("không còn", "missing")})</option> : null}
          </select>
        </label>
        <label className="hagi-flowedit__field">
          <span className="hagi-flow__muted">{t("Instructions riêng của node (thêm sau instructions của vai)", "Node instructions (added after the role's)")}</span>
          <textarea className="hagi-flow__input" rows={3} value={node.instructions} onChange={(e) => onPatch({ instructions: e.target.value.slice(0, 8000) })} />
        </label>
        {member ? <p className="hagi-flow__muted">{t("Model và skills của thành viên Crew do chính thành viên đó quyết định, không đặt ở đây.", "A Crew member's model and skills come from the member itself, not set here.")}</p> : null}
        {member ? null : <>
        <label className="hagi-flowedit__field">
          <span className="hagi-flow__muted">Provider</span>
          <select
            className="hagi-flow__input"
            value={node.providerId ?? ""}
            // Đổi provider thì model cũ không còn hợp → xoá; bỏ chọn provider thì xoá cả hai (kế thừa).
            onChange={(e) => onPatch({ providerId: e.target.value || null, model: "" })}
          >
            <option value="">{t("Kế thừa model của thread", "Inherit the thread's model")}</option>
            {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            {node.providerId && !providers.some((p) => p.id === node.providerId) ? <option value={node.providerId}>{node.providerId} ({t("không có trong danh sách", "not in the list")})</option> : null}
          </select>
        </label>
        {node.providerId ? (
          <label className="hagi-flowedit__field">
            <span className="hagi-flow__muted">Model</span>
            <select className="hagi-flow__input" value={node.model ?? ""} onChange={(e) => onPatch({ model: e.target.value })}>
              <option value="">{t("— chọn model —", "— pick a model —")}</option>
              {models.map((m) => <option key={m.model} value={m.model}>{m.name}</option>)}
              {node.model && !models.some((m) => m.model === node.model) ? <option value={node.model}>{node.model} ({t("không có trong danh sách", "not in the list")})</option> : null}
            </select>
          </label>
        ) : null}
        {skillNames.length > 0 ? (
          <fieldset className="hagi-flowedit__field">
            <legend className="hagi-flow__muted">{t(`Skills (đã chọn ${node.skills.length}/8)`, `Skills (${node.skills.length}/8 selected)`)}</legend>
            <div style={{ maxHeight: 160, overflowY: "auto" }}>
              {skillNames.map((name) => {
                const on = node.skills.includes(name);
                const info = skills.find((s) => s.name === name);
                return (
                  <label key={name} title={info?.description ?? undefined} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={on}
                      // Đủ 8 thì chỉ cho bỏ chọn (giới hạn của nodeSchema).
                      disabled={!on && node.skills.length >= 8}
                      onChange={() => onPatch({ skills: on ? node.skills.filter((s) => s !== name) : [...node.skills, name] })}
                    />
                    <span>{name}</span>
                    {info ? null : <span className="hagi-flow__muted">({t("không có trong danh sách", "not in the list")})</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : (
          <label className="hagi-flowedit__field">
            <span className="hagi-flow__muted">{t("Skills (cách nhau bằng dấu phẩy, tối đa 8)", "Skills (comma separated, max 8)")}</span>
            <input
              className="hagi-flow__input"
              defaultValue={node.skills.join(", ")}
              key={node.id}
              onBlur={(e) => onPatch({ skills: splitList(e.target.value).slice(0, 8) })}
            />
          </label>
        )}
        </>}

        <div className="hagi-flowedit__grid">
          <NumberField label={t("Số lần tối đa vào node", "Max visits")} value={node.maxVisits} min={1} max={50} onChange={(n) => onPatch({ maxVisits: n })} />
          <NumberField label={t("Số lần thử lại", "Attempts")} value={node.maxAttempts} min={1} max={5} onChange={(n) => onPatch({ maxAttempts: n })} />
          {node.kind === "dialog" ? (
            <NumberField label={t("Số lượt hỏi tối đa", "Max turns")} value={node.maxTurns} min={1} max={50} onChange={(n) => onPatch({ maxTurns: n })} />
          ) : null}
        </div>

        <label className="hagi-flowedit__field">
          <span className="hagi-flow__muted">{t("Khi node thất bại", "When the node fails")}</span>
          <select className="hagi-flow__input" value={node.onError} onChange={(e) => onPatch({ onError: e.target.value as GraphNode["onError"] })}>
            <option value="stop">{t("Dừng run", "Stop the run")}</option>
            <option value="route">{t("Cho đi tiếp (cần đường điều kiện “thất bại”)", "Route on (needs a “failed” edge)")}</option>
          </select>
        </label>

        <label className="hagi-flowedit__field">
          <span className="hagi-flow__muted">{t("Chọn đường đi ra", "Pick outgoing edges")}</span>
          <select className="hagi-flow__input" value={node.routing} onChange={(e) => onPatch({ routing: e.target.value as (typeof ROUTING_MODES)[number] })}>
            <option value="first">{t("Đường đầu tiên khớp điều kiện", "First matching edge")}</option>
            <option value="every">{t("Mọi đường khớp (chạy song song)", "Every matching edge (parallel)")}</option>
          </select>
        </label>

        <div className="hagi-flow__muted">{t("Fields kết quả (agent trả lời theo JSON)", "Result fields (agent answers as JSON)")}</div>
        {node.fields.map((f, i) => (
          <div key={i} className="hagi-flowedit__card">
            <div className="hagi-flowedit__edge">
              <input className="hagi-flow__input" value={f.name} aria-label={t("Tên field", "Field name")} onChange={(e) => setField(i, { name: e.target.value })} />
              <select className="hagi-flow__input" value={f.type} aria-label={t("Kiểu", "Type")} onChange={(e) => setField(i, { type: e.target.value as GraphField["type"] })}>
                {FIELD_TYPES.map((ty) => <option key={ty} value={ty}>{ty}</option>)}
              </select>
              <button type="button" className="hagi-flow__btn hagi-flow__btn--danger" onClick={() => onPatch({ fields: node.fields.filter((_, j) => j !== i) })}>
                {t("Xoá", "Remove")}
              </button>
            </div>
            {f.type === "enum" ? (
              <input
                className="hagi-flow__input"
                key={`${node.id}-${i}`}
                defaultValue={f.options.join(", ")}
                placeholder={t("Các giá trị, cách nhau bằng dấu phẩy", "Values, comma separated")}
                onBlur={(e) => setField(i, { options: splitList(e.target.value).slice(0, 20) })}
              />
            ) : null}
            <input className="hagi-flow__input" value={f.description} placeholder={t("Mô tả ngắn", "Short description")} onChange={(e) => setField(i, { description: e.target.value.slice(0, 200) })} />
          </div>
        ))}
        <div>
          <button type="button" className="hagi-flow__btn" disabled={node.fields.length >= 12} onClick={addField}>{t("＋ Thêm field", "＋ Add field")}</button>
        </div>
      </div>
    </details>
  );
}

const NEEDS_VALUE: ConditionOp[] = ["contains", "notContains", "equals", "matches", "visitsBelow"];
const NODE_KEY: ConditionOp[] = ["visitsBelow", "failed", "succeeded"];

/** Điều kiện + nhãn của một đường đi ra. `when: null` = không điều kiện. */
export function EdgeConfig({ edge, source, onPatch }: { edge: GraphEdge; source: GraphNode | null; onPatch: (patch: Partial<GraphEdge>) => void }) {
  const t = useT();
  // Khoá fan-out/handoff là tên field của node nguồn (hoặc "node.field"). Chỉ gợi ý field của node nguồn.
  const mode = edge.handoffFrom ? "handoff" : edge.fanOutOver ? "fanout" : "plain";
  const key = edge.handoffFrom || edge.fanOutOver;
  const listFields = (source?.fields ?? []).filter((f) => f.type === "list");
  const pickFields = (source?.fields ?? []).filter((f) => f.type === "enum" || f.type === "string");
  const candidates = mode === "handoff" ? pickFields : listFields;
  const setMode = (next: string) => {
    if (next === "plain") return onPatch({ fanOutOver: "", handoffFrom: "" });
    if (next === "fanout") return onPatch({ fanOutOver: listFields[0]?.name ?? "", handoffFrom: "", when: null });
    onPatch({ handoffFrom: pickFields[0]?.name ?? "", fanOutOver: "" });
  };
  const when = edge.when;
  const setWhen = (patch: Partial<NonNullable<GraphEdge["when"]>>) =>
    onPatch({ when: { source: "output", key: "", op: "contains", value: "", ...when, ...patch } });
  const op = when?.op ?? "";
  const nodeKey = NODE_KEY.includes(op as ConditionOp);

  const OPS: Array<[ConditionOp | "", string, string]> = [
    ["", "Không điều kiện", "No condition"],
    ["contains", "chứa chữ", "contains"],
    ["notContains", "không chứa chữ", "does not contain"],
    ["equals", "bằng", "equals"],
    ["matches", "khớp regex", "matches regex"],
    ["visitsBelow", "node đã vào ít hơn N lần", "node visited fewer than N times"],
    ["failed", "node thất bại", "node failed"],
    ["succeeded", "node thành công", "node succeeded"],
  ];

  return (
    <div className="hagi-flowedit__grid">
      <select className="hagi-flow__input" value={mode} aria-label={t("Kiểu đường", "Edge kind")} onChange={(e) => setMode(e.target.value)}>
        <option value="plain">{t("Đường thường", "Plain edge")}</option>
        <option value="fanout" disabled={listFields.length === 0 && mode !== "fanout"}>
          {t("Fan-out: chạy node đích mỗi phần tử một lần", "Fan-out: run the target once per item")}{listFields.length === 0 ? ` — ${t("cần field kiểu list ở node nguồn", "needs a list field on the source")}` : ""}
        </option>
        <option value="handoff" disabled={pickFields.length === 0 && mode !== "handoff"}>
          {t("Handoff: field quyết định node kế", "Handoff: a field picks the next node")}{pickFields.length === 0 ? ` — ${t("cần field enum/string ở node nguồn", "needs an enum/string field on the source")}` : ""}
        </option>
      </select>
      {mode !== "plain" ? (
        <select
          className="hagi-flow__input"
          value={key}
          aria-label={mode === "fanout" ? t("Field list", "List field") : t("Field chọn đích", "Target field")}
          onChange={(e) => onPatch(mode === "fanout" ? { fanOutOver: e.target.value } : { handoffFrom: e.target.value })}
        >
          {candidates.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
          {!candidates.some((f) => f.name === key) ? <option value={key}>{key}</option> : null}
        </select>
      ) : null}
      <select
        className="hagi-flow__input"
        value={op}
        disabled={mode === "fanout"}
        aria-label={t("Điều kiện", "Condition")}
        onChange={(e) => (e.target.value === "" ? onPatch({ when: null }) : setWhen({ op: e.target.value as ConditionOp }))}
      >
        {OPS.map(([v, vi, en]) => <option key={v} value={v}>{t(vi, en)}</option>)}
      </select>
      {when && op !== "always" && !nodeKey ? (
        <select className="hagi-flow__input" value={when.source} aria-label={t("Đọc từ", "Read from")} onChange={(e) => setWhen({ source: e.target.value as "output" | "field" })}>
          <option value="output">{t("văn bản kết quả", "result text")}</option>
          <option value="field">field</option>
        </select>
      ) : null}
      {when && op !== "always" ? (
        <input
          className="hagi-flow__input"
          value={when.key}
          placeholder={nodeKey ? t("id node (trống = node nguồn)", "node id (empty = source node)") : when.source === "field" ? t("tên field hoặc node.field", "field or node.field") : t("id node (trống = node nguồn)", "node id (empty = source node)")}
          onChange={(e) => setWhen({ key: e.target.value.slice(0, 64) })}
        />
      ) : null}
      {when && NEEDS_VALUE.includes(op as ConditionOp) ? (
        <input className="hagi-flow__input" value={when.value} placeholder={op === "visitsBelow" ? "N" : t("giá trị", "value")} onChange={(e) => setWhen({ value: e.target.value.slice(0, 500) })} />
      ) : null}
      <input className="hagi-flow__input" value={edge.label} placeholder={t("Nhãn đường (tuỳ chọn)", "Edge label (optional)")} onChange={(e) => onPatch({ label: e.target.value.slice(0, 60) })} />
    </div>
  );
}

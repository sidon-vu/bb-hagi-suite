// Trang "Vai" trong Flow: tạo, sửa, xoá vai dùng lại (instructions chung cho nhiều node).
// Vai viết mới cho hagi-work (graph-studio không có). Server: RPC listRoles/saveRole/deleteRole.
import { useEffect, useState } from "react";
import { useRpc } from "@get-bb/plugin-sdk/app";
import { roleSchema, type Role } from "./lib/graph";
import type { rpcContract } from "./server";
import type { ProjectOption } from "./flow-editor";
import { useT } from "../use-t";

const BLANK: Role = { id: "", name: "", instructions: "", projectId: null };

export function RolesManager({
  roles,
  projects,
  selectedId,
  onSelect,
  onChanged,
}: {
  roles: Role[];
  projects: ProjectOption[];
  /** "" = chưa chọn; "new" = vai mới. */
  selectedId: string;
  onSelect: (id: string) => void;
  onChanged: () => void;
}) {
  const t = useT();
  const rpc = useRpc<typeof rpcContract>();
  const existing = roles.find((r) => r.id === selectedId) ?? null;
  const [draft, setDraft] = useState<Role>(existing ?? BLANK);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setDraft(roles.find((r) => r.id === selectedId) ?? BLANK);
    setError(null);
    setConfirmDelete(false);
  }, [selectedId, roles]);

  if (!selectedId) return <p className="hagi-flow__muted">{t("Chọn một vai ở cột bên trái, hoặc tạo vai mới.", "Pick a role on the left, or create a new one.")}</p>;

  const parsed = roleSchema.safeParse(draft);
  const save = async () => {
    if (!parsed.success) return setError(`${parsed.error.issues[0]!.path.join(".")}: ${parsed.error.issues[0]!.message}`);
    try {
      await rpc.call("saveRole", { role: parsed.data });
      setError(null);
      onChanged();
      onSelect(parsed.data.id);
    } catch (e) {
      setError(String((e as Error).message ?? e));
    }
  };
  const remove = async () => {
    if (!confirmDelete) return setConfirmDelete(true);
    try {
      await rpc.call("deleteRole", { id: draft.id });
      onChanged();
      onSelect("");
    } catch (e) {
      setError(String((e as Error).message ?? e));
      setConfirmDelete(false);
    }
  };

  return (
    <div className="hagi-flowedit__card">
      {error ? <p className="hagi-flow__error">{error}</p> : null}
      <label className="hagi-flowedit__field">
        <span className="hagi-flow__muted">{t("Id (chữ thường, bắt đầu bằng chữ cái; không đổi được sau khi lưu)", "Id (lowercase, starts with a letter; fixed once saved)")}</span>
        <input className="hagi-flow__input" value={draft.id} disabled={existing !== null} onChange={(e) => setDraft({ ...draft, id: e.target.value })} />
      </label>
      <label className="hagi-flowedit__field">
        <span className="hagi-flow__muted">{t("Tên", "Name")}</span>
        <input className="hagi-flow__input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value.slice(0, 80) })} />
      </label>
      <label className="hagi-flowedit__field">
        <span className="hagi-flow__muted">{t("Phạm vi", "Scope")}</span>
        <select className="hagi-flow__input" value={draft.projectId ?? ""} onChange={(e) => setDraft({ ...draft, projectId: e.target.value || null })}>
          <option value="">{t("Dùng chung (mọi dự án)", "Shared (all projects)")}</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label className="hagi-flowedit__field">
        <span className="hagi-flow__muted">{t("Instructions (sửa ở đây thì mọi node dùng vai này đổi theo)", "Instructions (editing here changes every node using this role)")}</span>
        <textarea className="hagi-flow__input" rows={10} value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value.slice(0, 8000) })} />
      </label>
      <div className="hagi-flowpage__actions">
        <button type="button" className="hagi-flow__btn hagi-flow__btn--primary" onClick={save}>{t("Lưu vai", "Save role")}</button>
        {existing ? (
          <button type="button" className="hagi-flow__btn hagi-flow__btn--danger" onClick={remove}>
            {confirmDelete ? t("Bấm lần nữa để xoá", "Press again to delete") : t("Xoá vai", "Delete role")}
          </button>
        ) : null}
      </div>
    </div>
  );
}

# Catalog

Mỗi nhóm có một file: bảng "đang có gì" (cập nhật khi làm) và bảng plugin tham khảo từ chợ BB, xếp theo lượt cài.
Tính năng mới thuộc nhóm nào: xem [docs/ECOSYSTEM.md](../docs/ECOSYSTEM.md).

Ngày 2026-12-01 đã gộp 11 nhóm cũ thành các nhóm dưới đây (HaGi chốt). File gộp giữ nguyên bảng của nhóm cũ, mỗi nhóm cũ một mục "Phần cũ: …".

| Nhóm | Plugin | Gộp từ | Tham khảo |
|---|---|---|---|
| Trò chuyện | [hagi-chat](hagi-chat.md) | chat-reading, rich-render, composer | 76 |
| Khung app | [hagi-shell](hagi-shell.md) | appearance, thread-nav | 136 |
| Việc và agent | [hagi-work](hagi-work.md) | tasks-memory, agent-insight | 148 |
| Code và file | [hagi-code](hagi-code.md) | code-review, files | 100 |
| Vận hành | [hagi-ops](hagi-ops.md) | | 56 |
| Bot | [hagi-bots](hagi-bots.md) | | |
| Tài khoản và model | [hagi-ledger](hagi-ledger.md) | mới; **chưa có sườn plugin** | 153 |
| Không gộp | [_not-merged](_not-merged.md) | cloud, bảo mật, công cụ plugin | |

- `hagi-design` chưa có catalog: chợ BB không có danh mục tương ứng. Tạo khi bắt đầu tính năng design đầu tiên.
- Token/hạn mức nằm trong cả `hagi-work` (phần cũ agent-insight) và `hagi-ledger`. Khi làm Ledger thì lấy từ `hagi-ledger`.
- Việc xếp nhóm do script đoán theo danh mục và tên, có chỗ lệch. Cứ chuyển dòng sang file nhóm đúng.

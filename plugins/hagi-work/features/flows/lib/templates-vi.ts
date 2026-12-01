// Bản tiếng Việt của các flow mẫu (tên, mô tả, tên bước, câu hỏi duyệt). Viết riêng cho hagi-work, không chép.
// Chỉ chữ người dùng thấy; prompt của node agent giữ tiếng Anh vì agent đọc.
// Câu hỏi duyệt giữ nguyên từ khoá edge đọc (ACT / DEFER / DROP, done).
// Chỉ thay khi chữ còn đúng như bản mẫu gốc, nên flow người dùng đã sửa không bị đụng tới.
import type { Lang } from "../../../i18n";
import type { Graph } from "./graph";
import { TEMPLATE_GROUPS, TEMPLATE_SECTIONS, templateById } from "./templates";

type Vi = { name: string; description: string; ask?: Record<string, string> };

const TEMPLATE_VI: Record<string, Vi> = {
  "prompt-chaining": { name: "Prompt chaining (nối bước)", description: "Bước trước đưa kết quả cho bước sau, giữa chừng có một cổng kiểm có thể dừng chuỗi. Hình đơn giản nhất — dùng khi thứ tự các bước đã biết rõ từ trước." },
  routing: { name: "Routing (chia hướng)", description: "Một node phân loại việc, rồi edge có điều kiện gửi tới chuyên gia phù hợp." },
  "simple-merge": { name: "Chọn một hướng rồi gộp lại", description: "Một bộ phân loại, ba chuyên gia, một báo cáo. Khác `router`: các nhánh hội tụ lại, nên kết quả của nhánh được chọn vẫn còn ở cuối." },
  "multi-choice": { name: "Chọn nhiều hướng (inclusive or)", description: "Bước phân loại nêu những phần bị ảnh hưởng, và mọi phần được nêu đều chạy song song — một, hai hoặc cả ba. Khác router: không phải chọn một trong hai." },
  "deferred-choice": { name: "Để người chọn hướng", description: "Flow chuẩn bị sẵn, rồi người chọn nhánh. Dùng cho quyết định phụ thuộc điều run không thấy được — hạn chót, lời hứa trong buổi họp, mức chấp nhận rủi ro.", ask: { decide: "Bạn muốn đi hướng nào?\n\n{{survey}}\n\nBắt đầu câu trả lời bằng ACT, DEFER hoặc DROP; phần sau là của bạn." } },
  "parallel-sectioning": { name: "Chia phần chạy song song", description: "Ba góc nhìn chạy độc lập, một node gộp kết quả lại." },
  "ensemble-vote": { name: "Bỏ phiếu nhiều lần thử", description: "Ba lần trả lời độc lập cho cùng một câu hỏi, rồi đếm phiếu. Chỗ khớp nhau thì tin được; chỗ lệch nhau chính là điều cần biết." },
  "map-reduce": { name: "Map-reduce (mỗi phần một thread)", description: "Một node chia việc thành từng phần, mỗi phần chạy trong thread riêng, rồi một báo cáo gộp lại." },
  "plan-and-execute": { name: "Lập kế hoạch rồi làm", description: "Một planner chia việc thành các bước, mỗi bước chạy trong thread riêng, cuối cùng gộp kết quả. Số bước do run quyết định, không cố định trong flow." },
  debate: { name: "Tranh luận", description: "Nhiều lập trường trả lời cùng một câu hỏi, rồi phản biện nhau. Người điều phối đọc từng vòng và dừng khi các lập trường đã hội tụ, hoặc khi chỗ bất đồng đã rõ và không đổi nữa." },
  milestone: { name: "Mốc kiểm (milestone)", description: "Bước sau chỉ được chạy khi bước trước xác nhận nền đã vững. Edge đọc một field từ phần trước của run, nên cổng kiểm nằm ngay chỗ thu thập bằng chứng." },
  "state-machine": { name: "State machine (máy trạng thái)", description: "Một field giữ trạng thái, các edge là bước chuyển. Dùng cho việc kiểu duyệt hồ sơ, nơi câu \"đang ở đâu?\" có tên gọi chứ không chỉ là vị trí trong flow.", ask: { gather: "Phần còn thiếu đã nêu ở trên. Bổ sung vào, hồ sơ sẽ quay lại bước tiếp nhận.", escalate: "Không giải quyết được ở cấp này. Bạn quyết cách làm tiếp." } },
  "evaluator-optimizer": { name: "Vòng viết – chấm – sửa", description: "Viết nháp → phê bình → sửa, cho tới khi phê bình không còn gì đáng kể hoặc hết ngân sách." },
  "react-loop": { name: "ReAct (nghĩ → làm → xem)", description: "Nghĩ, làm một việc, xem kết quả, lặp lại. Vẽ thành flow để mỗi vòng là một thread đọc được — chạy trong một agent thì vòng lặp này không để lại dấu vết." },
  "harness-arc": { name: "Vòng làm trọn (có edge quay lại)", description: "Khảo sát → Lập kế hoạch → Làm → Review → Bàn giao. Review gửi REWORK quay lại bước làm — một vòng lặp thật, không phải nhảy lùi ngầm.", ask: { gate: "Duyệt bàn giao?" } },
  supervisor: { name: "Supervisor (giao việc rồi nhận lại)", description: "Người dẫn giao việc cho một chuyên gia, nhận lại quyền điều khiển và quyết định tiếp khi đã có kết quả. Khác routing: đây là vòng lặp, nhiều chuyên gia có thể chạy lần lượt." },
  hierarchical: { name: "Phân tầng (node là cả một flow)", description: "Một bước là cả một flow riêng, nhúng vào dạng subgraph. Các node của nó chạy trong run này và dùng chung state, nên bước sau đọc được kết quả bên trong." },
  swarm: { name: "Swarm (chuyền tay nhau)", description: "Các chuyên gia chuyền việc cho nhau: ai đang làm thì chỉ định người làm tiếp, cho tới khi có người báo xong. Không có node dẫn ở giữa." },
  guardrail: { name: "Chốt chặn trước bước không quay lại được", description: "Một bước kiểm đứng giữa phần làm và bước không thể hoàn tác, và nó có quyền từ chối. Điểm chính là thứ tự: chốt chặn chạy trước khi có gì đi ra ngoài, không phải sau." },
  "circuit-breaker": { name: "Ngắt mạch (thử lại, rồi hỏi người)", description: "Thử, kiểm, thử lại — nhưng sau một số vòng cố định thì vòng lặp ngắt và giao cho người, thay vì lặng lẽ tiêu hết ngân sách.", ask: { escalate: "Ba lần thử chưa tới đích. Kết quả ở trên — bạn muốn làm tiếp thế nào?" } },
  "saga-compensation": { name: "Saga (hoàn tác việc đã làm)", description: "Áp dụng thay đổi rồi kiểm — nếu kiểm hỏng thì một bước bù trừ đưa mọi thứ về như cũ. Dùng cho việc trải qua nhiều hệ thống, nơi không có một giao dịch nào bao trọn." },
  "fallback-chain": { name: "Dự phòng (thử, không được thì cách khác)", description: "Đường thẳng chạy trước. Nếu bỏ cuộc, đường thứ hai làm tiếp và biết vì sao đường đầu hỏng — nếu cũng bỏ cuộc thì run kết thúc bằng một bản giải trình thay vì báo lỗi." },
  "idea-to-concept": { name: "Ý tưởng → concept", description: "Cho ý nghĩ thô chưa thành việc. Một buổi hỏi đáp làm rõ ý và chọn dạng đầu ra (concept, epic, spec), rồi viết nháp và cô đọng. Không cần repo.", ask: { approval: "Đã đọc kết quả ở trên — có ổn không?" } },
  "concept-waves": { name: "Concept — theo từng đợt (chỉ điều đã nói)", description: "Viết concept theo từng đợt trên một khung cố định. Mỗi lần nhập được đưa vào, sau đó có bản Markdown đầy đủ. Agent diễn đạt và sắp xếp, nhưng không mở rộng chủ đề. Vòng review chỉ đặt câu hỏi khi được yêu cầu — và chỉ câu hỏi.", ask: { dictation: "Bản hiện tại:\n\n{{version}}\n\nĐợt tiếp: thêm, sửa, bỏ — hoặc hỏi chỗ thiếu (\"còn thiếu gì?\"), hoặc \"done\"." } },
  "concept-feature": { name: "Concept — tính năng trong repo này", description: "Khảo sát → Viết nháp → Chất vấn → Cô đọng. Cho concept triển khai trên code có sẵn: bản nháp đọc code, review gửi REWORK quay lại, kết quả là concept ngắn trên khung cố định.", ask: { approval: "Đã đọc concept ở trên — có ổn không?" } },
  "concept-architecture": { name: "Concept — kiến trúc & interface", description: "Khung → Phương án → Chọn → Chất vấn → Cô đọng. Cho ranh giới module và thiết kế API: nhiều bản nháp đặt cạnh nhau, một bản thắng, concept chỉ nêu bản đó.", ask: { approval: "Đã đọc concept ở trên — ranh giới đã chọn có ổn không?" } },
  "concept-domain": { name: "Concept — nghiệp vụ", description: "Tìm hiểu → Viết nháp → Chất vấn → Cô đọng. Cho concept sản phẩm và quy trình không dính tới code: nền tảng lấy từ tìm hiểu thay vì repo, khung cuối cùng giống nhau.", ask: { approval: "Đã đọc concept ở trên — có ổn không?" } },
  "dev-tdd": { name: "Phát triển — concept → kế hoạch → làm → test", description: "Trọn vòng cho tính năng mới: concept ngắn, được review, chuyển thành kế hoạch từng bước, làm theo test-first, và chỉ cho qua khi test thật sự xanh.", ask: { approval: "Test xanh, review đạt — nhận không?" } },
  "dev-bugfix": { name: "Phát triển — bug: chẩn đoán → test tái hiện → sửa → test", description: "Để sửa bug: tái hiện và chứng minh nguyên nhân trước, rồi một test đỏ ghim bug lại, rồi mới sửa. Test đỏ thì quay lại.", ask: { approval: "Bug đã sửa và có test giữ — nhận không?" } },
  "dev-refactor": { name: "Phát triển — refactor từng bước nhỏ", description: "Kế hoạch dựng lại chia thành bước rất nhỏ, rồi lần lượt: làm, test, sang bước tiếp. Hành vi phải giữ nguyên suốt quá trình.", ask: { approval: "Dựng lại xong, test xanh — nhận không?" } },
  "project-end-to-end": { name: "Dự án — concept và làm", description: "Nhúng \"Ý tưởng → concept\" dạng subgraph rồi làm theo kết quả: kế hoạch, làm, test. Đỏ thì quay lại bước làm. Cho việc chưa thành task và cần kết thúc bằng code chạy được.", ask: { signoff: "Đã đọc concept, phần làm và kết quả test ở trên — được chưa?" } },
  "owner-check-loop": { name: "Vòng làm – kiểm (trên crew)", description: "Chạy trên crew thay vì thread mới: member dev-owner làm, member dev-check kiểm, \"fail\" quay lại owner — tối đa ba vòng, rồi bạn quyết. Cần plugin Crew; clone rồi thay \"my-crew\" bằng tên crew của bạn.", ask: { gate: "Kết quả kiểm: {{check}}\n\nNhận thay đổi như đang có trong working tree?" } },
};


const LABEL_VI: Record<string, string> = {
  Extract: "Trích ra", "Check the material": "Kiểm tư liệu", Shape: "Định hình", Polish: "Trau chuốt",
  Classify: "Phân loại", Diagnose: "Chẩn đoán", Build: "Làm", Answer: "Trả lời", Investigate: "Điều tra",
  "Write up": "Viết báo cáo", Triage: "Phân loại", Backend: "Backend", Frontend: "Frontend", Docs: "Docs",
  Survey: "Khảo sát", "Your decision": "Bạn quyết", "Act on it": "Làm theo", "Write it down": "Ghi lại",
  Split: "Chia", "View A — correctness": "Góc A — đúng sai", "View B — simplicity": "Góc B — đơn giản",
  "View C — risk": "Góc C — rủi ro", Merge: "Gộp", Frame: "Đặt khung", "Cautious take": "Góc thận trọng",
  "Direct take": "Góc thẳng", "Contrarian take": "Góc phản biện", Tally: "Đếm phiếu",
  "Collect units": "Gom các phần", "Handle one unit": "Làm một phần", Bundle: "Gộp lại", Plan: "Lập kế hoạch",
  "Carry out one step": "Làm một bước", Speak: "Phát biểu", Moderate: "Điều phối", "Next round": "Vòng tiếp",
  Verdict: "Kết luận", "Verify the ground": "Kiểm nền", Prepare: "Chuẩn bị", "Roll out": "Triển khai",
  Hold: "Tạm dừng", Intake: "Tiếp nhận", "Gather what is missing": "Bổ sung phần thiếu", "Work it": "Xử lý",
  Escalate: "Chuyển cấp trên", Close: "Đóng", Draft: "Viết nháp", Critique: "Phê bình", Revise: "Sửa",
  Reason: "Nghĩ", Act: "Làm", Observe: "Xem kết quả", Explore: "Khảo sát", Review: "Review",
  "Human approval": "Người duyệt", "Hand over": "Bàn giao", Lead: "Người dẫn", "Code specialist": "Chuyên gia code",
  "Docs specialist": "Chuyên gia docs", "Checks specialist": "Chuyên gia kiểm", "Wrap up": "Tổng kết",
  Brief: "Giao việc", "Produce it": "Làm ra", "Verify against reality": "Đối chiếu thực tế", Research: "Tìm hiểu",
  Write: "Viết", Guard: "Chốt chặn", Apply: "Áp dụng", Attempt: "Thử", Check: "Kiểm",
  "Hand over to a person": "Giao cho người", Report: "Báo cáo", "Plan with an undo": "Kế hoạch kèm cách hoàn tác",
  Verify: "Kiểm", Undo: "Hoàn tác", "Direct route": "Đường thẳng", "Other route": "Đường khác",
  "Give up, in writing": "Dừng, có giải trình", Sharpen: "Làm rõ", Distill: "Cô đọng", "Work in": "Đưa vào",
  "Next wave": "Đợt tiếp", "Review (questions only)": "Review (chỉ hỏi)", Grill: "Chất vấn",
  "Frame & vocabulary": "Khung & thuật ngữ", "Draft options": "Nháp các phương án", Decide: "Chọn",
  Concept: "Concept", "Grill the concept": "Chất vấn concept", "Build (TDD)": "Làm (TDD)", Test: "Test",
  "Reproduction test": "Test tái hiện", Fix: "Sửa", "Rebuild plan": "Kế hoạch dựng lại",
  "Grill the plan": "Chất vấn kế hoạch", "Next step": "Bước tiếp", Progress: "Tiến độ",
  "Work out the concept": "Làm concept", "Human sign-off": "Người ký duyệt", "Owner builds": "Owner làm",
};

const GROUP_VI: Record<keyof typeof TEMPLATE_GROUPS, string> = {
  pattern: "Mẫu — flow kinh điển",
  work: "Việc — flow cho repo này",
};

const SECTION_VI: Record<keyof typeof TEMPLATE_SECTIONS, string> = {
  "pattern-sequence": "Mẫu — bước nối bước",
  "pattern-branch": "Mẫu — chọn một nhánh",
  "pattern-parallel": "Mẫu — nhiều nhánh cùng lúc",
  "pattern-state": "Mẫu — trạng thái và vòng lặp",
  "pattern-delegating": "Mẫu — flow giao cho flow khác",
  "pattern-reliability": "Mẫu — độ tin cậy",
  "work-before": "Việc — trước khi có task",
  "work-concept": "Việc — viết concept",
  "work-building": "Việc — làm",
  "work-both-ends": "Việc — trọn hai đầu",
};

export const ownGraphsLabel = (lang: Lang) => (lang === "vi" ? "Flow của bạn" : "Your graphs");

export function groupLabel(key: string, english: string, lang: Lang): string {
  if (lang === "en") return english;
  return (GROUP_VI as Record<string, string>)[key] ?? (SECTION_VI as Record<string, string>)[key] ?? english;
}

/**
 * Flow mẫu theo tiếng đang chọn. Chỉ thay chữ còn đúng như bản gốc,
 * nên một flow trùng id nhưng đã sửa giữ nguyên phần đã sửa.
 */
export function localizeGraph(graph: Graph, lang: Lang): Graph {
  const vi = TEMPLATE_VI[graph.id];
  const original = templateById(graph.id);
  if (lang === "en" || !vi || !original) return graph;
  const same = (a: string, b: string | undefined) => b !== undefined && a === b;
  return {
    ...graph,
    name: same(graph.name, original.name) ? vi.name : graph.name,
    description: same(graph.description, original.description) ? vi.description : graph.description,
    nodes: graph.nodes.map((node) => {
      const base = original.nodes.find((entry) => entry.id === node.id);
      const label = same(node.label, base?.label) ? (LABEL_VI[node.label] ?? node.label) : node.label;
      const ask = vi.ask?.[node.id];
      const prompt = node.kind === "human" && ask && same(node.prompt, base?.prompt) ? ask : node.prompt;
      return { ...node, label, prompt };
    }),
  };
}

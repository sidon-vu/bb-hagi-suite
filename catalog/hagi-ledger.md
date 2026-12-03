# hagi-ledger — Tài khoản và model

Như hg-ledger của paseo-hagi: nhiều tài khoản cho một provider, cô lập credential, đổi tài khoản giữ context, theo dõi token/hạn mức, gateway model.

## Quyết định đã chốt

- 2026-12-03: tối ưu prompt có đúng 2 kiểu, lấy từ 2 skill trong magpie Library (đã chốt từ đầu): `ambitious` = skill `be-ambitious`, tên hiện "Chuyên gia" (mặc định, sâu hơn chứ không rộng hơn); `delusional` = skill `be-delusional`, tên hiện "Tham vọng" (đẩy mục tiêu lên một bậc độ lớn, kèm ràng buộc cứng). Chỉ dẫn gửi cho model viết tiếng Anh, chép tóm tắt từ 2 skill vào `pi.ts` (không đọc skill lúc chạy, vì magpie có lúc không chạy). Model làm bước phân tích thầm và chỉ trả bản viết lại. Kiểu lưu ở cài đặt `optimizerStyle`; giá trị lạ hoặc kiểu cũ đã bỏ thì rơi về `ambitious`. Đã nhầm một lần: 2026-12-03 tôi làm 4 kiểu chung (rõ ràng, ngắn gọn, chi tiết, sửa chính tả) thay cho 2 kiểu này, đã gỡ. Đã chốt (2026-12-03) giữ nội dung gắn trong code, không dùng skill thật của Pi: Pi chỉ liệt kê skill cho model tự chọn và cần công cụ đọc file, mà tính năng này tắt hết công cụ (`noTools: "all"`); cách `/skill:` ép dùng thì phải ghi file ra đĩa, thêm việc mà không tự đồng bộ được với magpie.
- Chưa kiểm: model trên Magpie thật có trả đúng bản viết lại (không kèm phần phân tích) với 2 kiểu này không; test hiện dùng Magpie giả (`test/pi-smoke.mts`, 5 check).
- 2026-12-03: Pi SDK (`@earendil-works/pi-coding-agent`) đặt ở `hagi-ledger`. Lý do: cùng chỗ với tài khoản và theo dõi token/hạn mức, sau này làm tính năng theo dõi dễ hơn. Plugin này phải luôn bật. Chưa kiểm: BB có ép plugin luôn bật không.
- 2026-12-03: đã tạo sườn `plugins/hagi-ledger/` (package.json, server.ts, app.tsx, tsconfig.json, README.md, i18n.ts đồng bộ từ kit) và thêm vào `.bb/plugins.json`. Icon `KeyRound`. SDK 0.6.216. `bb plugin build` thành công, `npm audit` 0 lỗ hổng. Chưa thêm tính năng, chưa thêm `@earendil-works/pi-coding-agent`.
- 2026-12-03: đã cài vào BB từ `git:https://github.com/sidon-vu/bb-hagi-suite@feat/hagi-ledger-sketch` (commit `eaafcea`, `--plugin hagi-ledger`). Trạng thái: running, log `loaded version 0.0.1`. Chưa kiểm giao diện: icon `KeyRound` và slot trong app.
- Pi không dùng `~/.pi/agent` của máy. Provider và model cấu hình trong cài đặt plugin. Key không ghi vào file.
- Tính năng tối ưu prompt không cần MCP (chỉ đọc text rồi trả text, tắt hết công cụ). Nạp MCP vào SDK chưa kiểm.
- Chưa chốt: bản Pi đóng gói. hgpi ghim 0.87.0, Pi trên máy là 1.7.0.

## Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
| Tối ưu prompt bằng Pi (prompt-optimizer) | `promptOptimizer` | xong | — | Model chọn ở mục cài đặt từ danh sách Magpie. Kiểu viết lại ở `optimizerStyle` (2 kiểu: Chuyên gia, Tham vọng). RPC: `ledger_optimize_prompt`, `ledger_list_models`, `ledger_set_optimizer_model`, `ledger_set_optimizer_style`, `ledger_status` (trả `enabled` và `style`, cho nút đũa phép ở hagi-chat). |

## Plugin tham khảo (153, tạo ngày 2026-12-01 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Usage Tracker | MateoCerquetella | [repo](https://github.com/MateoCerquetella/bb-plugins/tree/HEAD/plugins/usage-tracker) | 775 | Compact Codex, Claude, Cursor, Grok, OpenCode, Antigravity, and DeepSeek usage … | chưa kiểm tra | ứng viên |  |
| Bots Sidebar | tobi | [repo](https://github.com/tobi/bb-bots-sidebar) | 491 | Keep specialist bots, their memory, and their conversations together across pro… | chưa kiểm tra | ứng viên |  |
| Handoff | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-handoff) | 466 | Move a session between agents and machines, in both directions — hand off a bb … | chưa kiểm tra | ứng viên |  |
| Context Meter | Hazihell | [repo](https://github.com/Hazihell/bb-plugin-context-meter) | 443 | Keeps threads in the smart zone, by tracking context against a limit you set ra… | chưa kiểm tra | ứng viên |  |
| Burn | kalindudc | [repo](https://github.com/kalindudc/burn) | 431 | See what every agent thread costs in dollars while it runs, per prompt and acro… | chưa kiểm tra | ứng viên |  |
| Google Antigravity (ACP) | rawizhere | [repo](https://github.com/rawizhere/bb-plugin-antigravity-acp) | 393 | Adds Google Antigravity as a bb agent provider through its official ACP server … | chưa kiểm tra | ứng viên |  |
| Usage | MayankBansal12 | [repo](https://github.com/MayankBansal12/bb-plugin-usage) | 382 | Coding-agent token usage and estimated API cost across enrolled machines. | chưa kiểm tra | ứng viên |  |
| AI Usage | neoromantic | [repo](https://www.npmjs.com/package/@goodit/bb-plugin-ai-usage) | 361 | Shows your team's Claude Code, Codex and Grok subscriptions: what is left of ea… | chưa kiểm tra | ứng viên |  |
| MCP Manager | sankalpaacharya | [repo](https://github.com/sankalpaacharya/bb-mcp-manager) | 309 | Inspect MCP server configurations across coding harnesses. | chưa kiểm tra | ứng viên |  |
| Antigravity | amrtawfik160 | [repo](https://github.com/amrtawfik160/bb-plugin-antigravity) | 287 | Runs bb threads on Google Antigravity through the agy CLI and ACP adapter, with… | chưa kiểm tra | ứng viên |  |
| Auto Compact | Dummy-pixel-hash | [repo](https://github.com/Dummy-pixel-hash/bb-plugin-auto-compact) | 279 | Compacts thread context automatically once usage reaches a configurable percent… | chưa kiểm tra | ứng viên |  |
| Usage | iamEvanYT | [repo](https://github.com/iamEvanYT/bb-usage-page) | 219 | Tracks Claude Code, Codex, and Pi token usage with estimated API costs in a bb … | chưa kiểm tra | ứng viên |  |
| Bots | prakashchokalingam | [repo](https://github.com/prakashchokalingam/bb-plugin-bots) | 207 | Adds a Bots panel to the BB sidebar where you create named bots with their own … | chưa kiểm tra | ứng viên |  |
| Antigravity Usage | defacid | [repo](https://github.com/defacid/bb-antigravity-usage) | 192 | See separate Antigravity weekly quota windows for Gemini and Claude/GPT models … | chưa kiểm tra | ứng viên |  |
| Context Health | MacHatter1 | [repo](https://github.com/MacHatter1/bb-context-health) | 192 | Inspect thread context usage, skills, instructions and conversation content. | chưa kiểm tra | ứng viên |  |
| Computer Use | juanbermudez | [repo](https://github.com/juanbermudez/bb-plugin-cua-driver) | 169 | Gives bb agents background desktop and Chromium browser control, powered by the… | chưa kiểm tra | ứng viên |  |
| Headroom | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-headroom) | 130 | Context budget monitoring — token headroom for BB agent threads. | chưa kiểm tra | ứng viên |  |
| Antigravity Provider + | tymshe | [repo](https://github.com/tymshe/bb-plugin-antigravity-plus) | 128 | Upgrade BB's Antigravity ACP setup with 5h/7d quotas, Auto, /plan, question car… | chưa kiểm tra | ứng viên |  |
| GigaAM Voice Input | AiXenix | [repo](https://github.com/AiXenix/bb-plugin-gigaam) | 125 | Offline Russian voice input powered by GigaAM v3. Installs and runs the model o… | chưa kiểm tra | ứng viên |  |
| Provider Usage | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-provider-usage) | 114 | Subscription limits, remaining quota, and global token usage across providers. | chưa kiểm tra | ứng viên |  |
| BB Agent Toolbox | rawizhere | [repo](https://github.com/rawizhere/bb-plugin-bb-agent-toolbox) | 113 | Gives any coding agent (opencode, Prime Agent, Google Antigravity, Codex, Claud… | chưa kiểm tra | ứng viên |  |
| Agent Plugins | patleeman | [repo](https://github.com/patleeman/bb-plugins/tree/HEAD/packages/bb-plugin-agent-plugins) | 107 | Installs plugins that follow the Agent Plugins spec in BB, making their skills … | chưa kiểm tra | ứng viên |  |
| Kimi Code | dpolishuk | [repo](https://github.com/dpolishuk/bb-kimi-code) | 107 | Adds Moonshot's Kimi Code as a provider: run its threads from bb's provider pic… | chưa kiểm tra | ứng viên |  |
| Antigravity CLI Provider [Experimental] | dionis-d | [repo](https://github.com/dionis-d/bb-plugin-antigravity) | 104 | Plan and code with Google Antigravity inside BB. Choose a model and reasoning l… | chưa kiểm tra | ứng viên |  |
| Agent Roles | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/agent-roles) | 101 | Create reusable specialist profiles and start focused agent work. Optional Role… | chưa kiểm tra | ứng viên |  |
| Handsfree | swairshah | [repo](https://github.com/swairshah/bb-handsfree) | 98 | Adds a hands-free voice operator to bb: talk to an agent that focuses threads, … | chưa kiểm tra | ứng viên |  |
| Grok Build Usage | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-grok-build-usage) | 88 | Adds Grok Build subscription usage to BB's Settings → Usage Limits page. | chưa kiểm tra | ứng viên |  |
| Crew | sajov | [repo](https://github.com/sajov/bb-plugins/tree/HEAD/bb-plugin-crew) | 84 | Run a standing team of agents that message each other, hand off work and wait f… | chưa kiểm tra | ứng viên |  |
| Agent Tools | VKirill | [repo](https://github.com/VKirill/bb-plugin-agent-tools) | 83 | Show which MCP servers and skills each BB machine actually has, then bring them… | chưa kiểm tra | ứng viên |  |
| DeepSeek Harness | hv-V6 | [repo](https://github.com/hv-V6/bb-plugin-deepseek-harness) | 82 | Run DeepSeek Harness (dsh) threads in bb over ACP, with Standard, Creator, and … | chưa kiểm tra | ứng viên |  |
| OpenCode v2 | iamEvanYT | [repo](https://github.com/iamEvanYT/bb-plugin-opencode2) | 81 | Run BB threads through an installed OpenCode v2 server. | chưa kiểm tra | ứng viên |  |
| Desktop & Browser Agent | qwadrox | [repo](https://github.com/qwadrox/bb-plugin-desktop-browser-agent) | 73 | Computer use for bb agents: desktop apps and browser windows through Cua Driver… | chưa kiểm tra | ứng viên |  |
| Voice Input | VKirill | [repo](https://github.com/VKirill/bb-plugin-voice-input) | 73 | Dictate into any BB chat and get clean text back, with your product names spell… | chưa kiểm tra | ứng viên |  |
| Muse Code | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-provider-muse) | 72 | Run Meta's Muse Code agent in BB threads: streaming timeline, approvals, subage… | chưa kiểm tra | ứng viên |  |
| Tokenomics | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-tokenomics) | 72 | See what your threads cost in tokens and time, and whether your subscription's … | chưa kiểm tra | ứng viên |  |
| Autorouter | jjcm | [repo](https://github.com/jjcm/bb-plugin-autorouter) | 71 | Routes new BB threads using task difficulty, live provider quota, benchmark cap… | chưa kiểm tra | ứng viên |  |
| Usage Meter | xMinor-1 | [repo](https://github.com/xMinor-1/bb-plugins/tree/HEAD/plugins/usage-meter) | 70 | Shows Claude subscription limits as two rings around a sidebar footer button — … | chưa kiểm tra | ứng viên |  |
| GitHub Copilot | trieloff | [repo](https://github.com/ai-ecoverse/bb-gh-copilot) | 67 | Registers GitHub Copilot CLI as the acp-gh-copilot provider in bb. | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Lanes | slogsdon | [repo](https://www.npmjs.com/package/bb-plugin-lanes) | 62 | Model lane headroom: Claude, Codex, OpenCode Go, and OpenRouter in one place. | chưa kiểm tra | ứng viên |  |
| Claude Switcher | Finolaina | [repo](https://github.com/Finolaina/bb-plugin-claude-switcher) | 61 | See every Claude Code account in one usage panel, pick the account before a new… | chưa kiểm tra | ứng viên |  |
| Agent Proxy | smsunarto | [repo](https://www.npmjs.com/package/@smsunarto/bb-plugin-agent-proxy) | 58 | Run CLIProxyAPI as a persistent macOS or Linux service with OAuth accounts, pro… | chưa kiểm tra | ứng viên |  |
| Pool Usage | rebryk | [repo](https://github.com/rebryk/bb-plugins/tree/HEAD/pool-usage) | 58 | See how much of each provider's capacity is in use and when it frees up, right … | chưa kiểm tra | ứng viên |  |
| Model Presets | xkrsz | [repo](https://github.com/xkrsz/bb-model-presets) | 57 | Adds a preset menu to the New thread composer that sets provider, model, effort… | chưa kiểm tra | ứng viên |  |
| Rtk | prismatic7 | [repo](https://github.com/prismatic7/bb-plugin-rtk) | 57 | Agent-invoked shell tool — rewrites commands through the external rtk CLI for f… | chưa kiểm tra | ứng viên |  |
| Devin | Alg0rix | [repo](https://github.com/Alg0rix/bb-plugin-devin) | 56 | Run coding tasks with Devin from a BB thread. Devin appears in the provider pic… | chưa kiểm tra | ứng viên |  |
| Voice Mode | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-voice-mode) | 54 | Talk to a thread's agent hands-free, like ChatGPT or Codex voice. When the comp… | chưa kiểm tra | ứng viên |  |
| KERNEL Browser | kernel | [repo](https://github.com/kernel/bb-ide-plugin) | 51 | Open, watch, and drive KERNEL cloud browsers from bb threads and the bb CLI. | chưa kiểm tra | ứng viên |  |
| Prime Agent (ACP) | rawizhere | [repo](https://github.com/rawizhere/bb-plugin-prime-agent-acp) | 48 | Runs bb threads on Prime Agent (by Prime Intellect) through its native ACP prot… | chưa kiểm tra | ứng viên |  |
| ZCode | dpolishuk | [repo](https://github.com/dpolishuk/bb-zcode) | 48 | Run local ZCode sessions with streaming replies, tool activity, approvals, and … | chưa kiểm tra | ứng viên |  |
| Magic Compose | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/magic-compose) | 46 | Choose where a new thread runs as you type your prompt. Let Jev select the proj… | chưa kiểm tra | ứng viên |  |
| Fast Switch Accounts | fzrx-ego | [repo](https://github.com/fzrx-ego/bb-plugin-claude-accounts) | 43 | Switch Claude Code or Codex logins when quota runs out, and start a new BB thre… | chưa kiểm tra | ứng viên |  |
| ChatGPT Realtime Connection | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/codex-realtime) | 42 | Run Voice Mode's voice chats on your ChatGPT subscription instead of a separate… | chưa kiểm tra | ứng viên |  |
| OpenRouter Inference | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/openrouter-inference) | 41 | Choose the OpenRouter model that writes your thread titles and commit messages.… | chưa kiểm tra | ứng viên |  |
| Turn TPS | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-turn-tps) | 41 | Show tokens per second on every completed turn, so a slow answer is visible wit… | chưa kiểm tra | ứng viên |  |
| Limits — usage rings | artwist-polyakov | [repo](https://github.com/artwist-polyakov/bb-plugins/tree/HEAD/limits) | 39 | A floating pill in the bottom-right corner shows how much of your coding-plan q… | chưa kiểm tra | ứng viên |  |
| Usage Bar | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/usage-bar) | 39 | Keep provider quotas and reset times above the sidebar footer. Open quota detai… | chưa kiểm tra | ứng viên |  |
| Agent Reload | dennzimm | [repo](https://github.com/dennzimm/bb-plugin-agent-reload) | 38 | Restart a thread's agent so it picks up MCP servers and config added after the … | chưa kiểm tra | ứng viên |  |
| Cache Watch | SergeyZh | [repo](https://github.com/SergeyZh/bb-plugin-cache-watch) | 37 | Inspect prompt-cache usage and opt in to time-limited keepalive turns for idle … | chưa kiểm tra | ứng viên |  |
| Companion Chat | divyesh-puri | [repo](https://github.com/divyesh-puri/bb-plugin-companion-chat) | 36 | Opens a fresh hidden thread beside the current BB conversation with independent… | chưa kiểm tra | ứng viên |  |
| Role Picker | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/role-picker) | 35 | Choose a specialist in the composer without leaving the conversation. Includes … | chưa kiểm tra | ứng viên |  |
| Receipts | ChrBoebel | [repo](https://github.com/ChrBoebel/bb-plugin-receipts) | 34 | Compare coding-agent token usage and estimated API cost in one dashboard. Switc… | chưa kiểm tra | ứng viên |  |
| Perspectives | phosphorco | [repo](https://www.npmjs.com/package/@phosphorco/bb-plugin-perspectives) | 33 | Independent expert help and phase-bounded perspective synthesis for bb agents. | chưa kiểm tra | ứng viên |  |
| Factory Droid | trieloff | [repo](https://github.com/ai-ecoverse/bb-droid) | 32 | Registers Factory.ai's Droid CLI as the acp-droid provider in bb. | chưa kiểm tra | ứng viên |  |
| Command Code | aqidd | [repo](https://github.com/aqidd/bb-plugin-command-code) | 31 | Runs BB threads on any of Command Code's 70 coding models, so a bug has to surv… | chưa kiểm tra | ứng viên |  |
| Claude Account Switcher | benegessarit | [repo](https://github.com/benegessarit/bb-plugin-claude-account-switcher) | 29 | Rebind one BB Claude Code session to the verified subscription login on its mac… | chưa kiểm tra | ứng viên |  |
| Ultimate Usage Widgets | ponomr | [repo](https://github.com/ponomr/bb-plugin-usage-forecast) | 28 | Your Claude Code and Codex limits wherever you look in bb: in the page header, … | chưa kiểm tra | ứng viên |  |
| Account Pool Balanced | OXI-717 | [repo](https://github.com/OXI-717/bb-plugins/tree/HEAD/plugins/account-pool-balanced) | 27 | Keep coding across multiple accounts when one reaches its limit. Route Claude C… | chưa kiểm tra | ứng viên |  |
| Jev, Please Proceed | lawrenceluk | [repo](https://github.com/lawrenceluk/bb-plugin-jev-please-proceed) | 27 | Keep agents moving when they stop only to ask for an unnecessary confirmation. … | chưa kiểm tra | ứng viên |  |
| Kimi Usage | fgbm | [repo](https://github.com/fgbm/bb-plugin-kimi-usage) | 27 | Shows the Kimi Code 5-hour and monthly limits in bb's usage panel, where no col… | chưa kiểm tra | ứng viên |  |
| ZCode Provider | emlevsky777 | [repo](https://github.com/emlevsky777/bb-plugin-zcode) | 27 | Use GLM-5.4 in bb on macOS through ZCode when your Z.ai Coding Plan offers it. … | chưa kiểm tra | ứng viên |  |
| Souls | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-souls) | 26 | Create reusable personas for BB threads, import agent files, and build speciali… | chưa kiểm tra | ứng viên |  |
| Provider Authentication | wjin17 | [repo](https://github.com/wjin17/bb-plugin-provider-authentication) | 25 | Authenticates and reauthenticates Claude Code on connected bb machines from BB … | chưa kiểm tra | ứng viên |  |
| tokenmaxx | pedroapfilho | [repo](https://github.com/pedroapfilho/bb-plugin-tokenmaxx) | 25 | Shows every Codex and Claude Code account tokenmaxx manages, with live rate-lim… | chưa kiểm tra | ứng viên |  |
| Usage Pace | chug2k | [repo](https://github.com/chug2k/bb-plugin-usage-pace) | 25 | Tells you if your current rate lasts until each quota window resets. In bb's us… | chưa kiểm tra | ứng viên |  |
| Ollama Fleet | aaronphifer | [repo](https://github.com/aaronphifer/bb-plugin-ollama-fleet) | 22 | Route local inference across your Ollama servers and see which model handled ea… | chưa kiểm tra | ứng viên |  |
| Preset Buttons | marospekarik | [repo](https://github.com/marospekarik/bb-plugin-preset-buttons) | 22 | Starts a new thread on the harness you meant to use, not the one the last threa… | chưa kiểm tra | ứng viên |  |
| Firstmate | amrtawfik160 | [repo](https://github.com/amrtawfik160/bb-plugin-firstmate) | 21 | Turn one thread into a crew: dispatch parallel agent ships in their own worktre… | chưa kiểm tra | ứng viên |  |
| Qwen CLI [Experimental] | dionis-d | [repo](https://github.com/ols-md/bb-plugin-qwen-cli) | 21 | Code with your Qwen account inside BB. Choose CLI-discovered models, switch bet… | chưa kiểm tra | ứng viên |  |
| Kimi Quota | Anatolt | [repo](https://github.com/Anatolt/bb-plugin-kimi-quota) | 20 | See Kimi Code quota beside Codex and Claude limits in one BB usage card. Shows … | chưa kiểm tra | ứng viên |  |
| Agent Retry | euanguo | [repo](https://github.com/euanguo/bb-plugin-agent-retry) | 19 | Retry a failed turn instead of accepting it as the end of the work. It retries … | chưa kiểm tra | ứng viên |  |
| Mixture of Agents | VKirill | [repo](https://github.com/VKirill/bb-plugin-moa) | 19 | Compare two independent perspectives before your chat model acts on each reques… | chưa kiểm tra | ứng viên |  |
| Usage Limits | dmitriikapustin | [repo](https://github.com/dmitriikapustin/bb-plugins-by-kapustin/tree/HEAD/plugins/usage-limits) | 18 | See provider quota windows and reset times without leaving your work. View deta… | chưa kiểm tra | ứng viên |  |
| ZCode ACP | ichinya | [repo](https://github.com/ichinya/bb-plugin-zcode) | 18 | Use your ZCode Coding Plan, free Start Plan and personal API models in BB. Inst… | chưa kiểm tra | ứng viên |  |
| Factory Droid | bentossell | [repo](https://github.com/bentossell/bb-plugin-factory-droid) | 15 | Use Factory Droid as a native agent provider in bb: live model catalog, reasoni… | chưa kiểm tra | ứng viên |  |
| Cache Compact | AdzeB | [repo](https://github.com/AdzeB/bb-plugin-cache-compact) | 14 | Compact idle threads minutes before their prompt cache expires, so compaction r… | chưa kiểm tra | ứng viên |  |
| CLI Agents | VKirill | [repo](https://github.com/VKirill/bb-plugin-cli-agents) | 14 | Choose native session agents for supported CLIs on local or remote BB machines. | chưa kiểm tra | ứng viên |  |
| FirstMate Crew | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/firstmate-crew) | 14 | Hand one agent your to-do list and it runs a crew of worker threads, each in it… | chưa kiểm tra | ứng viên |  |
| OMP Subagents | IMPOSTOR15 | [repo](https://github.com/IMPOSTOR15/bb-plugin-omp-subagents) | 14 | Watch OMP subagents work instead of staring at a "Ran tool" row. Each spawn get… | chưa kiểm tra | ứng viên |  |
| Lego | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-lego) | 13 | Plan a task as a Lego instruction book: builder agents build the bags in parall… | chưa kiểm tra | ứng viên |  |
| Route | lanjak | [repo](https://github.com/lanjak/bb-plugin-route) | 13 | Hand mechanical edits to a cheaper agent, ask another model, or get a ranked de… | chưa kiểm tra | ứng viên |  |
| Hide Models | brzvsk | [repo](https://github.com/brzvsk/bb-plugins/tree/HEAD/plugins/model-visibility) | 12 | Keep the model picker short without losing access to any model. Move chosen mod… | chưa kiểm tra | ứng viên |  |
| Usage Explorer | ahsan7162 | [repo](https://github.com/ahsan7162/bb-plugin-claude-usage) | 12 | AI coding usage by session, day and model, read by ccusage from Claude Code, Co… | chưa kiểm tra | ứng viên |  |
| Claude Auth | Hazihell | [repo](https://github.com/Hazihell/bb-plugin-claude-auth) | 11 | Authenticate Claude Code CLI remotely or on mobile via Tailscale, inspect token… | chưa kiểm tra | ứng viên |  |
| Context Katamari | brsbl | [repo](https://github.com/brsbl/bb-plugins/tree/HEAD/plugins/context-katamari) | 11 | Shows how full each thread's context window is as a katamari that grows with ev… | chưa kiểm tra | ứng viên |  |
| GitHub Copilot Usage | defacid | [repo](https://github.com/defacid/bb-copilot-usage) | 11 | See GitHub Copilot AI-credit or premium-request usage beside your other BB prov… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Higgsfield Credits | VladPolet | [repo](https://github.com/VladPolet/bb-plugin-higgsfield) | 11 | Shows how many Higgsfield credits you have, when they reset, and how many will … | chưa kiểm tra | ứng viên |  |
| Context Handoff | RoRoGitr | [repo](https://github.com/RoRoGitr/bb-plugin-context-handoff) | 10 | Track context usage as a percentage and safely continue long tasks in fresh thr… | chưa kiểm tra | ứng viên |  |
| fx | MayankBansal12 | [repo](https://github.com/MayankBansal12/bb-plugin-fx-provider) | 10 | Run BB threads with the fx coding agent. | chưa kiểm tra | ứng viên |  |
| MoA Provider | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-moa-provider) | 10 | Adds a Mixture of Agents provider: advisor models answer first, then an aggrega… | chưa kiểm tra | ứng viên |  |
| Kilo Code | masked8knights | [repo](https://github.com/masked8knights/bb-kilocode) | 9 | First-class Kilo Code provider for BB. | chưa kiểm tra | ứng viên |  |
| Model Favorites | QUNETOL57 | [repo](https://github.com/QUNETOL57/bb-model-favorites) | 9 | Keep the models you actually use one tab away in every model picker. Star a mod… | chưa kiểm tra | ứng viên |  |
| RouterAI | router-ai | [repo](https://github.com/router-ai/bb-plugin-routerai) | 9 | Run bb threads on Claude, GPT, DeepSeek, Qwen, Kimi and about 300 other tool-ca… | chưa kiểm tra | ứng viên |  |
| Save My Model | MateoCerquetella | [repo](https://github.com/MateoCerquetella/bb-plugins/tree/HEAD/plugins/save-my-model) | 9 | Give every BB machine its own provider, model, and reasoning preference. Config… | chưa kiểm tra | ứng viên |  |
| Codex Quota | ai-babai | [repo](https://github.com/ai-babai/bb-plugin-codex-quota) | 8 | See how much OpenAI Codex quota is left and when it resets, right in your BB ch… | chưa kiểm tra | ứng viên |  |
| Gearshift | vanZeben | [repo](https://github.com/vanZeben/bb-gearshift) | 8 | Routes every message to the right model and effort for its size, on any provide… | chưa kiểm tra | ứng viên |  |
| Magpie | vaayne | [repo](https://github.com/vaayne/agent-kit/tree/HEAD/bb-extensions/magpie) | 8 | Connect BB to a Magpie gateway and see what your agents cost. The Magpie page s… | chưa kiểm tra | ứng viên |  |
| Model Pricing | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/model-pricing) | 8 | Compare what every AI model costs per million tokens, across Anthropic, OpenAI,… | chưa kiểm tra | ứng viên |  |
| Pi Durable | VanDalkvist | [repo](https://github.com/VanDalkvist/bb-plugin-provider-pi-durable) | 8 | Run BB threads with Pi Durable ACID SQLite runtime, offering persistent convers… | chưa kiểm tra | ứng viên |  |
| Copilot AI Credits | balazstasi | [repo](https://github.com/balazstasi/bb-plugin-copilot-aic-usage) | 7 | Track Copilot AI credits in your BB thread. See this session's usage, today's h… | chưa kiểm tra | ứng viên |  |
| Hex Voice | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-hex) | 7 | On-device voice dictation for BB's chat composer and `bb voice transcribe`, pow… | chưa kiểm tra | ứng viên |  |
| Team | kirei4ik | [repo](https://github.com/kirei4ik/bb-plugin-team) | 7 | Agent teams with a shared Beads or built-in task tracker, reusable roles, safe … | chưa kiểm tra | ứng viên |  |
| Usage & Limits | startsevdev | [repo](https://github.com/startsevdev/bb-plugin-usage-and-limits) | 7 | See whether your quota will last and which threads or recurring jobs used the m… | chưa kiểm tra | ứng viên |  |
| Gemini Quota | docomoz | [repo](https://github.com/docomoz/bb-plugin-gemini-quota) | 5 | See Gemini’s five-hour and weekly usage in Provider Usage. Refresh on demand an… | chưa kiểm tra | ứng viên |  |
| OMP Agents | rayzalzero | [repo](https://github.com/rayzalzero/bb-plugin-omp-agent) | 5 | Name an OMP subagent in the composer instead of describing it. Type @, pick a r… | chưa kiểm tra | ứng viên |  |
| Muse AI connector | VKirill | [repo](https://github.com/VKirill/muse-ai-connector) | 4 | Runs BB chats on the Muse personal assistant (muse.ai) through your own signed-… | chưa kiểm tra | ứng viên |  |
| Polza | dddoker | [repo](https://github.com/polza-ai/bb-plugin-polza) | 4 | Run bb threads on polza.ai models and pay in rubles from one Polza balance. Sig… | chưa kiểm tra | ứng viên |  |
| Auggie | trieloff | [repo](https://github.com/ai-ecoverse/bb-auggie) | 3 | Registers Augment Code's Auggie CLI as the acp-auggie provider in bb. | chưa kiểm tra | ứng viên |  |
| Claude Profiles | YasserRabee | [repo](https://github.com/YasserRabee/bb-plugins/tree/HEAD/plugins/claude-profiles) | 3 | Runs each thread on the Claude account you choose: a work account for one proje… | chưa kiểm tra | ứng viên |  |
| Copilot session credits | lalitjeevanrao | [repo](https://github.com/lalitjeevanrao/bb-plugins/tree/HEAD/packages/bb-plugin-copilot-session-credits) | 3 | Track reported GitHub Copilot credit usage for each BB thread. Click the indica… | chưa kiểm tra | ứng viên |  |
| Cyber Office | marketing-g | [repo](https://github.com/marketing-g/bb-plugin-cyber-office) | 3 | Give one task to a coordinator and get it back checked. Stas, the coordinator, … | chưa kiểm tra | ứng viên |  |
| Decisions | robertsinke | [repo](https://github.com/robertsinke/bb-plugin-decisions) | 3 | Gets a probability for a typed question, and keeps the TypeSafe API key in one … | chưa kiểm tra | ứng viên |  |
| Fuel BB | xaibu9 | [repo](https://github.com/xaibu9/bb-plugin-fuel) | 3 | Keeps every agent's usage limit and the open thread's context in one strip at t… | chưa kiểm tra | ứng viên |  |
| Idle Compact | ysskrishna | [repo](https://github.com/ysskrishna/bb-idle-compact) | 3 | Compacts large idle Claude Code and Codex threads before their prompt cache exp… | chưa kiểm tra | ứng viên |  |
| Millivolt | hv-V6 | [repo](https://github.com/hv-V6/bb-plugin-millivolt) | 3 | See every AI request your agents make, and what it cost, without leaving bb. Th… | chưa kiểm tra | ứng viên |  |
| Pals | serjdrej | [repo](https://github.com/serjdrej/bb-pals) | 3 | Persistent named AI assistants with SOP, curated memory, SQLite routines, and L… | chưa kiểm tra | ứng viên |  |
| Profiles | ysskrishna | [repo](https://github.com/ysskrishna/bb-profiles) | 3 | Choose which providers and models appear in the model picker for each project, … | chưa kiểm tra | ứng viên |  |
| Provider retry advanced | neoromantic | [repo](https://github.com/neoromantic/bb-plugin-provider-retry-advanced) | 3 | Retries provider overloads and subscription limits like the bundled Provider re… | chưa kiểm tra | ứng viên |  |
| Antigravity Pool | dddoker | [repo](https://github.com/polza-ai/bb-plugin-antigravity) | 2 | Run BB threads on Google Antigravity models through your BB server without a lo… | chưa kiểm tra | ứng viên |  |
| Highwater [Experimental] | nickcox | [repo](https://github.com/nickcox/highwater/tree/HEAD/integrations/bb) | 2 | See how a coding-agent thread uses its context window, call by call. | chưa kiểm tra | ứng viên |  |
| Madmax | jgnagy | [repo](https://github.com/jgnagy/bb-plugin-madmax) | 2 | Run a coordinated swarm of coding agents: one Mayor thread plans work in a Bead… | chưa kiểm tra | ứng viên |  |
| Model Pilot | MahmoudElsayad | [repo](https://github.com/MahmoudElsayad/bb-model-pilot) | 2 | Match coding tasks to agent models, reasoning effort, and focused helpers. Trac… | chưa kiểm tra | ứng viên |  |
| NanoGPT | AlllxTry | [repo](https://github.com/AlllxTry/bb-plugin-nanoGPT-provider) | 2 | Run bb threads on NanoGPT's models, unlocked by your own API key. Paste the key… | chưa kiểm tra | ứng viên |  |
| Phreak | hellno | [repo](https://github.com/hellno/bb-plugin-phreak) | 2 | Talk a thread through by voice, then say "send that" to message the agent. Phre… | chưa kiểm tra | ứng viên |  |
| Subscription Pace | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-subscription-pace) | 2 | See whether every AI subscription you pay for will last until it renews. Tracks… | chưa kiểm tra | ứng viên |  |
| DeepSeek Balance | docomoz | [repo](https://github.com/docomoz/bb-plugin-deepseek-balance) | 1 | See your DeepSeek API balance beside your subscription limits in Provider Usage… | chưa kiểm tra | ứng viên |  |
| Downshift [Experimental] | beaverbeard | [repo](https://github.com/beaverbeard/bb-plugin-downshift) | 1 | Switch BB threads between your chosen model profiles with one toggle. Choose mo… | chưa kiểm tra | ứng viên |  |
| JetBrains Central | SergeyZh | [repo](https://github.com/SergeyZh/bb-plugin-jetbrains-central) | 1 | Unofficial enthusiast plugin for JetBrains Central work AI providers and shared… | chưa kiểm tra | ứng viên |  |
| OpenTelemetry | lanjak | [repo](https://github.com/lanjak/bb-plugin-otel) | 1 | Send per-turn token, cost and quota data from bb to the OpenTelemetry collector… | chưa kiểm tra | ứng viên |  |
| Realtime Gateway | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-realtime-gateway) | 1 | Runs Voice Mode's realtime sessions through a Vercel AI Gateway key, so voice b… | chưa kiểm tra | ứng viên |  |
| Antigravity Quota | Anatolt | [repo](https://github.com/Anatolt/bb-antigravity-quota) |  | Shows local Antigravity 5-hour and weekly quotas in BB. | chưa kiểm tra | ứng viên |  |
| Bifrost AI | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-bifrost-ai) |  | Points bb's thread titles and commit messages at your own Bifrost gateway, so t… | chưa kiểm tra | ứng viên |  |
| Claude Auth Mode | ysskrishna | [repo](https://github.com/ysskrishna/bb-plugin-claude-auth-mode) |  | Choose subscription or a named API key per project and per thread for Claude Co… | chưa kiểm tra | ứng viên |  |
| Claude Code Mode | jonnik-bb-plugins | [repo](https://github.com/jonnik-bb-plugins/bb-plugin-claude-code-mode) |  | Start chosen Claude Code threads in Code Mode, where Claude writes scripts that… | chưa kiểm tra | ứng viên |  |
| Code Mode | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/code-mode) |  | Run the Claude Code threads you choose in Claude Code's experimental Code Mode,… | chưa kiểm tra | ứng viên |  |
| Front Desk Agents | denya | [repo](https://github.com/denya/bb-plugin-agents) |  | A front desk for your long-running agents: one chat per topic, while background… | chưa kiểm tra | ứng viên |  |
| Letta Agents | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-letta-agents) |  | Resume your local Letta agents from the sidebar without losing their saved conv… | chưa kiểm tra | ứng viên |  |
| MiniMax Code | dionis-d | [repo](https://github.com/dionis-d/bb-plugin-minimax) |  | Start a thread with the MiniMax Code CLI on your agent host. Choose a model, re… | chưa kiểm tra | ứng viên |  |
| Ollama Usage | fgbm | [repo](https://github.com/fgbm/bb-plugin-ollama-usage) |  | Shows the Ollama Cloud credit pool, its reset date and recent spend in BB's Pro… | chưa kiểm tra | ứng viên |  |
| Provider Limits | aMoonshine | [repo](https://github.com/aMoonshine/bb-plugin-provider-limits) |  | Monitor subscription quotas across all AI providers and connected machines in o… | chưa kiểm tra | ứng viên |  |
| Quota Reset [Experimental] | architawr | [repo](https://github.com/architawr/bb-plugin-quota-reset) |  | Gets a usage-limited Codex thread running again by spending a reset credit you … | chưa kiểm tra | ứng viên |  |
| RawModels Usage | architawr | [repo](https://github.com/architawr/bb-plugin-rawmodels-usage) |  | See how much of your RawModels subscription is left, next to your Codex and Cla… | chưa kiểm tra | ứng viên |  |
| Token Limiter | yknnv | [repo](https://github.com/yknnv/BBTokenLimiter) |  | Track usage and stop agents at your context and subscription thresholds. Compar… | chưa kiểm tra | ứng viên |  |
| Token Pass Pace | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-token-pass-pace) |  | See whether your Vercel Token Pass will last the billing period, before it runs… | chưa kiểm tra | ứng viên |  |

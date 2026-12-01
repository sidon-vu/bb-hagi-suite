# hagi-code — Code và file

Diff, PR, git, review trong chat; xem và sửa file (PDF, markdown, ảnh, code).

Gộp ngày 2026-12-01 từ: `hagi-code-review`, `hagi-files`. Mỗi phần dưới giữ nguyên bảng của catalog cũ.

## Phần cũ: hagi-code-review

Diff, PR, git, annotate trình duyệt, comment và review trong chat.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (63, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| Advisor | salemsayed | [repo](https://github.com/salemsayed/bb-plugin-advisor) | 270 | Adds a persistent second-model reviewer to BB coding threads, with tracked find… | chưa kiểm tra | ứng viên |  |
| Git History | yusuf8834 | [repo](https://github.com/yusuf8834/bb-git-history) | 182 | Shows the complete Git history of a project as a compact commit graph with chan… | chưa kiểm tra | ứng viên |  |
| GitHub Stack | smsunarto | [repo](https://github.com/smsunarto/bb-plugins/tree/HEAD/plugins/gh-stack) | 104 | Visualizes and drives stacked pull requests from a bb thread panel, wrapping th… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Code Review | robennals | [repo](https://github.com/robennals/bb-plugins/tree/HEAD/plugins/code-review) | 102 | Lists the GitHub pull requests awaiting your review, runs your own review skill… | chưa kiểm tra | ứng viên |  |
| GitLab | suiramdev | [repo](https://github.com/suiramdev/bb-plugin-gitlab) | 98 | Browses GitLab issues and merge requests in a BB panel, with pipelines, approva… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Inline Comments | qwadrox | [repo](https://github.com/qwadrox/bb-plugin-inline-comments) | 96 | Comment on exact passages of an agent's reply and send every comment with your … | chưa kiểm tra | ứng viên |  |
| Branch Graph | t-i-m-b-r-i-g-g-s | [repo](https://github.com/t-i-m-b-r-i-g-g-s/bb-plugin-branch-graph) | 81 | See how your repositories, branches, worktrees, and BB threads connect on one c… | chưa kiểm tra | ứng viên |  |
| Call Stacks | ebg1223 | [repo](https://github.com/ebg1223/bb-plugin-callstack) | 80 | Agents publish call-stack flow diagrams — types moving through calls, with cond… | chưa kiểm tra | ứng viên |  |
| PR Manager | robennals | [repo](https://github.com/robennals/bb-plugins/tree/HEAD/plugins/pr-manager) | 75 | Shows your open GitHub pull requests and recent merges, one project at a time, … | chưa kiểm tra | ứng viên |  |
| GitHub Extended | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-github-extended) | 55 | Browses cached GitHub issues, pull requests, and Dependabot alerts in BB with t… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| SlopCop | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/slopcop) | 53 | Automated PR review rules that dispatch BB agents. | chưa kiểm tra | ứng viên |  |
| Repo Watch | slogsdon | [repo](https://www.npmjs.com/package/bb-plugin-repo-watch) | 46 | Adds a bb navigation screen that monitors local git repositories, worktrees, an… | chưa kiểm tra | ứng viên |  |
| Xcode | vburojevic | [repo](https://github.com/vburojevic/bb-plugin-xcode) | 45 | Tracks every Xcode build and test on the machine with no per-project configurat… | chưa kiểm tra | ứng viên |  |
| Guided Review | notpritam | [repo](https://github.com/notpritam/bb-plugin-guided-review) | 34 | Organizes GitHub pull requests into chapters, with code diffs, private notes, a… | chưa kiểm tra | ứng viên |  |
| GitHub Projects | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-github-projects) | 33 | Creates and imports GitHub repositories directly from BB's native project picke… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Rewind | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-rewind) | 32 | Undo an agent's file changes turn by turn, and let the conversation go back wit… | chưa kiểm tra | ứng viên |  |
| Browser Annotate | timurkhakhalev | [repo](https://github.com/timurkhakhalev/timurkhakhalev-bb-plugins/tree/HEAD/plugins/browser-annotate) | 28 | Give your agent page-specific feedback with a screenshot for every annotated el… | chưa kiểm tra | ứng viên |  |
| Flexible Worktrees | spachava753 | [repo](https://github.com/spachava753/bb-plugin-flexible-worktrees) | 28 | Turns a pull request, branch, or new task into a ready worktree for the thread,… | chưa kiểm tra | ứng viên |  |
| Inline Review | rdanhau | [repo](https://github.com/rdanhau/bb-plugin-inline-review) | 27 | Turn passages from an assistant response into one clear revision request. Mark … | chưa kiểm tra | ứng viên |  |
| SQL | yazydzhi | [repo](https://github.com/yazydzhi/bb-plugin-sql) | 27 | Browse every Postgres database, complete SQL with schema awareness, and run que… | chưa kiểm tra | ứng viên |  |
| VCS Widget | CostaFot | [repo](https://github.com/CostaFot/bb-plugin-vcs-widget) | 27 | Run Git from the bb thread header instead of a terminal: branches, commits and … | chưa kiểm tra | ứng viên |  |
| Link Hovercards | bborn | [repo](https://github.com/bborn/bb-plugin-link-hovercards) | 25 | See a pull request's CI, review and merge state by hovering its link, without l… | chưa kiểm tra | ứng viên |  |
| pstack for bb | erikmackinnon | [repo](https://github.com/erikmackinnon/bb-plugin-pstack-for-bb) | 25 | Use Lauren Tan's pstack skills in bb, synced daily from cursor/plugins with Cur… | chưa kiểm tra | ứng viên |  |
| Diff Viewed Enhanced | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-diff-viewed) | 24 | See how much of a long diff you've read, with a viewed count beside bb's own Vi… | chưa kiểm tra | ứng viên |  |
| Git worktree | diip3sh | [repo](https://github.com/diip3sh/bb-plugin-git-panel) | 21 | Git for the thread's workspace: stage, AI-commit, branch, and sync without leav… | chưa kiểm tra | ứng viên |  |
| Matt Pocock skills for bb | erikmackinnon | [repo](https://github.com/erikmackinnon/bb-plugin-matt-pocock-skills-for-bb) | 21 | Gives your agents Matt Pocock's engineering and productivity skills as slash co… | chưa kiểm tra | ứng viên |  |
| Dependabot | charpeni | [repo](https://github.com/charpeni/bb-plugins/tree/HEAD/plugins/dependabot) | 18 | Reviews GitHub Dependabot alerts grouped by dependency and sends grouped fixes … | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Sentry Issues | MacHatter1 | [repo](https://github.com/MacHatter1/bb-sentry-issues) | 18 | Browses bounded, read-only Sentry issue snapshots across configured projects an… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| pstack | wy3z | [repo](https://github.com/wy3z/bb-plugin-pstack) | 17 | Puts 47 pstack engineering skills in every bb thread, with one setup step to ch… | chưa kiểm tra | ứng viên |  |
| Workspaces | wishcreator | [repo](https://github.com/wishcreator/bb-plugin-workspaces) | 15 | Run one agent thread across several repositories, each in its own isolated Git … | chưa kiểm tra | ứng viên |  |
| Gitea | Nick-Motion | [repo](https://github.com/Nick-Motion/bb-plugin-gitea) | 13 | Manage Gitea issues and pull requests from BB. Review diffs, discuss changes, a… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| GitHub Actions | pers0na2dev | [repo](https://github.com/pers0na2dev/bb-github-actions) | 13 | Watch every GitHub Actions run of your BB projects, start any workflow with its… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Super Diff | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-super-diff) | 13 | Read a long diff one concern at a time, with each group explained and notes und… | chưa kiểm tra | ứng viên |  |
| Design director | j-withmission | [repo](https://github.com/j-withmission/design-director) | 12 | Catch a screen that looks generic before you call the work done, and keep every… | chưa kiểm tra | ứng viên |  |
| GitLab Interface (Notion style) | KosachMax | [repo](https://github.com/KosachMax/bb-plugin-gitlab-interface-notion-style) | 12 | Review, merge and fix GitLab merge requests without leaving BB. Each merge requ… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Diff Explorer | arashout | [repo](https://github.com/bitcomplete/bb-plugins/tree/HEAD/plugins/diff-explorer) | 11 | Review every changed file in one scroll, and ⌘-click any symbol to read its def… | chưa kiểm tra | ứng viên |  |
| Diff Plus | nfour | [repo](https://github.com/nfour/bb-plugins/tree/HEAD/bb-plugin-diff-plus) | 11 | Improves BB's Diff tab with a folder tree beside the file list: file counts and… | chưa kiểm tra | ứng viên |  |
| GitHub Board | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/github-board) | 10 | See your GitHub issues, pull requests and discussions on one board, and hand an… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Radar | steveafrost | [repo](https://github.com/steveafrost/bb-plugin-radar) | 10 | See every pull request and issue that needs you, live in the sidebar, on GitHub… | chưa kiểm tra | ứng viên |  |
| Treehouse | redhajuanda | [repo](https://github.com/redhajuanda/bb-treehouse) | 10 | Review, edit and commit every repository your agents touched, worktrees include… | chưa kiểm tra | ứng viên |  |
| Diff Tree | SergeyGavrilov | [repo](https://github.com/SergeyGavrilov/bb-diff-tree) | 9 | Review Git changes by folder and bring selected code into your BB chat. Compare… | chưa kiểm tra | ứng viên |  |
| Diff Review | gpambrozio | [repo](https://github.com/gpambrozio/bb-plugins/tree/HEAD/diff-review) | 8 | Comment on a thread's changes line by line, then send the comments to its agent… | chưa kiểm tra | ứng viên |  |
| LaunchDarkly Feature Flags | mkucharek | [repo](https://github.com/mkucharek/bb-plugin-feature-flags) | 8 | See and manage LaunchDarkly feature flags from the bb sidebar: toggle each flag… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Vantage | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/vantage) | 8 | See every worktree your parallel agents work in, and everything they changed ac… | chưa kiểm tra | ứng viên |  |
| GitHub PR Dashboard | ahsan7162 | [repo](https://github.com/ahsan7162/bb-github-pr-dashboard) | 7 | See why each pull request is stuck, and get it unstuck, without leaving bb. My … | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Lazygit | martinlevesque | [repo](https://www.npmjs.com/package/bb-plugin-lazygit) | 7 | Auto-creates a Lazygit terminal tab on every thread you open, running lazygit i… | chưa kiểm tra | ứng viên |  |
| Code Review Workspace | AndrewBird81 | [repo](https://github.com/AndrewBird81/bb-plugin-code-review-workspace) | 6 | Understand a pull request or local diff before you approve it, and post a revie… | chưa kiểm tra | ứng viên |  |
| CoW copy | SawyerHood | [repo](https://github.com/SawyerHood/sawyer-plugins/tree/HEAD/plugins/btrfs-cow) | 5 | Start a thread with your installed dependencies, build caches, and uncommitted … | chưa kiểm tra | ứng viên |  |
| Image Diff | 20koneek | [repo](https://github.com/20koneek/bb-plugin-image-diff) | 5 | See exactly which pixels changed in an image before you approve it. Before, Dif… | chưa kiểm tra | ứng viên |  |
| Shuttle | kalindudc | [repo](https://github.com/kalindudc/bb-marketplace/tree/HEAD/plugins/shuttle) | 5 | Puts every pull request that needs you, from any server, in one Inbox grouped b… | chưa kiểm tra | ứng viên |  |
| GitHub App Auth | grrowl | [repo](https://github.com/grrowl/bb-github-app-auth) | 4 | Run your bb agents as a GitHub App, so pull requests and commits open under the… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| PR X-ray | AlsoKnownAs-Ax | [repo](https://github.com/AlsoKnownAs-Ax/bb-plugin-pr-xray) | 4 | Understand a pull request before you judge it. PR X-ray groups the diff by conc… | chưa kiểm tra | ứng viên |  |
| Diff Dad | himynameisjonas | [repo](https://github.com/himynameisjonas/bb-plugin-diffdad) | 2 | See only the pull requests that ask for you by name, and read each one as a nar… | chưa kiểm tra | ứng viên |  |
| Git History Graph | GabZoFar | [repo](https://github.com/GabZoFar/bb-plugin-git-graph) | 2 | Follow branches, merges, and commit history beside your BB thread. Browse up to… | chưa kiểm tra | ứng viên |  |
| Git worktrees | fabricioereche | [repo](https://github.com/fabricioereche/bb-plugin-git-worktrees) | 2 | Pick any existing git worktree for a project and start a thread there in one cl… | chưa kiểm tra | ứng viên |  |
| Graphite Stack | prakashchokalingam | [repo](https://github.com/prakashchokalingam/bb-plugin-graphite-stack) | 2 | Review stacked changes alongside your BB threads. Inspect parent-relative diffs… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| GitLab CLI | rhnvrm | [repo](https://github.com/oddship/bb-plugins/tree/HEAD/plugins/gitlab) | 1 | Work through GitLab issues and merge requests inside BB. Read discussions, insp… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| Gitea CLI | rhnvrm | [repo](https://github.com/oddship/bb-plugins/tree/HEAD/plugins/gitea) |  | Read Gitea issues and pull requests and prepare agent work without leaving BB. … | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| GitHub Folder | kartollikaa | [repo](https://github.com/kartollikaa/bb-plugins/tree/HEAD/plugins/github-folder) |  | The open GitHub pull requests that need you, as a folder at the top of the side… | chưa kiểm tra | ứng viên | cần tài khoản/API ngoài |
| PR Notes | AdzeB | [repo](https://github.com/AdzeB/bb-plugin-pr-notes) |  | Review pull requests, keep private notes, and chat with agents in BB. Find assi… | chưa kiểm tra | ứng viên |  |
| px0 Review | rhnvrm | [repo](https://github.com/oddship/bb-plugins/tree/HEAD/plugins/px0-review) |  | Review changes in your active worktree and send selected-code feedback to its B… | chưa kiểm tra | ứng viên |  |
| Session MRs | JonniK | [repo](https://github.com/jonnik-bb-plugins/bb-plugin-session-mrs) |  | Shows the merge and pull requests a thread opened, with live state and pipeline… | chưa kiểm tra | ứng viên |  |
| Thread PR Manager | artkorotkikh-dfinity | [repo](https://github.com/artkorotkikh-dfinity/bb-plugin-thread-prs) |  | Manage pull requests across a thread and its child threads. See checks, review … | chưa kiểm tra | ứng viên |  |

## Phần cũ: hagi-files

Xem trước và sửa file: PDF, markdown, ảnh, code.

### Plugin này đang có gì (bạn cập nhật khi làm)

Mỗi tính năng là một module riêng và một công tắc (mặc định tắt).
Trạng thái: `dự kiến` · `đang làm` · `xong` · `bỏ`.

| Tính năng | Khóa công tắc | Trạng thái | Lấy ý từ plugin | Ghi chú |
|---|---|---|---|---|
|  |  |  |  |  |

### Plugin tham khảo (37, tạo ngày 2026-11-19 từ `bb plugin search`)

Trạng thái: `ứng viên` · `đã chọn` · `đã chuyển` · `bỏ`. Sửa cột **Giấy phép** và **Trạng thái** trực tiếp. Chỉ chuyển code khi giấy phép cho phép và đã ghi vào `PROVENANCE.md`.

| Plugin | Tác giả | Mã nguồn | Lượt cài | Mô tả | Giấy phép | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| File Manager | xMinor-1 | [repo](https://github.com/xMinor-1/bb-plugins/tree/HEAD/plugins/file-manager) | 662 | Manage the files on the machine bb runs on without a terminal: browse, upload, … | chưa kiểm tra | ứng viên |  |
| Files | abdoutelb | [repo](https://github.com/abdoutelb/bb-plugin-files-editor) | 512 | A VS Code-style file explorer and editor for the workspace behind a thread. Sea… | chưa kiểm tra | ứng viên |  |
| Doc Review | xMinor-1 | [repo](https://github.com/xMinor-1/bb-plugins/tree/HEAD/plugins/doc-review) | 134 | Comment on documents, spreadsheets, and web pages beside the chat, then hand ev… | chưa kiểm tra | ứng viên |  |
| Markdown PRO | VKirill | [repo](https://github.com/VKirill/bb-plugin-md-editor) | 118 | Edit agent-written Markdown as a formatted document, and send any passage to th… | chưa kiểm tra | ứng viên |  |
| File Tree | fzrx-ego | [repo](https://github.com/fzrx-ego/bb-plugin-file-tree) | 114 | Keep project files in view while you move between BB threads. Pin a project sou… | chưa kiểm tra | ứng viên |  |
| Office Viewer | VKirill | [repo](https://github.com/VKirill/bb-plugin-office-viewer) | 74 | Opens Excel, Word, PowerPoint, PDF, images and video right in BB's side panel, … | chưa kiểm tra | ứng viên |  |
| Animation | MacHatter1 | [repo](https://github.com/MacHatter1/bb-plugin-animation) | 64 | Play technical diagrams as a sequence of beats, then export a looping HTML page… | chưa kiểm tra | ứng viên |  |
| Audio Preview | braedonsaunders | [repo](https://github.com/braedonsaunders/bb-plugin-audio-preview) | 52 | Plays .m4a and other audio files in BB's file panel, including audio/mp4 that t… | chưa kiểm tra | ứng viên |  |
| Obsidian at Home | classicrob | [repo](https://github.com/classicrob/obsidian-at-home) | 49 | Edit Markdown notes in BB with wikilinks, recursive previews, contextual backli… | chưa kiểm tra | ứng viên |  |
| File Explorer | mifhud | [repo](https://github.com/mifhud/bb-plugin-file-explorer) | 47 | Keeps a file explorer pinned to any project or thread while you switch between … | chưa kiểm tra | ứng viên |  |
| Project Explorer | ninjasweb | [repo](https://github.com/ninjasweb/bb-plugin-project-explorer) | 42 | Browse and edit the files behind a thread in the side panel, with git status co… | chưa kiểm tra | ứng viên |  |
| VS Code Server | GantisStorm | [repo](https://github.com/GantisStorm/bb-plugin-vscode-server) | 39 | Embeds a self-hosted code-server or VS Code Server in a thread's right panel, o… | chưa kiểm tra | ứng viên |  |
| Files | Diffuzmetall | [repo](https://github.com/Diffuzmetall/bb-plugin-files) | 35 | Browse and safely edit files in the current BB thread environment. | chưa kiểm tra | ứng viên |  |
| Workbench Explorer | architawr | [repo](https://github.com/architawr/bb-plugin-workbench-explorer) | 27 | Keeps a file tree beside every thread that shows what the agent changed in git … | chưa kiểm tra | ứng viên |  |
| Finder | rayzalzero | [repo](https://github.com/rayzalzero/bb-plugin-finder) | 26 | Browse, edit, and review the files an agent is working on without leaving BB. E… | chưa kiểm tra | ứng viên |  |
| Media Viewer | dhiyaancnirmal | [repo](https://github.com/dhiyaancnirmal/bb-plugin-media-viewer) | 21 | Zoom into screenshots, step through recordings and play audio in bb's right pan… | chưa kiểm tra | ứng viên |  |
| Markdown Editor | danielbachhuber | [repo](https://github.com/danielbachhuber/bb-plugins/tree/HEAD/bb-plugin-markdown-editor) | 18 | Edit a markdown file in the tab you were already reading it in, and save it wit… | chưa kiểm tra | ứng viên |  |
| Live Markdown | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-live-markdown) | 17 | Edit Markdown right in the side panel, with formatting rendered as you type and… | chưa kiểm tra | ứng viên |  |
| Dynamic File Tree | D-Town | [repo](https://github.com/D-Town/bb-plugins/tree/HEAD/plugins/dynamic-file-tree) | 16 | Browse the active project beside every BB thread, with Git status, previews, di… | chưa kiểm tra | ứng viên |  |
| Noted | MPIsaac-Per | [repo](https://github.com/mpiv-ai/noted) | 14 | Point at the exact part of an agent's HTML or Markdown artifact and send that f… | chưa kiểm tra | ứng viên |  |
| Image Studio | VKirill | [repo](https://github.com/VKirill/bb-plugin-image-studio) | 10 | Keep generated project photos in a gallery and create or edit the next image fr… | chưa kiểm tra | ứng viên |  |
| Xlsx Preview | must-aero | [repo](https://github.com/must-aero/bb-plugin-xlsx-preview) | 7 | Read Excel workbooks directly in BB’s file panel. Switch between sheets and vie… | chưa kiểm tra | ứng viên |  |
| KodaForge | Kodaks94 | [repo](https://github.com/Kodaks94/bb-plugin-kodaforge) | 6 | Edit, run and debug your project inside BB, with agent chat, threads and workfl… | chưa kiểm tra | ứng viên |  |
| STL Preview | obostjancic | [repo](https://github.com/obostjancic/bb-plugin-stl-preview) | 5 | Inspect STL models beside your BB conversation. Orbit, pan and zoom, switch to … | chưa kiểm tra | ứng viên |  |
| Markdown Reader | koenvg | [repo](https://github.com/koenvg/bb-plugins/tree/HEAD/bb-plugin-markdown-reader) | 4 | Markdown source mixes document content with formatting syntax. Markdown Reader … | chưa kiểm tra | ứng viên |  |
| px0 | KaviiSuri | [repo](https://github.com/KaviiSuri/bb-plugin-px0) | 4 | Review and edit a thread's codebase without leaving its BB conversation. Browse… | chưa kiểm tra | ứng viên |  |
| SQLite Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-sqlite-viewer) | 4 | Opens .db, .sqlite and .sqlite3 files from chat links as tables, so you can che… | chưa kiểm tra | ứng viên |  |
| DBF Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-dbf-viewer) | 3 | Opens dBase and FoxPro .dbf tables and .dbc databases from chat links, with the… | chưa kiểm tra | ứng viên |  |
| JSONL Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-jsonl-viewer) | 3 | Opens .jsonl and .ndjson files from chat links as tables, so you can check what… | chưa kiểm tra | ứng viên |  |
| Pretty | zom-2018 | [repo](https://github.com/zom-2018/bb-plugin-file-pretty) | 2 | Read structured files with consistent formatting inside BB. Switch between form… | chưa kiểm tra | ứng viên |  |
| SOPS | mturilin | [repo](https://github.com/mturilin/bb-plugin-sops) | 2 | A SOPS editor for BB: see a repo's encrypted files, edit them in a table or as … | chưa kiểm tra | ứng viên |  |
| File Versions | AlexKashin29 | [repo](https://github.com/AlexKashin29/bb-plugins/tree/HEAD/bb-plugin-file-versions) | 1 | See which copy of a deck, document or spreadsheet is the latest across all your… | chưa kiểm tra | ứng viên |  |
| Parquet Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-parquet-viewer) | 1 | Opens .parquet files from chat links as tables, so you can check what an agent … | chưa kiểm tra | ứng viên |  |
| Skill Library | Ayan-M-Dev | [repo](https://github.com/Ayan-M-Dev/bb-plugin-skill-library) | 1 | Edit any skill bb discovers straight from the sidebar, so a downloaded skill be… | chưa kiểm tra | ứng viên |  |
| Excel Preview | bottlebrushes | [repo](https://github.com/bottlebrushes/bb-plugin-excel-preview) |  | Opens Excel and OpenDocument spreadsheets in BB's file panel as a read-only gri… | chưa kiểm tra | ứng viên |  |
| MDB and ACCDB Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-mdb-viewer) |  | Opens Microsoft Access .mdb and .accdb files from chat links as tables, with no… | chưa kiểm tra | ứng viên |  |
| PostgreSQL Dump Viewer — DBConvert | slotix | [repo](https://www.npmjs.com/package/@dbconvert/bb-plugin-postgres-viewer) |  | Opens a pg_dump file from a chat link as a database you can browse and query, w… | chưa kiểm tra | ứng viên |  |

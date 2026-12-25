# 发布准备：名称、GitHub 与 awesome-dsh-plugin

> 状态：GitHub 仓库与 npm 包已发布。`v0.11.8` 为凭据记录键 P0 热修复：修复 `v0.8.0`–`v0.11.7` 为新建连接生成 DSH 不接受的四段凭据键 `dsh-jenkins/connections/<connectionId>/api-token`（保存正常、重启时 DSH 拒绝凭据库导致应用无法启动）的问题。新连接改用严格两段且符合 `^[a-z][a-z0-9-]*$` 的 `dsh-jenkins/connection-<十六进制编码 connectionId>-token`，legacy 键 `dsh-jenkins/api-token` 保持兼容；新增离线修复命令 `dsh-jenkins-repair-credentials`（只迁移 Jenkins api-key、备份 0600、不输出 Token），并在 `check`/`prepack` 身份防线加入凭据键语法检查。测试 73/73 通过；发布 `dsh-jenkins-release@0.11.8`，npm 已将受影响的 `0.11.0`–`0.11.7` 全部标记 deprecated 并指向升级修复版。`v0.11.7` 改进未绑定与失效绑定状态：普通未绑定/主动解除改为中性去色 LAP，移除红色 `!` 角标与红色虚线框；仅原本已绑定的项目被删除、配置不完整或连接失效时，在顶栏显示小型琥珀色提示点、专用 tooltip、菜单提示条与右侧栏失效说明，并在绑定存储中使用 `invalidated` 失效墓碑，运行时以 `JENKINS_TARGET_INVALIDATED` 安全失败，重新选择后清除提示。测试 64/64 通过；发布 `dsh-jenkins-release@0.11.7`。`v0.11.6` 将 `chore/single-source-release-guard` 合入 `main`：单一源码迁移与设计稿 17/18/19 留档进入公开仓库，`scripts/verify-release.mjs` 身份防线已接入 `prepack` / `prepublishOnly`；npm 发布包 `files` 改为显式白名单，仅携带运行文件、README、`docs/GUIDE.md`、`assets/`、`screenshots.json` 与 README/市场实际引用的 6 张设计 PNG，完整设计源稿、生成脚本、历史提案、`docs/market/` 与 `docs/PUBLISHING.md` 继续保留在 GitHub 仓库但不进 npm 包（包内文件 68→27，打包体积约 15.29→4.88 MiB）。运行时逻辑与 `v0.11.5` 相同；`v0.11.5` 修复公开包 `cordis.patch.yml` 误用本地开发标识（`id: dsh-jenkins` / `name: '@local/dsh-jenkins'`）导致安装后组合包无法按包名加载的问题，恢复为 `id: dsh-jenkins-release` / `name: 'dsh-jenkins-release'` 并新增身份回归测试；`v0.11.4` 为文档更新版：在中英文 README 中单列「许可证与声明 / License and notices」章节（MIT、免责声明与 Jenkins 商标声明），代码与 `v0.11.3` 相同；`v0.11.3` 修复空配置占位、未配置完整项目可被选中/抢占工作区、已绑定项目失效后仍停留在已绑定态的问题，并把顶栏菜单与右侧栏空状态的操作改为句内「设置 → Jenkins」按钮，直接打开 DSH 的 Jenkins 设置分区；`v0.11.2` 修复 npm 安装后客户端模块注册 id 仍为本地开发名 `@local/dsh-jenkins` 导致插件页同步报错的问题；`v0.11.1` 未绑定顶栏只保留带 `!` 的红色虚线去色 LAP；`v0.11.0` 补全英文 README、英文工具说明、中文/English 切换与 npm 安装；`v0.10.0` 为 B+C 综合顶栏、双语界面说明、虚构示例数据与 README 配图同步；`v0.9.1` 取消单项目静默绑定；`v0.9.0` 为分体项目胶囊；`v0.8.1` 为设置项展开修复；`v0.8.0` 为初始发布。awesome-dsh-plugin PR **#25532** 已提交。仓库创建于 `2026-12-22T09:56:54Z`；年龄门槛预计在 `2026-12-23T09:56:54Z` 后自动转绿。唯一源码目录是 `dsh-jenkins-release/`；原 `dsh-jenkins/` 本地副本已于 2026-12-24 删除，不再保留第二份源码。
> 核验时间：2026-12-25（Asia/Shanghai；凭据键热修复）。

## 1. 名称决定

| 用途 | 名称 |
| --- | --- |
| GitHub 仓库 | `gjcmj/dsh-jenkins-release` |
| 市场链接文字 `name` | `gjcmj/dsh-jenkins-release` |
| 市场条目文件 | `data/plugins/gjcmj__dsh-jenkins-release.yml` |
| 可选 npm 包名 | `dsh-jenkins-release` |

**推荐主名：`dsh-jenkins-release`。**

- 它保留 Jenkins 搜索词，同时用一个具体动词说明本插件最有辨识度的能力：带成功闸门的发布流程（打包成功后部署、单 Job 与两段式）。
- 与已占用的通用名 `dsh-jenkins`、`dsh-jenkins-plugin`、`dsh-jenkins-panel` 拉开距离，不借用别人的品牌名，也不容易和纯面板/配置类插件混淆。
- 用户名、仓库名与 npm 包名可以保持同一套拼写。

### 可用性核验（2026-12-22）

已占用：

- npm `dsh-jenkins`：已发布，`latest = 0.1.55`，为 `jsoncode/dsh-jenkins`。
- `awesome-dsh-plugin` 中已有条目 `jsoncode/dsh-jenkins`（`data/plugins/jsoncode__dsh-jenkins.yml`，category `tools`）和 `Endless-zby/dsh-jenkins-plugin`（category `dev`）。
- GitHub 上还有 `developerdh/dsh-jenkins-panel`、`LMYSCX9/dsh-jenkins-panel`、`KrystalQAQ/dsh-plugin-jenkins-deploy`、`MrLukezy/dsh-server-jenkins` 等相邻命名的插件。

拟用名称：

- npm `dsh-jenkins-release`：发布前 `registry.npmjs.org` 与大陆镜像均返回 **404**（未被占用）；2026-12-23 已由 npm 账号 `kylinj` 发布 `0.11.0` 到官方 registry，DSH 默认腾讯云镜像 / npmmirror 将随后同步。
- GitHub `gjcmj/dsh-jenkins-release`：当前登录账号 `gjcmj` 下返回 **404**（未被占用）。
- GitHub 搜索 `dsh-jenkins in:name`：没有出现 `dsh-jenkins-release`。
- 备用可用名称（当时同样未占用）：`dsh-jenkins-automation`、`dsh-jenkins-pipeline`、`dsh-jenkins-flow`。推荐仍用 `dsh-jenkins-release`，语义更具体。

GitHub 账号若改用其他 owner，只需把 `gjcmj` 换成实际账号；名称 `dsh-jenkins-release` 保持不变。

## 2. 建仓库时需要的信息

- 可见性：Public（awesome-dsh-plugin 要求 CI 可读取公开仓库与 `package.json`）。
- 仓库名：`dsh-jenkins-release`。
- 默认分支：`main`。
- 初始化：空仓库即可，不要勾选 README、.gitignore 或 License（本项目已有这些文件；LICENSE 待所有者确认）。
- Topics：至少 `dsh-plugin`；可加 `dsh`、`jenkins`、`ci-cd`、`deepseek-harness`。
- 创建满 **24 小时**后才能提交市场 PR（contributing 的自动门槛）。

## 3. awesome-dsh-plugin 收录规则与对应准备

来源：<https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md>（2026-12-22 读取）。

| 规则 | 当前状态 |
| --- | --- |
| 一个插件一个 YAML，放到 `data/plugins/<owner>__<repo>.yml` | 已准备 `docs/market/gjcmj__dsh-jenkins-release.yml`，内容即该文件 |
| `url` 为 GitHub 仓库地址 | `https://github.com/gjcmj/dsh-jenkins-release` |
| `name` 为 `owner/repo` | `gjcmj/dsh-jenkins-release` |
| `category` 贴合功能 | `dev` |
| `description.en` 单行、有句号、陈述功能、无营销词 | 已准备 |
| `description.zh` 可选 | 已准备 |
| 仓库根 `package.json` 声明 `dsh.bundle.patch` | `dsh.bundle.patch = ./cordis.patch.yml`，已有真实 Host + Client 代码 |
| 仓库创建满 1 天 | 需等待；创建后第二天再提交 |
| 仓库 topic `dsh-plugin` | 建仓库后添加 |
| 非占位、真实可用代码 | 已有工具、设置 API、客户端侧栏与 64 个测试 |
| `icon` 为 GitHub 托管的方形位图 | `assets/icon-180.png`（180×180，PNG）；YAML 指向 main 分支 raw 地址 |
| 市场截图由仓库 `screenshots.json` 声明 | 已准备 6 张高保真预览，均在插件目录内，相对路径 |
| npm `repository` 回指仓库（仅 npm 发布时） | 公开副本已是 `dsh-jenkins-release`、无 `private`、含 `repository`；npm 已发布 `0.11.0` |
| 一个 PR 最多 3 条，只改自己的条目 | 本次只新增一条 |

### 待提交的条目内容

```yaml
url: https://github.com/gjcmj/dsh-jenkins-release
name: gjcmj/dsh-jenkins-release
category: dev
description:
  en: Triggers and monitors Jenkins builds from project-bound conversations, with a live build sidebar, bounded console-log reads, and gated single-job or two-stage releases.
  zh: 在按项目绑定的对话中触发并监控 Jenkins 构建，提供右侧栏实时构建面板、控制台日志尾部读取，以及带成功闸门的单 Job 或两段式发布。
icon: https://raw.githubusercontent.com/gjcmj/dsh-jenkins-release/main/assets/icon-180.png
```

镜像储存在 `docs/market/gjcmj__dsh-jenkins-release.yml`；不含注释，复制到 awesome-dsh-plugin 的 `data/plugins/` 即可。

## 4. 提交流程

1. ~~所有者创建 `gjcmj/dsh-jenkins-release`~~（已完成：2026-12-22T09:56:54Z）。
2. ~~公开元数据迁移、推送 `main`、添加 topics~~（已完成）。
3. GitHub API 已确认 main 分支上的 README、LICENSE、`screenshots.json`、市场 YAML、`assets/icon-180.png` 与设计预览图存在且可读。raw 资源地址：
   - `https://raw.githubusercontent.com/gjcmj/dsh-jenkins-release/main/assets/icon-180.png`
   - `https://raw.githubusercontent.com/gjcmj/dsh-jenkins-release/main/docs/design/01-jenkins-history.png`
4. ~~fork `awesome-dsh-plugin/awesome-dsh-plugin`，在 `data/plugins/` 新增上述 YAML；提 PR~~（已完成：`gjcmj:add-plugin-gjcmj-dsh-jenkins-release` → PR [#25532](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/25532)，提交 `18e70a5`，仅新增一个文件 8 行）。PR 的 `PR check` 在创建后处于 queued；仓库年龄门槛需等满 24 小时，指南说明该检查会自动重跑，无需空提交。
5. 后续：PR 自动检查通过并人工核对后，README/站点自动生成；无需手改生成 README，也不需要再次投稿。
6. ~~发布 npm~~（已完成：所有者登录后由账号 `kylinj` 发布 `dsh-jenkins-release@0.11.0` 到 npm 官方 registry；DSH 本机默认 registry 是腾讯云只读镜像，正在/随后同步。npm 发布不能直接发到只读镜像，必须先发官方再等镜像同步）。
7. ~~给 GitHub Release 附版本无关预构建 `.tgz`，YAML `tarball` 指向 `releases/latest/download/...tgz`~~（历史流程：Release `v0.8.0`、`v0.8.1`、`v0.9.0`、`v0.9.1`、`v0.10.0`、`v0.11.0`–`v0.11.5` 与 `v0.11.6` 均附两个 tarball 与 `SHA256SUMS.txt`；`latest` 解析到 `v0.11.6`。自 0.11.6 起 PR #25532 市场条目优先 npm 安装、不再声明 `tarball`，Release 附件继续保留供手动/离线安装）。

## 5. 发布资产清单

- `README.md` — 重新撰写的简约版中文 README，开头为珊瑚版 LAP banner，5 张功能界面图，MIT License。
- `LICENSE` — MIT，版权署名 `2026 gjcmj`。
- `assets/banner.png` — README hero，3200×1440。
- `assets/icon-180.png` — 市场卡片位图，180×180 RGBA；石墨底、珊瑚 + 钢蓝 LAP。
- `assets/mark-small.svg` — 小尺寸加宽切口品牌图形（界面与设计预览使用）。
- `icon.svg` — 插件管理器实际加载的透明图标（coral LAP）。
- `screenshots.json` — 市场截图清单（6 张，相对路径）。
- `docs/design/*.png` — 高保真界面预览，已统一珊瑚版 LAP、单 LAP 顶栏与设置导航；示例数据全部为虚构（Aurora / Nimbus，域名使用保留的 `.example`），已移除真实域名与真实项目名。完整 `docs/design/`（生成脚本、HTML/CSS、历史提案）保留在 GitHub 仓库，供追溯与重生成。
- `docs/market/gjcmj__dsh-jenkins-release.yml` — 市场条目镜像，含 `icon`，与上游 PR #25532 最新版一致：优先从已发布的 npm 包安装，不再声明 `tarball`；GitHub Release 附件仍保留供手动/离线安装。
- npm 发布包边界 — `package.json` 的 `files` 改为显式白名单：npm tarball 仅包含运行文件、README、`docs/GUIDE.md`、`screenshots.json`、`assets/` 与 README/市场实际引用的 6 张设计 PNG（`01`、`02`、`03`、`05`、`06`、`08`）；`docs/PUBLISHING.md`、`docs/market/` 及其余设计稿不进 npm 包。GitHub 源码仓库不受影响。
- `.gitignore` — 忽略 node_modules、tgz 与 .DS_Store。
- `dsh-jenkins-release/` — 唯一源码、git 仓库与 npm 发布目录（含以上全部文件与公开元数据）。
- GitHub Release `v0.8.0` — 初始发布，附 `dsh-jenkins-release-0.8.0.tgz`、版本无关 `dsh-jenkins-release.tgz` 与 `SHA256SUMS.txt`。
- GitHub Release `v0.8.1` — 修复设置中连接/项目仅因 legacy id 相同而联动展开；附 `dsh-jenkins-release-0.8.1.tgz`、版本无关 `dsh-jenkins-release.tgz` 与 `SHA256SUMS.txt`。
- GitHub Release `v0.9.0` — 顶栏入口改为分体项目胶囊：左侧选项目，右侧用脉冲图标 +「构建」打开 Jenkins 面板，活跃计数迁移到右侧，悬停/键盘聚焦显示自定义 tooltip；同步更新 README 高保真预览。附 `dsh-jenkins-release-0.9.0.tgz`、版本无关 `dsh-jenkins-release.tgz` 与 `SHA256SUMS.txt`。
- GitHub Release `v0.9.1` — **取消单项目静默兜底**：每个新对话默认未绑定，即使全局只有一个 Jenkins 项目也必须由用户显式选择后才会显示项目并调用工具；无会话 ID 的内部直接运行时调用保留单一项目兼容。同时归档更短的顶栏入口提案图（仅设计，未改顶栏代码）。附 `dsh-jenkins-release-0.9.1.tgz`、版本无关 `dsh-jenkins-release.tgz` 与 `SHA256SUMS.txt`。
- GitHub Release `v0.10.0` — 顶栏改为已确认的 **B+C 综合方案**：绑定态为 32 px 单一 LAP（角标在右上角），悬停只显示 tooltip，点击打开统一弹层（首行打开构建面板，下方切换项目/解除绑定）；未绑定为去色虚线 LAP + `!` + 临时「选择项目」CTA。同步 README 高保真图与全部虚构示例数据；补强中英文完整性与 DSH locale 跟随测试。附 `dsh-jenkins-release-0.10.0.tgz`、版本无关 `dsh-jenkins-release.tgz` 与 `SHA256SUMS.txt`。
- GitHub Release `v0.11.0` — 补全英文分发：新增完整英文 `README.en.md`，中英文 README 顶部互切，删除中文 README 末尾“开发”段；四个模型工具说明改为英文（与 DSH 原生工具一致），非中文界面不再泄漏中文原始错误明细。npm 官方 registry 首次发布 `dsh-jenkins-release@0.11.0`，DSH 默认大陆镜像随后同步。
- GitHub Release `v0.11.1` — 未绑定项目时顶栏只保留带 `!` 角标的红色虚线去色 LAP，移除旁边的「选择项目」文字 CTA；`aria-label` 与 tooltip 在未绑定时改为「选择项目 / Choose project」，点击图标仍打开统一项目选择弹层。测试 60/60 通过；npm 发布 `dsh-jenkins-release@0.11.1`。
- GitHub Release `v0.11.2` — **修复 npm/GitHub 安装后插件页客户端加载失败**：公开副本 `client.js` 的 `__ModuleLoader__.load` 注册 id 改为与 npm 包名一致的 `dsh-jenkins-release`（此前误留本地开发副本的 `@local/dsh-jenkins`），侧栏 tab id 同步改为 `dsh-jenkins-release/builds`；新增回归测试要求客户端注册 id、tab id 必须与 `package.json` 的 `name` 一致。测试 60/60 通过；发布 `dsh-jenkins-release@0.11.2`。
- GitHub Release `v0.11.3` — **修复空配置占位与绑定失效**：空连接/项目不再投影默认条目；未配置完整的项目不可绑定，也不能抢占工作区匹配；已绑定项目被删除或变为不完整时清除旧绑定并回到红色未绑定警示态；顶栏项目菜单与右侧栏空状态改为句内轻量「设置 → Jenkins」按钮，点击直接打开 DSH 的 Jenkins 配置分区。测试 63/63 通过；发布 `dsh-jenkins-release@0.11.3`。
- GitHub Release `v0.11.4` — **文档更新**：中英文 README 末尾新增独立「许可证与声明 / License and notices」章节，说明 MIT License、Copyright © 2026 gjcmj、按“原样”提供免责声明及非官方社区插件/Jenkins 商标声明；「安全与边界」继续独立保留，覆盖凭据、权限、重定向与日志等行为边界。代码与 `v0.11.3` 相同，测试 63/63 通过；发布 `dsh-jenkins-release@0.11.4`。
- GitHub Release `v0.11.5` — **修复公开包组合包标识回归**：`v0.11.3` / `v0.11.4` 的公开副本 `cordis.patch.yml` 误写为本地开发标识 `id: dsh-jenkins` / `name: '@local/dsh-jenkins'`，安装后组合包无法按包名注册与加载；现恢复为 `id: dsh-jenkins-release` / `name: 'dsh-jenkins-release'`，并新增测试要求 bundle patch 的模块名与 `package.json.name` 一致、默认 schema v2 为空。测试 64/64 通过；发布 `dsh-jenkins-release@0.11.5`。README 同时补充 pnpm `minimumReleaseAge` 观察期导致安装旧版时的精确版本安装提示。
- GitHub Release `v0.11.6` — **发布流程加固与 npm 包减重**：合并 `chore/single-source-release-guard`，把单一源码迁移、设计稿 17/18/19 留档及 `scripts/verify-release.mjs` 身份防线纳入 `main`；npm 发布包 `files` 改为显式白名单，仅包含运行文件、README、`docs/GUIDE.md`、`assets/`、`screenshots.json` 与 README/市场实际引用的 6 张设计 PNG，设计源稿、生成脚本、历史提案与 `docs/market/`、`docs/PUBLISHING.md` 保留 GitHub 仓库但不进 npm 包；包内文件 68→27，打包体积由约 15.29 MiB 降至约 4.88 MiB。运行时逻辑与 `v0.11.5` 相同，测试 64/64 通过；发布 `dsh-jenkins-release@0.11.6`。
- GitHub Release `v0.11.7` — **中性未绑定入口与失效绑定提示**：未绑定或主动解除关联时顶栏只保留中性去色 LAP，无红色叹号、红色虚线框或文字 CTA，tooltip 为「Jenkins 未关联 · 点击选择项目」；仅当原本已绑定的项目被删除、配置不完整或连接失效时，显示小型琥珀色提示点、tooltip「原绑定项目已失效 · 点击重新选择」、菜单提示条与右侧栏失效说明。绑定存储新增 `invalidated` 失效墓碑（旧绑定不再静默匹配），运行时新增 `JENKINS_TARGET_INVALIDATED` 安全失败，重新选择有效项目或明确解除后提示清除。README/GUIDE 同步；测试 64/64 通过；发布 `dsh-jenkins-release@0.11.7`。
- GitHub Release `v0.11.8` — **P0 凭据记录键修复**：`v0.8.0`–`v0.11.7` 的新建连接使用非法四段 DSH 凭据键 `dsh-jenkins/connections/<connectionId>/api-token`，写入不报错但下次启动整库解析失败；现改用严格两段的 `dsh-jenkins/connection-<connectionId 的 UTF-8 十六进制>-token`，legacy `dsh-jenkins/api-token` 保持不变。新增随包命令 `dsh-jenkins-repair-credentials`：离线修复已污染凭据文件，只迁移/清理 Jenkins 旧 `api-key` 记录，保留其他记录和 `refs`，`--from` 模式可从 DSH 自动备份只导入缺失 Token；默认 dry-run、备份 `0600`、不输出 Token。`verify-release.mjs` 增加 DSH 凭据 key 契约检查，测试 73/73 通过；发布 `dsh-jenkins-release@0.11.8`，npm 已将受影响的 `0.11.0`–`0.11.7` 全部标记 deprecated 并指向升级修复版。

## 6. 需要所有者确认

- **LICENSE**：所有者已确认采用 MIT；`LICENSE` 与 `package.json` 的 `license` 已添加，版权署名 `2026 gjcmj`。
- **npm 发布**：所有者已确认要求发布 npm；`dsh-jenkins-release@0.11.0` 已由 `kylinj` 发布到官方 registry。发布目录保留 `name`、`repository`、`license` 与预构建包；自 2026-12-24 起原 `dsh-jenkins/` 本地副本已删除，不再维护 `@local/dsh-jenkins` 本地开发标识。
- **平台合规**：本插件为非官方社区插件，不隶属 Jenkins 项目；README 已注明。正式商用/注册前仍建议做商标近似检索；本次命名可用性核查不是法律意见。

## 7. 单一源码、发布校验与历史迁移

2026-12-24 起，工作区只保留一个源码目录 `dsh-jenkins-release/`（git 仓库）；原 `dsh-jenkins/` 本地副本已删除，不再保留软链接。本地调试直接 link 该目录或安装本地 tarball，包名、bundle id、客户端模块 id 与 tab id 统一为 `dsh-jenkins-release`，不再维护第二份代码或手工替换包标识。

历史迁移记录（v0.8.0 阶段，已不再作为当前流程）：

- `package.json`：`name = dsh-jenkins-release`，移除 `private`，补 `repository`、`homepage`、`bugs`、`keywords`；`files` 包含文档与品牌资产。
- `client.js`：`__ModuleLoader__` 的模块 id 改为 `dsh-jenkins-release`；右侧栏 Jenkins tab id 改为 `dsh-jenkins-release/builds`。
- `cordis.patch.yml`：插件行 `id = dsh-jenkins-release`，`name = dsh-jenkins-release`。
- 依赖：`@deepseek-ai/schemastery` 位于 `peerDependencies`（`^3.20.1`），`zod` 仍在 `dependencies`。
- 验证：`npm test` 56/56 通过；`npm pack` 产出 `dsh-jenkins-release-0.8.0.tgz`（未纳入提交，`.gitignore` 忽略）；在干净临时工程中安装该 tgz 成功，解包后的模块 id、manifest 与 `dsh.bundle` 均正确。
- DSH 隔离冒烟：在临时 HOME 的全新 `smoke` profile 中执行 `dsh plugin --profile smoke add .../dsh-jenkins-release-0.8.0.tgz` 成功；composed config 含 `id: dsh-jenkins-release` / `name: dsh-jenkins-release`。最小 base profile 启动时仅因缺少 `webServer` 服务保持 pending（该 profile 未装 web 层），包本身已被识别与加载。真实桌面 profile 未受影响。
- 旧本地副本 `dsh-jenkins/` 已于 2026-12-24 删除；仅存在于旧副本的设计稿 17/18/19 已迁入 `docs/design/`。

### 发布前自动防线

- `scripts/verify-release.mjs` 校验：`package.json.name/version`、`package-lock.json` 根节点、`cordis.patch.yml` 的 `id`/`name` 与默认 schema v2 空配置、`client.js` 的 `__ModuleLoader__.load` id、`JENKINS_TAB_ID` 与 `JENKINS_PACKAGE_NAME` 推导，并拒绝 shipped runtime files 中出现 `@local/dsh-jenkins`。
- `npm run release:verify` 执行源码校验；`npm run check` 已包含该校验。
- `npm pack` 通过 `prepack` 自动执行校验；`npm publish` 通过 `prepublishOnly` 自动执行 `npm test && npm run check`。身份不一致会在打包/发布前失败，不会再产出错误的 npm tarball。
- 打包后还可直接校验产物：`node scripts/verify-release.mjs --tarball ./dsh-jenkins-release-<version>.tgz`。该防线已用 `0.11.4` 的坏 tarball 反向验证会失败，并对正确的 `0.11.5` tarball 通过。

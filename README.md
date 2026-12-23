# Jenkins 自动化

**DeepSeek Harness 插件** · 在对话里触发 Jenkins，在右侧看见每一次构建，直到发布完成。

![Jenkins 自动化](assets/banner.png)

## 它能做什么

- **对话即发布台**：助手可以查看项目概览、触发构建、读取失败日志，或走完整的打包 → 部署流程。
- **项目有边界**：连接、Job 和凭据按项目配置；每个对话通过顶栏显式绑定自己的项目，模型工具不能偷偷切换项目。
- **实时构建面板**：右侧栏展示当前项目的进行中与历史构建；排队、运行、成功、失败和不稳定状态一目了然，卡片可直接定位到构建。
- **单 Job 与两段式发布**：部署在流水线内部完成时只触发一次；部署是独立 Job 时，只有打包 `SUCCESS` 才继续，并把本次成功构建号传给部署。
- **可追溯的自动标记**：插件触发的构建会在 Jenkins 构建描述中写入 `[DSH 自动发布]`、`[DSH 自动打包]` 或 `[DSH 自动部署]`，历史里也能认出它。

> 真正的构建、测试和部署命令由你的 Jenkins Job 执行。本插件负责认证、触发、等待、判定和呈现。

## 界面预览

以下为使用**虚构示例数据**的高保真界面预览：项目、连接使用 Aurora / Nimbus 等虚构名称，域名使用保留的 `.example` 域名，不对应任何真实环境。

### 对话里发布，右侧看见进度

![Jenkins 构建历史](docs/design/01-jenkins-history.png)

构建结果作为实时卡片留在对话中；点击「在 Jenkins 面板查看」直接定位到右侧栏的对应构建。运行中的状态、耗时和进度在原位更新。

### 实时构建与深色主题

![Jenkins 实时构建 · 深色](docs/design/03-jenkins-running-dark.png)

排队与运行中的构建会实时刷新；顶栏 LAP 入口显示当前项目的构建数量角标，侧栏在深色主题下同样清晰。

### 每个对话，选择自己的项目

![Jenkins 项目菜单](docs/design/08-jenkins-project-picker.png)

每个新对话都从顶栏显式选择自己的项目——即使全局只配置了一个项目，也不会静默显示为已绑定。点击顶栏 LAP 打开统一快捷入口：首行直达 Jenkins 构建面板，下方可以切换当前对话的项目或只解除本对话的关联——不会删除项目配置，也不影响其他对话。

### 构建详情与追溯

![Jenkins 构建详情](docs/design/02-jenkins-detail.png)

详情包含开始时间、耗时、触发来源、自动标记状态、Jenkins 构建描述与远端链接；每个列表项也可直接在新窗口打开 Jenkins。

### 连接与项目的按项设置

![Jenkins 设置](docs/design/05-jenkins-settings-editing.png)

在 **设置 → Jenkins** 中管理连接（服务器、用户名、API Token）与项目（打包/部署 Job、工作区）。连接和项目默认折叠，修改哪一项就只保存哪一项。

## 安装

在 DeepSeek Harness 中从 GitHub 安装：

```sh
dsh plugin add github:gjcmj/dsh-jenkins-release
```

也可以在 **插件** 页面选择 **Add plugin**，填入 `github:gjcmj/dsh-jenkins-release`。当前通过 GitHub 安装；发布到 npm 后可改用包名 `dsh-jenkins-release`。

需要 DeepSeek Harness `^0.3.0-rc.4`（实测 `0.3.0-rc.4`）与 Node.js 22 或更新版本。

### 界面语言

- 插件界面完整提供 **简体中文** 与 **English** 两套文案（客户端字典逐键校验、无空值）；插件管理器的标题与说明也提供中英文。
- **跟随 DeepSeek Harness 当前语言**，插件内没有单独的 Jenkins 语言设置。DSH 的 `设置 → 通用 → 语言` 切换后即时生效。
- 未手动选择语言时，DSH 按系统 / 浏览器语言匹配；匹配不到时回退英文。插件只注册了 `zh` 与 `en`，其他 DSH 语言会按宿主的回退链显示英文。

说明：面向模型的工具说明与本文档目前以中文为主，不属于客户端界面语言切换的范围。

## 快速开始

1. 打开 **设置 → Jenkins**，点「连接」旁的 `+`，填写 Jenkins 根地址、用户名和 API Token，保存后可点「测试连接」。
2. 点「项目」旁的 `+`，选择所属连接，填写打包 Job 全名，例如 `aurora-web/main`；独立部署 Job 与构建号参数可选。
3. 回到对话，用顶栏的 Jenkins 入口选择当前项目。
4. 直接对助手说：

   - “用 Jenkins 发布当前项目，等它完成告诉我结果。”
   - “打包失败了，看看最后一次控制台日志的末尾。”
   - “列出 Jenkins 上的顶层 Job。”

API Token 只保存在 DSH 本机凭据库中，不写入插件配置、对话或工具结果。

## 工具与发布模式

| 工具 | 作用 | 会产生 Jenkins 变更 |
| --- | --- | --- |
| `jenkins_overview` | 查看当前项目、连接和 Job | 否 |
| `jenkins_build` | 触发指定 Job / 当前项目打包 Job，可等待结果 | 是 |
| `jenkins_release` | 按当前项目配置执行单 Job 或两段式发布 | 是 |
| `jenkins_logs` | 读取指定构建或最近一次构建的控制台日志尾部 | 否 |

- **单 Job 自部署流水线**：部署 Job 留空（或与打包 Job 同名）。只触发一次并等待 `SUCCESS`，部署由该流水线自身完成。
- **两段式发布**：配置独立的部署 Job。打包成功后才把本次打包构建号传给部署 Job 并触发；任一阶段失败、取消或超时都不会继续。
- 只有 `SUCCESS` 算成功；`UNSTABLE` 不会触发后续部署。等待超时只表示插件停止等待，不会取消 Jenkins 上仍在运行的构建。

## 安全与边界

- API Token 独立保存到 DSH 凭据库；设置页、工具输出和错误信息都不会返回它。
- 使用 HTTP Basic + CSRF Crumb/Cookie，不自动跟随重定向；地址、Job 和参数在触发前都会校验。
- 跨项目 Job 调用会在触发前拒绝；两段式的部署 Job 在打包前先做可构建性与参数预检。
- 只操作已有 Jenkins Job，不创建、修改、取消或删除 Job；不会替代 Jenkinsfile 里的打包与部署逻辑。
- 自动标记写入 Jenkins 构建描述字段，需要账号拥有更新描述的权限；写入失败不会重试触发，以免重复部署。
- 控制台日志可能含敏感信息，只在需要诊断时读取；超大日志受长度与扫描上限保护。

更完整的字段、超时与安全说明见 [docs/GUIDE.md](docs/GUIDE.md)；连接与部署流程问题请先检查 Jenkins 侧权限和日志。

## 开发

```sh
npm test       # 使用本机 mock Jenkins，不依赖真实 Jenkins 或网络
npm run check  # 入口与客户端语法检查
```

- `index.js` — DSH Host 入口、Config 与工具注册
- `lib/jenkins-client.js` — Jenkins REST 客户端（认证、Crumb、轮询、日志）
- `lib/runtime.js` — 配置、凭据与工具/设置页共用的业务操作
- `lib/activity-store.js` — 构建活动记录、来源分类、去重与分页
- `lib/tools.js` · `lib/http-api.js` — 工具定义与设置 API
- `client.js` — 设置页、右侧栏面板、顶栏入口与实时对话卡片
- `docs/design/` — 界面高保真预览与生成脚本
- `assets/` — 珊瑚版 LAP 品牌素材（`icon.svg` 为透明插件图标）

---

非官方社区插件，与 Jenkins 项目无隶属或背书关系；Jenkins 是其各自权利人的商标。

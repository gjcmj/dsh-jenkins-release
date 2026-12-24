/*
 * Jenkins automation settings page.
 *
 * Browser module format required by the DSH Client: register a factory with
 * the package name. React comes from the host module table; no Harness Client
 * package is imported as a runtime dependency.
 */
window.__ModuleLoader__.load({
  id: 'dsh-jenkins-release',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'dshJenkins';
    const API_BASE = '/dsh-jenkins/api';

    const zh = {
      title: 'Jenkins 自动化',
      subtitle: '连接 Jenkins，让对话直接触发打包、等待结果并部署。',
      ready: '已配置',
      needsSetup: '待配置',
      unsaved: '有未保存的修改',
      loading: '正在加载配置…',
      loadFailed: '无法读取设置：',
      retry: '重试',
      sectionConnection: '连接',
      baseUrl: '服务器地址',
      baseUrlPlaceholder: 'https://ci.example.com 或 https://ci.example.com/jenkins',
      baseUrlHint: '填写 Jenkins 的访问根地址（可带反向代理子路径）。不要包含用户名、Token 或查询参数。',
      username: '用户名',
      usernamePlaceholder: '例如 alice',
      usernameHint: '用于 HTTP Basic 认证的 Jenkins 用户 ID。',
      apiToken: 'API Token',
      apiTokenHint: '在 Jenkins 的个人设置 → API Token 中生成。Token 只保存在本机凭据库，不会写入插件配置，也不会回显或发送给模型。',
      tokenPlaceholderNew: '粘贴 Jenkins API Token',
      tokenPlaceholderSaved: '已安全保存；留空表示保持不变',
      tokenSaved: '已保存',
      tokenMissing: '未配置',
      removeToken: '移除已保存的 Token',
      removeConfirm: '移除后，连接测试和工具调用会失败，直到重新填写 Token。',
      confirmRemove: '确认移除',
      cancel: '取消',
      clearing: '正在移除…',
      sectionJobs: '默认任务',
      jobsIntro: '供 jenkins_release 与省略 job 参数的构建、日志工具使用。打包 Job 填要触发的分支 Job 全名；部署由同一个流水线完成时，部署 Job 留空。',
      buildJob: '打包 Job',
      buildJobPlaceholder: '例如 app-build 或 folder/app-build',
      buildJobHint: 'jenkins_release 首先触发它，并等待结果为 SUCCESS。若是多分支流水线，填带分支的 Job 全名，例如 app/main。',
      deployJob: '部署 Job（可选）',
      deployJobPlaceholder: '例如 app-deploy 或 folder/app-deploy',
      deployJobHint: '通常留空：若部署已包含在同一个流水线 Job 中（单 Job 发布），插件只触发该 Job 一次。只有部署是另一个独立 Job 时才填写；若与打包 Job 同名，也按单 Job 处理，不会触发两次。',
      deployBuildParam: '部署构建号参数（可选）',
      deployBuildParamPlaceholder: 'BUILD_NUMBER',
      deployBuildParamHint: '仅两段式发布使用。部署 Job 用来接收本次成功构建号的参数名；留空表示不传。单 Job 模式会忽略它。若填写，部署 Job 必须已经声明这个参数。',
      flowNote: '自动发布两种模式：部署 Job 留空（或与打包 Job 同名）时，单 Job 流水线只触发一次并等待 SUCCESS，部署由该 Job 自身完成。部署 Job 是另一个 Job 时，打包成功后才用本次构建号触发它并等待结束。失败、取消或超时不会继续触发后续 Job。插件触发的构建开始后会在 Jenkins 构建描述写入自动标签：单 Job 为 [DSH 自动发布]，两段式为 [DSH 自动打包] / [DSH 自动部署]；写入描述需要账号有相应权限，失败不会重试触发。',
      saveAndTest: '保存并测试',
      saveOnly: '仅保存',
      saving: '正在保存…',
      testing: '正在测试连接…',
      savedConfigured: '配置已保存。可以测试连接，或直接在对话中让助手调用 Jenkins 工具。',
      savedIncomplete: '已保存，但配置仍不完整：需要服务器地址、用户名和 API Token 才能连接。',
      saveTestFailed: '设置已保存，但连接测试失败：',
      testSuccess: '连接成功',
      tokenCleared: '已移除保存的 API Token；其他设置未改变。',
      errNotConfigured: 'Jenkins 尚未配置完整：需要服务器地址、用户名和 API Token。',
      errAuth: 'Jenkins 认证失败：请检查用户名和 API Token，以及 Token 是否已过期。',
      errForbidden: 'Jenkins 拒绝了请求：请检查该用户的权限和 CSRF 配置。',
      errCrumb: '无法读取 Jenkins 的 CSRF Crumb：请检查账号权限。',
      errRedirect: 'Jenkins 返回了重定向，已停止请求。请填写重定向后的最终地址。',
      errInvalidUrl: 'Jenkins 服务器地址无效。请填写根地址（可带反向代理子路径），不要粘贴 /view/… 或 /job/… 页面地址，也不要包含用户名、Token、查询参数或 #。',
      errInvalidUsername: 'Jenkins 用户名无效：不能为空（若需要）、不能超过 256 个字符，也不能包含冒号或换行。',
      errInvalidJob: 'Jenkins Job 名称无效。请填写 Job 全名（例如 folder/app 或 多分支Job/main），不要粘贴页面 URL。',
      errInvalidParameter: 'Jenkins 参数名或参数值无效。',
      errInvalidToken: 'Jenkins API Token 无效：不能包含换行或控制字符，且不能超过 4096 个字符。',
      errInvalidArgument: '设置内容无效，请检查字段后重试。',
      errConfigSave: '无法保存连接设置：请检查 DSH 的插件配置是否可写。',
      errConfigUnavailable: '当前 DSH 配置不允许写入插件设置。',
      errTokenSave: '连接设置已保存，但 API Token 未能保存到本机凭据库。',
      errTokenDelete: '无法从本机凭据库移除 API Token。',
      errBadResponse: 'Jenkins 返回了无法解析的响应。请确认服务器地址和反向代理配置。',
      errTimeout: 'Jenkins 请求超时，请稍后重试。',
      errServer: 'Jenkins 服务器内部出错，请稍后重试。',
      errHttp: 'Jenkins 返回了意外响应，请稍后重试。',
      errJenkinsNetwork: '无法连接 Jenkins。请检查服务器地址、网络，以及 HTTPS 证书是否被当前系统信任。',
      errMessageTooLarge: 'Jenkins 的响应过大，已停止读取。',
      errNetwork: '无法访问本机 DSH 服务，请确认应用仍在运行后重试。',
      errUnknown: '操作失败，请重试。',
      errJobNotFound: '找不到这个 Jenkins Job。请检查「设置 → Jenkins」中的 Job 全名。',
      errBuildNotFound: '找不到对应的 Jenkins 构建，它可能已被清理。',
      errQueueNotFound: 'Jenkins 队列项已不存在；它可能已经开始或已被取消。',
      errInvalidBuildNumber: 'Jenkins 构建号无效。',
      errActivityStore: '未能保存 Jenkins 构建活动记录，请稍后重试。',
      errTargetRequired: '当前对话还没有选择 Jenkins 项目，请先在顶栏 Jenkins 入口旁选择项目。',
      errNoTargets: '尚未配置 Jenkins 项目，请先在「设置 → Jenkins」中添加连接和项目。',
      errTargetNotConfigured: '选择的 Jenkins 项目尚未配置完整，请先在「设置 → Jenkins」中补充连接与 Job。',
      errTargetNotFound: '选择的 Jenkins 项目不存在，可能已被删除。',
      errTargetInvalidated: '原绑定的 Jenkins 项目已失效，请在顶栏 Jenkins 入口重新选择项目，或到「设置 → Jenkins」修复配置。',
      errJobTargetMismatch: '这个 Job 属于另一个 Jenkins 项目，当前对话不能直接操作它；请切换项目或新开对话。',
      errConnectionNotFound: '选择的 Jenkins 连接不存在，可能已被删除。',
      errBindingStoreFailed: '无法保存当前对话的 Jenkins 项目选择，请稍后重试。',
      uiEntryLabel: 'Jenkins 构建',
      uiTabTitle: 'Jenkins',
      uiPanelTitle: 'Jenkins 构建',
      uiRefresh: '刷新 Jenkins 构建',
      uiBack: '构建历史',
      uiLoading: '正在加载构建记录…',
      uiSetupTitle: '尚未配置 Jenkins',
      uiSetupBody: '请先在「设置 → Jenkins」中填写服务器地址、用户名和 API Token。',
      uiSetupNoJobTitle: '尚未设置默认 Job',
      uiSetupNoJobBody: '在「设置 → Jenkins」中填写打包 Job 后，这里会显示构建历史。',
      uiEmptyTitle: '暂无构建记录',
      uiEmptyBody: '在对话中让助手发布当前流水线；构建开始后会实时出现在这里。',
      uiActive: '进行中',
      uiLiveUpdating: '实时更新',
      uiHistory: '历史构建',
      uiNewestFirst: '最新在前',
      uiLiveEvery: '实时更新 · 每 {seconds} 秒',
      uiLoadMore: '加载更多',
      uiLoadingMore: '正在加载…',
      uiRecentLimit: '最近 {count} 条',
      uiMoreOnJenkins: '更早记录在 Jenkins 查看',
      uiOpenInJenkins: '在 Jenkins 打开构建',
      uiOpenQueueInJenkins: '在 Jenkins 打开队列项',
      uiOpenInJenkinsAria: '在 Jenkins 打开此构建',
      uiOpenBuild: '查看 #{number} 的构建详情',
      uiOpenQueue: '查看队列项 #{queueId} 的详情',
      uiCopyUrl: '复制远端地址',
      uiCopied: '已复制',
      uiConnected: '已连接',
      uiSelectJob: '切换 Jenkins Job',
      uiJenkinsJobPage: 'Jenkins 任务页',
      uiLastSynced: '最后同步 {time}',
      uiNotSynced: '尚未同步',
      uiSyncFailed: '同步失败',
      uiStatusSuccess: '成功',
      uiStatusFailure: '失败',
      uiStatusUnstable: '不稳定',
      uiStatusAborted: '已中止',
      uiStatusNotBuilt: '未构建',
      uiStatusCancelled: '已取消',
      uiStatusRunning: '构建中',
      uiStatusQueued: '排队中',
      uiStatusUnknown: '未知',
      uiStatusTimeout: '等待超时',
      uiSourceBuild: 'DSH 自动构建',
      uiSourceReleaseSingle: 'DSH 自动发布',
      uiSourceReleaseBuild: 'DSH 自动打包',
      uiSourceReleaseDeploy: 'DSH 自动部署',
      uiSourceManual: '人工触发',
      uiSourceOther: '其他触发',
      uiSourceUnknown: '未标注',
      uiModeSingle: '单 Job 自部署',
      uiStageBuild: '打包阶段',
      uiStageDeploy: '部署阶段',
      uiStageSingle: '单 Job 流水线',
      uiStagePreflight: '预检',
      uiDurationMinutes: '{minutes} 分 {seconds} 秒',
      uiDurationHours: '{hours} 小时 {minutes} 分 {seconds} 秒',
      uiRunningFor: '已运行 {duration}',
      uiWaitingFor: '已等待 {duration}',
      uiQueuedWaiting: '等待执行',
      uiInfoStatus: '状态',
      uiInfoStarted: '开始时间',
      uiInfoDuration: '运行耗时',
      uiInfoSource: '触发来源',
      uiInfoTag: '自动标记',
      uiInfoUrl: '远端地址',
      uiBuildInfo: '构建信息',
      uiDescriptionLabel: 'JENKINS 构建描述',
      uiTagWritten: '已写入构建描述',
      uiTagFailed: '未写入构建描述',
      uiTagNotAttempted: '尚未请求写入',
      uiTagPending: '等待写入',
      uiTimeUnavailable: '—',
      uiToolBuildSuccess: 'Jenkins 构建成功',
      uiToolBuildFailure: 'Jenkins 构建失败',
      uiToolBuildUnstable: 'Jenkins 构建不稳定',
      uiToolBuildAborted: 'Jenkins 构建已中止',
      uiToolBuildTimeout: 'Jenkins 构建等待超时',
      uiToolBuildQueued: 'Jenkins 已触发构建',
      uiToolBuildCancelled: 'Jenkins 构建已取消',
      uiToolBuildFallback: 'Jenkins 构建结果',
      uiToolBuildRunning: 'Jenkins 正在构建',
      uiToolReleaseSuccess: 'Jenkins 发布成功',
      uiToolReleaseFailed: 'Jenkins 发布未成功',
      uiToolReleaseTimeout: 'Jenkins 发布等待超时',
      uiToolReleaseRunning: 'Jenkins 正在发布',
      uiToolError: 'Jenkins 调用失败',
      uiToolRunningSubmit: '正在向 Jenkins 提交请求…',
      uiToolViewBuild: '在 Jenkins 面板查看 #{number}',
      uiToolViewQueue: '查看队列项 #{queueId}',
      uiToolViewStageBuild: '查看打包 #{number}',
      uiToolViewStageDeploy: '查看部署 #{number}',
      uiToolDetailsShow: '展开详情',
      uiToolDetailsHide: '收起详情',
      uiToolTagNotWritten: 'Jenkins 构建描述未写入；构建本身已完成。',
      uiToolDuration: '用时 {duration}',
      uiToolPreflightStage: '阶段：预检',
      uiToolStageBuild: '阶段：打包',
      uiToolStageDeploy: '阶段：部署',
      uiToolStageDone: '阶段：完成',
      uiToolNoStructuredResult: 'Jenkins 返回了无法识别的结果。展开详情可查看原始内容。',
      uiDetailMissingTitle: '找不到这个构建项',
      uiDetailMissingBody: '它可能已被清理或超出当前加载范围。请返回构建历史并刷新。',
      uiTargetLabel: 'Jenkins · {name}',
      uiTargetEntryLabel: 'Jenkins 构建',
      uiTargetSelectAria: '选择当前对话的 Jenkins 项目',
      uiTargetUnbound: '选择项目',
      uiTargetInvalidatedAria: '选择项目：原绑定项目已失效',
      uiTargetOpenAria: '打开 Jenkins 构建面板',
      uiTargetBuildActiveStatus: '{count} 个构建正在进行',
      uiTargetQuickEntryAria: '打开 Jenkins 快捷入口',
      uiTargetTooltipProject: '当前项目 · {name}',
      uiTargetTooltipUnbound: 'Jenkins 未关联 · 点击选择项目',
      uiTargetTooltipInvalidated: '原绑定项目已失效 · 点击重新选择',
      uiTargetMenuSwitchTitle: '切换项目',
      uiTargetMenuReselectTitle: '重新选择项目',
      uiTargetHeaderUnbound: 'Jenkins · 选择项目',
      uiChooseTargetTitle: '选择 Jenkins 项目',
      uiChooseTargetBody: '当前对话尚未确定使用哪个 Jenkins 项目。选择后，构建、发布、日志和右侧栏都会使用该项目；以后只能在顶栏显式切换。',
      uiSetupInlineLead: '尚未配置 Jenkins 项目。请先在',
      uiSetupInlineAction: '设置 → Jenkins',
      uiSetupInlineAfter: '中添加连接和项目。',
      uiChooseTargetIncomplete: '项目尚未配置完整',
      uiChooseTargetSwitchHint: '切换只影响当前对话后续的操作，不会改变历史记录。',
      uiTargetBindingFailed: '无法选择 Jenkins 项目：',
      uiTargetSwitching: '正在切换项目…',
      uiTargetMenuTitle: 'Jenkins 项目',
      uiTargetMenuContext: '当前对话',
      uiConfigureJenkinsAria: '打开设置中的 Jenkins 配置页',
      uiTargetMenuNoMeta: '项目尚未配置完整',
      uiTargetUnlinkTitle: '解除此对话的关联',
      uiTargetUnlinkNote: '仅影响当前对话，不会删除项目配置。',
      uiTargetUnbindTitle: '解除当前对话的关联？',
      uiTargetUnbindBody: '本对话的 Jenkins 工具将不可用。不会删除项目配置，也不会取消 Jenkins 上已开始的构建。',
      uiTargetUnbindConfirm: '解除关联',
      uiTargetUnlinking: '正在解除…',
      uiTargetDetachedViewTitle: '此对话未关联 Jenkins 项目',
      uiTargetDetachedViewBody: '需要时可在顶栏 Jenkins 入口重新选择项目。未关联期间不会调用或轮询 Jenkins；已经开始的构建仍会在 Jenkins 上继续。',
      uiTargetInvalidatedNotice: '原绑定的 Jenkins 项目已失效或配置不完整。请重新选择项目，或前往「设置 → Jenkins」修复配置。',
      uiTargetInvalidatedViewTitle: '原绑定的 Jenkins 项目已失效',
      uiTargetInvalidatedViewBody: '原绑定的项目可能已被删除、配置不完整或连接不可用。请选择一个可用项目，或先到「设置 → Jenkins」修复配置。',
      sectionConnections: '连接',
      connectionsIntro: '服务器与凭据；多个项目可以共用一条连接。',
      sectionProjects: '项目',
      projectsIntro: '绑定连接与发布流水线；每个对话使用自己的项目。',
      connectionName: '连接名称',
      connectionNamePlaceholder: '例如 Canvas 生产',
      projectName: '项目名称',
      projectNamePlaceholder: '例如 Canvas 主站',
      projectConnection: '所属 Jenkins 连接',
      projectWorkspacePaths: '关联工作区路径（可选）',
      projectWorkspacePathsPlaceholder: '/Users/you/workspace/project\n每行一个绝对路径',
      projectWorkspacePathsHint: '每行填写一个当前机器上的绝对路径。对话所在工作区只匹配到一个项目时，会自动使用该项目；路径不属于任何项目时，请在顶栏 Jenkins 入口旁选择。',
      addConnection: '添加连接',
      addProject: '添加项目',
      removeConnection: '删除连接',
      removeProject: '删除项目',
      removeConnectionBlocked: '此连接仍被项目引用，请先更改或删除这些项目。',
      connectionIncomplete: '连接尚未填写完整',
      projectIncomplete: '项目尚未配置完整',
      legacyBadge: '旧配置迁移',
      testConnection: '测试连接',
      testingConnection: '正在测试连接…',
      removeTokenPending: '保存后移除 Token',
      cancelRemoveToken: '保留 Token',
      tokenWillBeCleared: '已标记移除该连接的 API Token；点击保存图标后生效。',
      noConnectionsYet: '还没有 Jenkins 连接，点击右上角 + 开始配置。',
      noProjectsYet: '还没有发布项目；先保存一条连接，再点击 + 添加项目。',
      chooseConnectionPlaceholder: '请选择连接',
      connectionTestSuccess: '连接“{name}”测试成功。',
      connectionTestFailed: '连接“{name}”测试失败：',
      connectionOptionUnnamed: '未命名连接',
      allSaved: '全部更改已保存',
      unsavedCount: '{count} 项未保存',
      newConnectionPlaceholder: '新建连接',
      newProjectPlaceholder: '新建项目',
      saveConnectionAria: '保存连接“{name}”',
      saveProjectAria: '保存项目“{name}”',
      confirmDeleteConnection: '确认删除连接“{name}”？它的 API Token 也会一并移除。',
      confirmDeleteProject: '确认删除项目“{name}”？该项目的对话绑定也会被清理。',
      saveConnectionFirst: '请先保存连接，再添加所属项目。',
      discardDraft: '取消新草稿',
      expandEntity: '展开',
      collapseEntity: '收起',
      tokenStoredNote: 'API Token 仅保存在 DSH 凭据库，不会显示在配置中。',
      confirmDelete: '确认删除',
    };

    const en = {
      title: 'Jenkins automation',
      subtitle: 'Connect Jenkins so a conversation can trigger builds, wait for results, and deploy.',
      ready: 'Configured',
      needsSetup: 'Needs setup',
      unsaved: 'Unsaved changes',
      loading: 'Loading settings…',
      loadFailed: 'Could not load settings: ',
      retry: 'Retry',
      sectionConnection: 'Connection',
      baseUrl: 'Server URL',
      baseUrlPlaceholder: 'https://ci.example.com or https://ci.example.com/jenkins',
      baseUrlHint: 'Use the Jenkins root URL, optionally with a reverse-proxy path. Do not include a username, token, query, or fragment.',
      username: 'Username',
      usernamePlaceholder: 'For example, alice',
      usernameHint: 'The Jenkins user id used with HTTP Basic authentication.',
      apiToken: 'API Token',
      apiTokenHint: 'Create one in Jenkins under your profile → API Token. The token is kept only in the local credential store; it is never written to plugin config, shown back, or sent to the model.',
      tokenPlaceholderNew: 'Paste a Jenkins API Token',
      tokenPlaceholderSaved: 'Saved securely; leave blank to keep it',
      tokenSaved: 'Saved',
      tokenMissing: 'Not set',
      removeToken: 'Remove saved token',
      removeConfirm: 'After removal, connection tests and tool calls will fail until you enter a new token.',
      confirmRemove: 'Remove token',
      cancel: 'Cancel',
      clearing: 'Removing…',
      sectionJobs: 'Default jobs',
      jobsIntro: 'Used by jenkins_release and by build or log tools when the job argument is omitted. For a multibranch pipeline, enter the branch job full name. Leave the deploy job blank when that same pipeline performs deployment.',
      buildJob: 'Build job',
      buildJobPlaceholder: 'For example, app-build or folder/app-build',
      buildJobHint: 'jenkins_release triggers this first and waits for SUCCESS. For a multibranch pipeline, include the branch, for example app/main.',
      deployJob: 'Deploy job (optional)',
      deployJobPlaceholder: 'For example, app-deploy or folder/app-deploy',
      deployJobHint: 'Leave blank when deployment is part of the same pipeline job (single-job release); the plugin then triggers that job once. Fill it only for a separate deployment job. If it is the same as the build job, it is also treated as single-job and is never triggered twice.',
      deployBuildParam: 'Deploy build-number parameter (optional)',
      deployBuildParamPlaceholder: 'BUILD_NUMBER',
      deployBuildParamHint: 'Used only by a two-stage release: the parameter on the separate deploy job that receives the successful build number. Leave blank to pass none; single-job mode ignores it. If set, the deploy job must declare this parameter.',
      flowNote: 'Two release modes: with no separate deploy job (blank or the same name as the build job), the single-job pipeline is triggered once and awaited for SUCCESS; that job performs deployment itself. With a different deploy job, the deploy job is triggered only after build success, receives this build number, and is awaited. Failed, cancelled, or timed-out stages never trigger further jobs. Once a DSH-triggered build starts, the plugin writes an automatic tag into its Jenkins build description: [DSH 自动发布] for a single job, or [DSH 自动打包] / [DSH 自动部署] for two stages. Writing the description needs suitable account permission and a failure never retries the trigger.',
      saveAndTest: 'Save and test',
      saveOnly: 'Save only',
      saving: 'Saving…',
      testing: 'Testing connection…',
      savedConfigured: 'Settings saved. Test the connection, or ask an assistant in a conversation to use the Jenkins tools.',
      savedIncomplete: 'Saved, but setup is incomplete: a server URL, username, and API Token are required to connect.',
      saveTestFailed: 'Settings were saved, but the connection test failed: ',
      testSuccess: 'Connection successful',
      tokenCleared: 'The saved API token was removed. Other settings were unchanged.',
      errNotConfigured: 'Jenkins is not fully configured: a server URL, username, and API Token are required.',
      errAuth: 'Jenkins authentication failed. Check the username and API Token, and whether the token has expired.',
      errForbidden: 'Jenkins refused the request. Check the user’s permissions and CSRF configuration.',
      errCrumb: 'Could not read Jenkins’s CSRF crumb. Check the account’s permissions.',
      errRedirect: 'Jenkins returned a redirect, so the request was stopped. Enter the final redirected server URL.',
      errInvalidUrl: 'The Jenkins server URL is invalid. Enter the root URL (optionally with a reverse-proxy path), not a /view/… or /job/… page URL, and do not include a username, token, query, or fragment.',
      errInvalidUsername: 'The Jenkins username is invalid. It must be at most 256 characters and contain no colon or line break.',
      errInvalidJob: 'The Jenkins job name is invalid. Enter the job full name (for example folder/app or multibranch-job/main), not a page URL.',
      errInvalidParameter: 'A Jenkins parameter name or value is invalid.',
      errInvalidToken: 'The Jenkins API Token is invalid. It must not contain control characters or exceed 4096 characters.',
      errInvalidArgument: 'The submitted settings are invalid. Check the fields and try again.',
      errConfigSave: 'Could not save the connection settings. Check that the DSH plugin configuration is writable.',
      errConfigUnavailable: 'This DSH configuration does not allow writing plugin settings.',
      errTokenSave: 'Connection settings were saved, but the API Token could not be saved to the local credential store.',
      errTokenDelete: 'The API Token could not be removed from the local credential store.',
      errBadResponse: 'Jenkins returned an unreadable response. Check the server URL and reverse-proxy settings.',
      errTimeout: 'The Jenkins request timed out. Try again.',
      errServer: 'The Jenkins server had an internal error. Try again later.',
      errHttp: 'Jenkins returned an unexpected response. Try again.',
      errJenkinsNetwork: 'Could not reach Jenkins. Check the server URL, network, and whether the system trusts its HTTPS certificate.',
      errMessageTooLarge: 'Jenkins returned a response that was too large, so reading it was stopped.',
      errNetwork: 'Could not reach the local DSH service. Make sure the app is still running, then try again.',
      errUnknown: 'The operation failed. Try again.',
      errJobNotFound: 'That Jenkins job could not be found. Check the full job name in Settings → Jenkins.',
      errBuildNotFound: 'That Jenkins build could not be found; it may have been cleaned up.',
      errQueueNotFound: 'The Jenkins queue item no longer exists; it may have started or been cancelled.',
      errInvalidBuildNumber: 'The Jenkins build number is invalid.',
      errActivityStore: 'Could not save the Jenkins build activity record. Try again shortly.',
      errTargetRequired: 'This conversation has no Jenkins project selected. Choose one beside the header Jenkins entry first.',
      errNoTargets: 'No Jenkins projects are configured. Add a connection and a project in Settings → Jenkins first.',
      errTargetNotConfigured: 'The selected Jenkins project is not fully configured. Complete its connection and job in Settings → Jenkins first.',
      errTargetInvalidated: 'The Jenkins project linked to this conversation is no longer available. Choose a project from the header Jenkins entry, or repair it in Settings → Jenkins.',
      errTargetNotFound: 'The selected Jenkins project no longer exists.',
      errJobTargetMismatch: 'This job belongs to another Jenkins project. Switch projects or start a new conversation instead.',
      errConnectionNotFound: 'The selected Jenkins connection no longer exists.',
      errBindingStoreFailed: 'Could not save the Jenkins project selection for this conversation. Please try again.',
      uiEntryLabel: 'Jenkins builds',
      uiTabTitle: 'Jenkins',
      uiPanelTitle: 'Jenkins builds',
      uiRefresh: 'Refresh Jenkins builds',
      uiBack: 'Build history',
      uiLoading: 'Loading build activity…',
      uiSetupTitle: 'Jenkins is not configured',
      uiSetupBody: 'Add the server URL, username, and API Token in Settings → Jenkins first.',
      uiSetupNoJobTitle: 'No default job yet',
      uiSetupNoJobBody: 'Set a build job in Settings → Jenkins to see its build history here.',
      uiEmptyTitle: 'No builds yet',
      uiEmptyBody: 'Ask the assistant to release the current pipeline; its build will appear here as it starts.',
      uiActive: 'In progress',
      uiLiveUpdating: 'Live',
      uiHistory: 'Build history',
      uiNewestFirst: 'Newest first',
      uiLiveEvery: 'Live · every {seconds}s',
      uiLoadMore: 'Load more',
      uiLoadingMore: 'Loading…',
      uiRecentLimit: 'Latest {count}',
      uiMoreOnJenkins: 'More history on Jenkins',
      uiOpenInJenkins: 'Open build in Jenkins',
      uiOpenQueueInJenkins: 'Open queue item in Jenkins',
      uiOpenInJenkinsAria: 'Open this build in Jenkins',
      uiOpenBuild: 'View build #{number} details',
      uiOpenQueue: 'View queue item #{queueId} details',
      uiCopyUrl: 'Copy remote address',
      uiCopied: 'Copied',
      uiConnected: 'Connected',
      uiSelectJob: 'Switch Jenkins job',
      uiJenkinsJobPage: 'Jenkins job page',
      uiLastSynced: 'Last synced {time}',
      uiNotSynced: 'Not synced yet',
      uiSyncFailed: 'Sync failed',
      uiStatusSuccess: 'Success',
      uiStatusFailure: 'Failed',
      uiStatusUnstable: 'Unstable',
      uiStatusAborted: 'Aborted',
      uiStatusNotBuilt: 'Not built',
      uiStatusCancelled: 'Cancelled',
      uiStatusRunning: 'Running',
      uiStatusQueued: 'Queued',
      uiStatusUnknown: 'Unknown',
      uiStatusTimeout: 'Wait timed out',
      uiSourceBuild: 'DSH auto build',
      uiSourceReleaseSingle: 'DSH auto release',
      uiSourceReleaseBuild: 'DSH auto package',
      uiSourceReleaseDeploy: 'DSH auto deploy',
      uiSourceManual: 'Manual',
      uiSourceOther: 'Other trigger',
      uiSourceUnknown: 'Unmarked',
      uiModeSingle: 'Single-job release',
      uiStageBuild: 'Package stage',
      uiStageDeploy: 'Deploy stage',
      uiStageSingle: 'Single-job pipeline',
      uiStagePreflight: 'Preflight',
      uiDurationMinutes: '{minutes}m {seconds}s',
      uiDurationHours: '{hours}h {minutes}m {seconds}s',
      uiRunningFor: 'Running for {duration}',
      uiWaitingFor: 'Waiting for {duration}',
      uiQueuedWaiting: 'Waiting for an executor',
      uiInfoStatus: 'Status',
      uiInfoStarted: 'Started',
      uiInfoDuration: 'Duration',
      uiInfoSource: 'Triggered by',
      uiInfoTag: 'Auto tag',
      uiInfoUrl: 'Remote address',
      uiBuildInfo: 'Build information',
      uiDescriptionLabel: 'JENKINS BUILD DESCRIPTION',
      uiTagWritten: 'Written to build description',
      uiTagFailed: 'Not written to build description',
      uiTagNotAttempted: 'Write not requested yet',
      uiTagPending: 'Waiting to write',
      uiTimeUnavailable: '—',
      uiToolBuildSuccess: 'Jenkins build succeeded',
      uiToolBuildFailure: 'Jenkins build failed',
      uiToolBuildUnstable: 'Jenkins build unstable',
      uiToolBuildAborted: 'Jenkins build aborted',
      uiToolBuildTimeout: 'Jenkins build wait timed out',
      uiToolBuildQueued: 'Jenkins build triggered',
      uiToolBuildCancelled: 'Jenkins build cancelled',
      uiToolBuildFallback: 'Jenkins build result',
      uiToolBuildRunning: 'Jenkins is building',
      uiToolReleaseSuccess: 'Jenkins release succeeded',
      uiToolReleaseFailed: 'Jenkins release did not succeed',
      uiToolReleaseTimeout: 'Jenkins release wait timed out',
      uiToolReleaseRunning: 'Jenkins is releasing',
      uiToolError: 'Jenkins call failed',
      uiToolRunningSubmit: 'Submitting the request to Jenkins…',
      uiToolViewBuild: 'View build #{number} in Jenkins',
      uiToolViewQueue: 'View queue item #{queueId}',
      uiToolViewStageBuild: 'View package #{number}',
      uiToolViewStageDeploy: 'View deploy #{number}',
      uiToolDetailsShow: 'Show details',
      uiToolDetailsHide: 'Hide details',
      uiToolTagNotWritten: 'The Jenkins build description was not written; the build itself completed.',
      uiToolDuration: 'Took {duration}',
      uiToolPreflightStage: 'Stage: preflight',
      uiToolStageBuild: 'Stage: package',
      uiToolStageDeploy: 'Stage: deploy',
      uiToolStageDone: 'Stage: done',
      uiToolNoStructuredResult: 'Jenkins returned an unrecognized result. Expand details to see the raw content.',
      uiDetailMissingTitle: 'This build item could not be found',
      uiDetailMissingBody: 'It may have been cleaned up or fall outside the loaded range. Go back to build history and refresh.',
      uiTargetLabel: 'Jenkins · {name}',
      uiTargetEntryLabel: 'Jenkins builds',
      uiTargetSelectAria: 'Choose the Jenkins project for this conversation',
      uiTargetUnbound: 'Choose project',
      uiTargetInvalidatedAria: 'Choose project: the linked Jenkins project is unavailable',
      uiTargetOpenAria: 'Open the Jenkins builds panel',
      uiTargetBuildActiveStatus: 'Active builds: {count}',
      uiTargetQuickEntryAria: 'Open Jenkins quick menu',
      uiTargetTooltipProject: 'Current project · {name}',
      uiTargetTooltipUnbound: 'Not linked to Jenkins · Choose a project',
      uiTargetTooltipInvalidated: 'Linked project unavailable · Choose again',
      uiTargetMenuSwitchTitle: 'Switch project',
      uiTargetMenuReselectTitle: 'Choose again',
      uiTargetHeaderUnbound: 'Jenkins · Choose project',
      uiChooseTargetTitle: 'Choose a Jenkins project',
      uiChooseTargetBody: 'This conversation has no Jenkins project selected. Builds, releases, logs and the sidebar will use the selected project. You can later change it only explicitly from the header.',
      uiSetupInlineLead: 'No Jenkins project yet. Add a connection and project in',
      uiSetupInlineAction: 'Settings → Jenkins',
      uiSetupInlineAfter: '.',
      uiChooseTargetIncomplete: 'Project is not fully configured',
      uiChooseTargetSwitchHint: 'Switching only affects later actions in this conversation; history is unchanged.',
      uiTargetBindingFailed: 'Could not select the Jenkins project: ',
      uiTargetSwitching: 'Switching project…',
      uiTargetMenuTitle: 'Jenkins projects',
      uiTargetMenuContext: 'This conversation',
      uiConfigureJenkinsAria: 'Open Jenkins settings',
      uiTargetMenuNoMeta: 'Project is incomplete',
      uiTargetUnlinkTitle: 'Unlink this conversation',
      uiTargetUnlinkNote: 'Only this conversation changes; project settings stay intact.',
      uiTargetUnbindTitle: 'Unlink this conversation?',
      uiTargetUnbindBody: 'Jenkins tools will be unavailable here. Project settings are not deleted, and builds already started in Jenkins keep running.',
      uiTargetUnbindConfirm: 'Unlink',
      uiTargetUnlinking: 'Unlinking…',
      uiTargetDetachedViewTitle: 'This conversation is not linked to Jenkins',
      uiTargetDetachedViewBody: 'Choose a project from the Jenkins entry in the header when needed. While unlinked, no Jenkins calls or polling happen here; builds already running in Jenkins continue.',
      uiTargetInvalidatedNotice: 'The Jenkins project linked to this conversation is unavailable or incomplete. Choose another project, or repair it in Settings → Jenkins.',
      uiTargetInvalidatedViewTitle: 'The linked Jenkins project is unavailable',
      uiTargetInvalidatedViewBody: 'The previously linked project may have been removed, become incomplete, or lost its connection. Choose an available project, or fix the connection in Settings → Jenkins first.',
      sectionConnections: 'Connections',
      connectionsIntro: 'Servers and credentials; projects can share one connection.',
      sectionProjects: 'Projects',
      projectsIntro: 'Connection and release pipeline; each conversation uses its own project.',
      connectionName: 'Connection name',
      connectionNamePlaceholder: 'For example Canvas production',
      projectName: 'Project name',
      projectNamePlaceholder: 'For example Canvas web',
      projectConnection: 'Jenkins connection',
      projectWorkspacePaths: 'Associated workspace paths (optional)',
      projectWorkspacePathsPlaceholder: '/Users/you/workspace/project\nOne absolute path per line',
      projectWorkspacePathsHint: 'Enter one absolute path per line. A conversation whose workspace matches exactly one project uses it automatically; otherwise select the project beside the header Jenkins entry.',
      addConnection: 'Add connection',
      addProject: 'Add project',
      removeConnection: 'Remove connection',
      removeProject: 'Remove project',
      removeConnectionBlocked: 'This connection is still used by projects. Reassign or remove them first.',
      connectionIncomplete: 'Connection is incomplete',
      projectIncomplete: 'Project is incomplete',
      legacyBadge: 'Migrated from old settings',
      testConnection: 'Test connection',
      testingConnection: 'Testing connection…',
      removeTokenPending: 'Remove token on save',
      cancelRemoveToken: 'Keep token',
      tokenWillBeCleared: 'The connection API Token is marked for removal; click its save icon to apply.',
      noConnectionsYet: 'No Jenkins connections yet. Click + at the top right to start.',
      noProjectsYet: 'No release projects yet. Save a connection first, then click + to add a project.',
      chooseConnectionPlaceholder: 'Choose a connection',
      connectionTestSuccess: 'Connection “{name}” tested successfully.',
      connectionTestFailed: 'Connection “{name}” test failed: ',
      connectionOptionUnnamed: 'Untitled connection',
      allSaved: 'All changes saved',
      unsavedCount: '{count} unsaved',
      newConnectionPlaceholder: 'New connection',
      newProjectPlaceholder: 'New project',
      saveConnectionAria: 'Save connection “{name}”',
      saveProjectAria: 'Save project “{name}”',
      confirmDeleteConnection: 'Delete connection “{name}”? Its API Token will be removed too.',
      confirmDeleteProject: 'Delete project “{name}”? Its conversation bindings will be cleared.',
      saveConnectionFirst: 'Save the connection before adding its project.',
      discardDraft: 'Discard new draft',
      expandEntity: 'Expand',
      collapseEntity: 'Collapse',
      tokenStoredNote: 'The API Token is stored only in the DSH credential store and is never shown in configuration.',
      confirmDelete: 'Delete',
    };

    const EMPTY_FORM = {
      baseUrl: '', username: '', buildJob: '', deployJob: '', deployBuildParam: 'BUILD_NUMBER', apiToken: '',
    };

    const STYLE = `
.dsh-jenkins-settings { box-sizing: border-box; width: 100%; max-width: 680px; padding: 6px 0 36px; color: var(--dsw-alias-label-primary); font-size: 14px; line-height: 1.5; }
.dsh-jenkins-settings *, .dsh-jenkins-settings *::before, .dsh-jenkins-settings *::after { box-sizing: border-box; }
.dsh-jenkins-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; padding-bottom: 18px; border-bottom: 1px solid var(--dsw-alias-border-l2); }
.dsh-jenkins-heading { min-width: 0; display: flex; align-items: center; gap: 12px; }
.dsh-jenkins-heading-copy { min-width: 0; }
.dsh-jenkins-heading-mark { width: 42px; height: 42px; flex: none; }
.dsh-jenkins-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 28px; letter-spacing: -0.01em; }
.dsh-jenkins-subtitle { margin: 5px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.55; }
.dsh-jenkins-save-state { display: inline-flex; align-items: center; gap: 6px; flex: none; height: 24px; margin-top: 2px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; font-size: 11.5px; font-weight: 500; line-height: 1; white-space: nowrap; }
.dsh-jenkins-save-state i { width: 6px; height: 6px; flex: none; border-radius: 50%; background: currentColor; }
.dsh-jenkins-save-state.is-clean { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 75%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 7%, var(--dsw-alias-bg-layer-2)); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, var(--dsw-alias-border-l2)); }
.dsh-jenkins-save-state.is-dirty { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-layer-2)); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 28%, var(--dsw-alias-border-l2)); }
.dsh-jenkins-form { display: flex; flex-direction: column; }
.dsh-jenkins-section { padding-top: 21px; }
.dsh-jenkins-section + .dsh-jenkins-section { margin-top: 20px; padding-top: 20px; border-top: 1px solid var(--dsw-alias-border-l2); }
.dsh-jenkins-section-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 4px; }
.dsh-jenkins-section-title { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 600; line-height: 22px; }
.dsh-jenkins-count { display: inline-flex; align-items: center; justify-content: center; min-width: 21px; height: 20px; padding: 0 6px; border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 550; line-height: 1; }
.dsh-jenkins-section-intro { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; }
.dsh-jenkins-items { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.dsh-jenkins-item-wrap { min-width: 0; }
.dsh-jenkins-item-empty { margin: 12px 0 0; padding: 12px 14px; border: 1px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; }
.dsh-jenkins-icon-button { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; flex: none; padding: 0; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-tertiary); font: inherit; cursor: pointer; }
.dsh-jenkins-icon-button .icon { display: block; }
.dsh-jenkins-icon-button:disabled { cursor: not-allowed; opacity: 0.4; }
.dsh-jenkins-icon-button.is-add { width: 31px; height: 31px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-2)); color: var(--dsw-alias-state-business-primary); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.dsh-jenkins-icon-button.is-save { margin-right: 2px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); box-shadow: 0 2px 4px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent); }
.dsh-jenkins-icon-button.is-trash { margin-right: 4px; }
.dsh-jenkins-item { position: relative; display: flex; align-items: center; min-width: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.dsh-jenkins-item.is-collapsed { min-height: 60px; }
.dsh-jenkins-item.is-collapsed:hover { border-color: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-label-primary) 2.2%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-item.is-dirty { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 26%, var(--dsw-alias-border-l2)); }
.dsh-jenkins-item-toggle { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 32px; flex: none; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.dsh-jenkins-item.is-collapsed .dsh-jenkins-item-toggle { flex: 1; width: auto; min-width: 0; height: 60px; justify-content: flex-start; gap: 9px; padding: 8px 6px 8px 10px; border-radius: 14px; text-align: left; }
.dsh-jenkins-item-toggle:disabled { cursor: default; }
.dsh-jenkins-chevron { display: inline-flex; flex: none; color: var(--dsw-alias-label-tertiary); }
.dsh-jenkins-item-toggle.is-open { color: var(--dsw-alias-state-business-primary); }
.dsh-jenkins-type-icon { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); }
.dsh-jenkins-item-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dsh-jenkins-item-title { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-primary); font-size: 13.5px; font-weight: 600; line-height: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jenkins-item-sub { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jenkins-dirty-dot { display: inline-block; width: 6px; height: 6px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-warn-primary); }
.dsh-jenkins-item-status { display: inline-flex; align-items: center; gap: 5px; margin-left: 8px; flex: none; color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 500; white-space: nowrap; }
.dsh-jenkins-item-status i { width: 6px; height: 6px; flex: none; border-radius: 50%; background: currentColor; }
.dsh-jenkins-item-status.is-good { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jenkins-item-status.is-warn { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jenkins-item.is-expanded { display: block; overflow: hidden; border-radius: 16px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, var(--dsw-alias-border-l2)); background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 4%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 100%); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent), 0 5px 16px color-mix(in srgb, var(--dsw-alias-state-business-primary) 6%, transparent); }
.dsh-jenkins-editor-head { display: flex; align-items: center; gap: 3px; height: 52px; padding: 8px 8px 8px 10px; border-bottom: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-name-input { flex: 1; min-width: 0; height: 34px; padding: 0 8px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; line-height: 32px; font-weight: 600; outline: none; }
.dsh-jenkins-name-input::placeholder { color: var(--dsw-alias-label-tertiary); font-weight: 500; opacity: 1; }
.dsh-jenkins-name-input:hover:not(:disabled) { border-color: var(--dsw-alias-border-l3); }
.dsh-jenkins-name-input:focus-visible { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, transparent); background: var(--dsw-alias-bg-layer-1); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.dsh-jenkins-name-input:disabled { opacity: 0.55; cursor: not-allowed; }
.dsh-jenkins-editor-body { display: flex; flex-direction: column; gap: 10px; padding: 10px 14px 12px 38px; }
.dsh-jenkins-field { display: flex; flex-direction: column; gap: 5px; min-width: 0; padding-top: 0; }
.dsh-jenkins-field-grid { display: grid; grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.36fr); gap: 12px; }
.dsh-jenkins-label-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dsh-jenkins-label { color: var(--dsw-alias-label-secondary); font-size: 11.5px; font-weight: 500; line-height: 16px; }
.dsh-jenkins-field-status { display: inline-flex; align-items: center; gap: 5px; flex: none; color: var(--dsw-alias-label-secondary); font-size: 10.5px; font-weight: 500; }
.dsh-jenkins-field-status::before { content: ''; width: 5px; height: 5px; flex: none; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.dsh-jenkins-field-status.is-saved { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 74%, var(--dsw-alias-label-primary)); }
.dsh-jenkins-field-status.is-saved::before { background: currentColor; }
.dsh-jenkins-field-status.is-missing { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jenkins-field-status.is-missing::before { background: currentColor; }
.dsh-jenkins-input { width: 100%; height: 35px; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l3); border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; line-height: 1.4; outline: none; }
.dsh-jenkins-input.is-token { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; letter-spacing: 0.01em; }
.dsh-jenkins-input::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.dsh-jenkins-input:hover:not(:disabled) { border-color: var(--dsw-alias-border-l4); }
.dsh-jenkins-input:focus-visible { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 1px var(--dsw-alias-state-business-primary); }
.dsh-jenkins-input:disabled { opacity: 0.55; cursor: not-allowed; }
.dsh-jenkins-select { appearance: auto; }
.dsh-jenkins-textarea { height: auto; min-height: 60px; padding: 8px 10px; resize: vertical; white-space: pre-wrap; }
.dsh-jenkins-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 1.55; }
.dsh-jenkins-editor-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 1px; }
.dsh-jenkins-microcopy { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; }
.dsh-jenkins-inline-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-left: auto; }
.dsh-jenkins-text-action { display: inline-flex; align-items: center; height: 26px; padding: 0 4px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; font-weight: 500; white-space: nowrap; cursor: pointer; }
.dsh-jenkins-text-action.is-danger { color: var(--dsw-alias-state-error-primary); }
.dsh-jenkins-text-action:disabled { cursor: not-allowed; opacity: 0.45; }
.dsh-jenkins-test-button { display: inline-flex; align-items: center; gap: 6px; height: 29px; padding: 0 10px; flex: none; border: 1px solid var(--dsw-alias-border-l3); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 11.5px; font-weight: 500; line-height: 1; white-space: nowrap; box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); cursor: pointer; }
.dsh-jenkins-test-button .icon { color: var(--dsw-alias-label-secondary); }
.dsh-jenkins-test-button .dsh-jk-spin { color: var(--dsw-alias-label-secondary); }
.dsh-jenkins-test-button:disabled { cursor: not-allowed; opacity: 0.45; }
.dsh-jenkins-btn { display: inline-flex; align-items: center; justify-content: center; height: 36px; padding: 0 16px; border: 1px solid transparent; border-radius: var(--dsw-radius-md); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 14px; font-weight: 500; line-height: 22px; white-space: nowrap; cursor: pointer; }
.dsh-jenkins-btn:disabled { cursor: not-allowed; opacity: 0.45; }
.dsh-jenkins-btn.is-compact { height: 30px; padding: 0 10px; font-size: 12px; line-height: 20px; }
.dsh-jenkins-btn.is-outline { border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); }
.dsh-jenkins-btn.is-danger { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
.dsh-jenkins-settings-notice { margin: 0; padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); font-size: 12px; line-height: 1.6; }
.dsh-jenkins-form > .dsh-jenkins-settings-notice { margin-top: 14px; }
.dsh-jenkins-settings-notice.is-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 40%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-settings-notice.is-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-settings-notice.is-info { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 35%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-notice { margin-top: 18px; padding: 11px 13px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); font-size: 13px; line-height: 1.65; }
.dsh-jenkins-notice.is-error { border-color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-confirm { margin-top: 10px; padding: 11px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l2)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1)); }
.dsh-jenkins-delete-confirm { margin: 8px 0 0; }
.dsh-jenkins-confirm-text { margin: 0; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 1.6; }
.dsh-jenkins-confirm-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.dsh-jenkins-item-toggle:focus-visible, .dsh-jenkins-icon-button:focus-visible, .dsh-jenkins-btn:focus-visible, .dsh-jenkins-text-action:focus-visible, .dsh-jenkins-test-button:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
@media (hover: hover) {
  .dsh-jenkins-icon-button.is-add:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, var(--dsw-alias-bg-layer-2)); }
  .dsh-jenkins-icon-button.is-trash:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); color: var(--dsw-alias-state-error-primary); }
  .dsh-jenkins-icon-button.is-save:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 86%, var(--dsw-alias-label-primary)); }
  .dsh-jenkins-test-button:hover:not(:disabled), .dsh-jenkins-btn.is-outline:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
  .dsh-jenkins-text-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
  .dsh-jenkins-text-action.is-danger:hover:not(:disabled), .dsh-jenkins-btn.is-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
}
.dsh-jenkins-load-state { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding-top: 24px; }
.dsh-jenkins-load-state p { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; }
@media (max-width: 520px) {
  .dsh-jenkins-header { flex-direction: column; gap: 10px; }
  .dsh-jenkins-field-grid { grid-template-columns: minmax(0, 1fr); }
  .dsh-jenkins-editor-body { padding-left: 14px; }
  .dsh-jenkins-editor-foot { align-items: flex-start; }
}

/* Jenkins build entry, right-sidebar activity, and tool-result card. */
.dsh-jk-header-entry { position: relative; display: inline-flex; align-items: center; flex: none; box-sizing: border-box; }
.dsh-jk-header-entry * { box-sizing: border-box; }
.dsh-jk-brand-button { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; flex: none; padding: 0; border: 1px solid color-mix(in srgb, var(--dsw-alias-label-primary) 12%, var(--dsw-alias-border-l2)); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); cursor: pointer; transition: background-color 120ms ease, border-color 120ms ease, box-shadow 120ms ease; }
.dsh-jk-brand-button .dsh-jk-mark { width: 20px; height: 20px; display: block; flex: none; }
.dsh-jk-brand-button:hover:not(:disabled), .dsh-jk-brand-button:focus-visible, .dsh-jk-brand-button.is-open { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 32%, var(--dsw-alias-border-l2)); }
.dsh-jk-brand-button.is-open { box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, transparent); }
.dsh-jk-brand-button.is-unbound .dsh-jk-mark { filter: grayscale(1); opacity: 0.58; }
.dsh-jk-brand-button:disabled { cursor: default; opacity: 0.65; }
.dsh-jk-brand-button > .dsh-jk-count { position: absolute; top: -6px; right: -6px; border: 2px solid var(--dsw-alias-bg-layer-1); }
.dsh-jk-notice-dot { position: absolute; top: -1px; right: -1px; width: 7px; height: 7px; flex: none; border: 1.5px solid var(--dsw-alias-bg-layer-1); border-radius: 999px; background: var(--dsw-alias-state-warn-primary); pointer-events: none; }
.dsh-jk-binding-notice { display: flex; align-items: flex-start; gap: 7px; margin: 0 4px 6px; padding: 8px 9px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 10%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 42%, var(--dsw-alias-label-primary)); font-size: 11.5px; line-height: 1.45; }
.dsh-jk-binding-notice::before { content: ''; flex: none; width: 6px; height: 6px; margin-top: 4px; border-radius: 50%; background: var(--dsw-alias-state-warn-primary); }
.dsh-jk-brand-button:focus-visible, .dsh-jk-quick-action:focus-visible, .dsh-jk-menu-item:focus-visible, .dsh-jk-inline-settings:focus-visible, .dsh-jk-unlink-button:focus-visible, .dsh-jk-unbind-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.dsh-jk-tab-mark { width: 16px; height: 16px; }
.dsh-jk-brand-tooltip { position: absolute; top: calc(100% + 11px); left: 50%; z-index: 1100; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; width: max-content; max-width: min(320px, calc(100vw - 24px)); padding: 9px 11px 10px; border-radius: 10px; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-1); box-shadow: 0 12px 26px color-mix(in srgb, var(--dsw-alias-label-primary) 24%, transparent), 0 0 0 1px color-mix(in srgb, var(--dsw-alias-bg-layer-1) 8%, transparent); text-align: left; overflow-wrap: anywhere; pointer-events: none; opacity: 0; visibility: hidden; transform: translateX(-50%) translateY(-2px); transition: opacity 140ms ease, transform 140ms ease, visibility 140ms ease; }
.dsh-jk-brand-tooltip::before { content: ''; position: absolute; top: -4px; left: 50%; width: 8px; height: 8px; border-radius: 2px; background: var(--dsw-alias-label-primary); transform: translateX(-50%) rotate(45deg); }
.dsh-jk-header-entry:not(.is-menu-open) .dsh-jk-brand-button:hover:not(:disabled) > .dsh-jk-brand-tooltip, .dsh-jk-header-entry:not(.is-menu-open) .dsh-jk-brand-button:focus-visible > .dsh-jk-brand-tooltip { opacity: 1; visibility: visible; transform: translateX(-50%) translateY(0); }
.dsh-jk-brand-tooltip-title { max-width: 100%; font-size: 11.5px; line-height: 1.25; font-weight: 600; letter-spacing: 0.005em; white-space: nowrap; }
.dsh-jk-brand-tooltip-meta { max-width: 100%; font-size: 10px; line-height: 1.35; font-weight: 450; opacity: 0.76; }
.dsh-jk-brand-tooltip-status { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; color: inherit; font-size: 10px; line-height: 1.25; font-weight: 500; opacity: 0.76; }
.dsh-jk-brand-tooltip-status > i { width: 5px; height: 5px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-error-primary) 18%, transparent); opacity: 1; }
.dsh-jk-project-menu { position: absolute; top: calc(100% + 8px); right: 0; z-index: 1000; width: 372px; max-width: calc(100vw - 24px); padding: 6px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 16px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); box-shadow: 0 18px 48px color-mix(in srgb, var(--dsw-alias-label-primary) 18%, transparent), 0 4px 12px color-mix(in srgb, var(--dsw-alias-label-primary) 9%, transparent), 0 0 0 1px color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent); font: inherit; font-size: 13px; line-height: 1.45; text-align: left; cursor: default; }
.dsh-jk-menu-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 8px; }
.dsh-jk-menu-title { color: var(--dsw-alias-label-secondary); font-size: 12.5px; font-weight: 600; line-height: 18px; letter-spacing: 0.005em; }
.dsh-jk-menu-context { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-tertiary); font-size: 10.5px; font-weight: 500; line-height: 1; }
.dsh-jk-quick-action { display: flex; align-items: center; gap: 9px; width: 100%; margin: 2px 0; padding: 8px 9px 8px 7px; border: 0; border-radius: 11px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font: inherit; text-align: left; cursor: pointer; transition: background-color 120ms ease; }
.dsh-jk-quick-action:hover:not(:disabled), .dsh-jk-quick-action:focus-visible { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-quick-action:disabled { cursor: default; opacity: 0.55; }
.dsh-jk-quick-action-icon { display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; flex: none; border-radius: 9px; background: var(--dsw-alias-bg-layer-1); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); }
.dsh-jk-quick-action-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.dsh-jk-quick-action-title { color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-size: 12.5px; line-height: 1.25; font-weight: 600; }
.dsh-jk-quick-action-meta { color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jk-quick-action-key { display: inline-flex; align-items: center; justify-content: center; min-width: 22px; height: 22px; padding: 0 4px; flex: none; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, var(--dsw-alias-border-l2)); border-radius: 6px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 1; }
.dsh-jk-menu-list { display: flex; flex-direction: column; gap: 2px; max-height: min(320px, calc(100vh - 160px)); overflow-y: auto; }
.dsh-jk-menu-item { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 54px; padding: 8px 10px; border: 0; border-radius: 11px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.dsh-jk-menu-item:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-menu-item.is-selected { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-menu-item.is-selected:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-menu-item:disabled, .dsh-jk-unlink-button:disabled, .dsh-jk-unbind-btn:disabled { cursor: default; opacity: 0.55; }
.dsh-jk-menu-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.dsh-jk-menu-name { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jk-menu-meta { color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jk-menu-check { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-primary-foreground); }
.dsh-jk-menu-empty-inline { display: flex; flex-wrap: wrap; align-items: center; column-gap: 4px; row-gap: 4px; padding: 7px 10px 12px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.75; }
.dsh-jk-inline-settings { display: inline-flex; align-items: center; gap: 4px; height: 25px; flex: none; padding: 0 7px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 24%, var(--dsw-alias-border-l2)); border-radius: 7px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 82%, var(--dsw-alias-label-primary)); font: inherit; font-size: 12px; font-weight: 600; line-height: 1; white-space: nowrap; cursor: pointer; }
.dsh-jk-inline-settings:hover { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 13%, var(--dsw-alias-bg-layer-1)); border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 34%, var(--dsw-alias-border-l2)); }
.dsh-jk-inline-settings .icon { width: 13px; height: 13px; flex: none; }
.dsh-jk-inline-arrow { opacity: 0.72; }
.dsh-jk-menu-error { margin: 4px 8px 6px; padding: 7px 8px; border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.55; }
.dsh-jk-menu-foot { margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--dsw-alias-border-l2); }
.dsh-jk-unlink-button { display: flex; align-items: flex-start; gap: 9px; width: 100%; padding: 9px 10px 8px; border: 0; border-radius: 10px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; text-align: left; cursor: pointer; }
.dsh-jk-unlink-button:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 6%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-unlink-icon { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; flex: none; color: var(--dsw-alias-label-tertiary); }
.dsh-jk-unlink-button:hover:not(:disabled) .dsh-jk-unlink-icon { color: var(--dsw-alias-state-error-primary); }
.dsh-jk-unlink-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-jk-unlink-title { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 550; line-height: 19px; }
.dsh-jk-unlink-note { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 17px; }
.dsh-jk-unbind-confirm { margin-top: 6px; padding: 11px 10px 9px; border-top: 1px solid var(--dsw-alias-border-l2); }
.dsh-jk-unbind-title { color: var(--dsw-alias-label-primary); font-size: 12.5px; font-weight: 600; line-height: 19px; }
.dsh-jk-unbind-copy { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.65; }
.dsh-jk-unbind-actions { display: flex; justify-content: flex-end; align-items: center; gap: 7px; margin-top: 10px; }
.dsh-jk-unbind-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 30px; padding: 0 11px; border: 1px solid transparent; border-radius: 9px; background: transparent; color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; font-weight: 550; line-height: 1; white-space: nowrap; cursor: pointer; }
.dsh-jk-unbind-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-jk-unbind-btn.is-danger { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); }
.dsh-jk-unbind-btn.is-danger:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-count { display: inline-flex; align-items: center; justify-content: center; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-bg-base); font-size: 10px; line-height: 1; font-weight: 700; font-style: normal; }
.dsh-jk-target-chooser { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 32px 8px 20px; text-align: center; }
.dsh-jk-target-chooser-title { margin: 2px 0 0; font-size: 17px; font-weight: 600; line-height: 1.45; }
.dsh-jk-target-chooser-text { margin: 0; max-width: 34em; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.dsh-jk-target-list { display: flex; flex-direction: column; gap: 8px; width: 100%; margin-top: 10px; }
.dsh-jk-target-option { display: flex; align-items: center; gap: 9px; width: 100%; min-height: 44px; padding: 8px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; font-weight: 550; text-align: left; cursor: pointer; }
.dsh-jk-target-option:hover:not(:disabled) { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); }
.dsh-jk-target-option:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.dsh-jk-target-option:disabled { cursor: not-allowed; opacity: 0.55; }
.dsh-jk-target-option-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.dsh-jk-target-option-state { flex: none; color: var(--dsw-alias-state-warn-primary); font-size: 11px; font-weight: 500; }
.dsh-jk-target-chooser-hint { margin: 4px 0 0; max-width: 34em; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 1.6; }
.dsh-jk-target-name { min-width: 0; max-width: 45%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--dsw-alias-state-business-primary); font-weight: 600; }

.dsh-jk-mark { display: block; flex: none; }
.dsh-jk-panel { box-sizing: border-box; height: 100%; min-height: 0; padding: 14px 16px; display: flex; flex-direction: column; overflow: hidden; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; }
.dsh-jk-panel *, .dsh-jk-panel *::before, .dsh-jk-panel *::after { box-sizing: border-box; }
.dsh-jk-panel button, .dsh-jk-panel select { font: inherit; }
.dsh-jk-head { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.dsh-jk-head-title { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dsh-jk-head-mark { width: 24px; height: 24px; flex: none; }
.dsh-jk-heading { margin: 0; color: var(--dsw-alias-label-primary); font-size: 18px; line-height: 25px; font-weight: 600; letter-spacing: -0.012em; }
.dsh-jk-icon-btn { width: 30px; height: 30px; flex: none; display: inline-flex; align-items: center; justify-content: center; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); cursor: pointer; text-decoration: none; }
.dsh-jk-icon-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-icon-btn:focus-visible, .dsh-jk-job-select:focus-visible, .dsh-jk-back:focus-visible, .dsh-jk-load-more:focus-visible, .dsh-jk-btn:focus-visible, .dsh-jk-link-button:focus-visible, .dsh-jk-build-hit:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 2px; }
.dsh-jk-icon-btn:disabled { cursor: default; opacity: 0.55; }
.dsh-jk-icon-btn.is-bare { border-color: transparent; background: transparent; }
.dsh-jk-icon-btn.is-bare:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-jk-spin { animation: dsh-jk-spin 900ms linear infinite; transform-origin: center; }
@keyframes dsh-jk-spin { to { transform: rotate(360deg); } }
.dsh-jk-job-line { flex: none; display: flex; align-items: center; gap: 7px; min-width: 0; margin-top: 11px; min-height: 20px; color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 19px; font-weight: 550; }
.dsh-jk-job-line > .icon { color: var(--dsw-alias-state-business-primary); }
.dsh-jk-job-name { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dsh-jk-job-picker { min-width: 0; display: flex; align-items: center; gap: 2px; color: var(--dsw-alias-state-business-primary); }
.dsh-jk-job-select { appearance: none; min-width: 0; max-width: 100%; padding: 0; border: 0; outline: 0; background: transparent; color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 19px; font-weight: 550; cursor: pointer; text-overflow: ellipsis; }
.dsh-jk-job-picker > .icon { color: var(--dsw-alias-label-tertiary); flex: none; }
.dsh-jk-connected { flex: none; margin-left: auto; display: inline-flex; align-items: center; gap: 5px; color: var(--dsw-alias-label-secondary); font-size: 10.5px; line-height: 16px; font-weight: 500; white-space: nowrap; }
.dsh-jk-dot { width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); }
.dsh-jk-dot.is-error { background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-error-primary) 14%, transparent); }

.dsh-jk-scroll { flex: 1; min-height: 0; margin: 0 -2px; padding: 0 2px 2px; overflow-x: hidden; overflow-y: auto; scrollbar-width: thin; }
.dsh-jk-section-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 17px; margin-top: 21px; margin-bottom: 7px; padding: 0 2px; }
.dsh-jk-section-label { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; font-weight: 650; letter-spacing: 0.08em; }
.dsh-jk-section-note { color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; white-space: nowrap; }
.dsh-jk-live-note { display: inline-flex; align-items: center; gap: 5px; color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-size: 10.5px; line-height: 16px; font-weight: 550; white-space: nowrap; }
.dsh-jk-live-dot { width: 5px; height: 5px; border-radius: 50%; flex: none; background: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent); }
.dsh-jk-build-list { display: flex; flex-direction: column; gap: 8px; }
.dsh-jk-build { position: relative; display: grid; grid-template-columns: 25px minmax(0, 1fr) auto; align-items: center; column-gap: 7px; min-height: 64px; padding: 10px 6px 10px 11px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); transition: background-color 120ms ease, border-color 120ms ease; }
.dsh-jk-build:hover { border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-interactive-bg-hover); }
.dsh-jk-build.is-selected { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, var(--dsw-alias-bg-layer-1)); box-shadow: 0 8px 22px color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent); }
.dsh-jk-build.is-selected::before { content: ''; position: absolute; left: -1px; top: 13px; bottom: 13px; width: 3px; border-radius: 0 3px 3px 0; background: var(--dsw-alias-state-business-primary); }
.dsh-jk-build.is-running { min-height: 91px; padding-top: 12px; padding-bottom: 12px; border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, var(--dsw-alias-border-l2)); background: linear-gradient(140deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 64%); box-shadow: 0 8px 22px color-mix(in srgb, var(--dsw-alias-state-business-primary) 8%, transparent); }
.dsh-jk-build-hit { position: absolute; inset: 0; z-index: 1; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; border-radius: inherit; background: transparent; color: inherit; cursor: pointer; }
.dsh-jk-build-hit:focus-visible { outline-offset: -3px; }
.dsh-jk-build-main { min-width: 0; }
.dsh-jk-build-line { display: flex; align-items: center; flex-wrap: wrap; gap: 3px 6px; min-width: 0; }
.dsh-jk-build-number { color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 19px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dsh-jk-result { font-size: 11.5px; line-height: 19px; font-weight: 600; white-space: nowrap; }
.dsh-jk-result.is-success { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-result.is-failure { color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 76%, var(--dsw-alias-label-primary)); }
.dsh-jk-result.is-unstable { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-result.is-running, .dsh-jk-result.is-queued { color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jk-result.is-aborted, .dsh-jk-result.is-unknown { color: var(--dsw-alias-label-secondary); }
.dsh-jk-orb { width: 24px; height: 24px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; color: var(--dsw-alias-bg-base); }
.dsh-jk-orb.is-success { background: var(--dsw-alias-state-success-primary); }
.dsh-jk-orb.is-failure { background: var(--dsw-alias-state-error-primary); }
.dsh-jk-orb.is-unstable { background: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-label-primary); }
.dsh-jk-orb.is-aborted, .dsh-jk-orb.is-unknown { background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); }
.dsh-jk-orb.is-running, .dsh-jk-orb.is-queued { background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-business-primary); }
.dsh-jk-build-sub { display: flex; align-items: center; gap: 6px; margin-top: 2px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.dsh-jk-build-sub .dsh-jk-duration { color: var(--dsw-alias-label-secondary); }
.dsh-jk-meta-dot { width: 3px; height: 3px; border-radius: 50%; flex: none; background: currentColor; opacity: 0.65; }
.dsh-jk-row-actions { position: relative; z-index: 2; display: flex; align-items: center; justify-content: flex-end; gap: 1px; color: var(--dsw-alias-label-tertiary); }
.dsh-jk-row-link { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; color: inherit; text-decoration: none; }
.dsh-jk-row-link:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-row-link:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary); outline-offset: 1px; }
.dsh-jk-row-chevron { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; pointer-events: none; }
.dsh-jk-build-progress { height: 5px; margin-top: 7px; border-radius: 4px; overflow: hidden; position: relative; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 20%, transparent); }
.dsh-jk-build-progress::after { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 38%; border-radius: 4px; background: linear-gradient(90deg, transparent, var(--dsw-alias-state-business-primary) 34%, var(--dsw-alias-state-business-primary) 66%, transparent); animation: dsh-jk-slide 1.45s ease-in-out infinite; }
.dsh-jk-tool-progress { height: 5px; border-radius: 4px; overflow: hidden; position: relative; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 20%, transparent); }
.dsh-jk-tool-progress::after { content: ''; position: absolute; top: 0; bottom: 0; left: 0; width: 38%; border-radius: 4px; background: linear-gradient(90deg, transparent, var(--dsw-alias-state-business-primary) 34%, var(--dsw-alias-state-business-primary) 66%, transparent); animation: dsh-jk-slide 1.45s ease-in-out infinite; }
@keyframes dsh-jk-slide { from { transform: translateX(-125%); } to { transform: translateX(290%); } }
.dsh-jk-source-chip { display: inline-flex; align-items: center; height: 21px; padding: 0 6px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, var(--dsw-alias-border-l2)); border-radius: 6px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-size: 10px; line-height: 1; font-weight: 650; white-space: nowrap; }
.dsh-jk-source-chip.is-neutral { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-weight: 550; }
.dsh-jk-load-more { display: flex; align-items: center; justify-content: center; width: 100%; height: 34px; margin-top: 10px; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 18px; font-weight: 550; cursor: pointer; }
.dsh-jk-load-more:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-load-more:disabled { opacity: 0.55; cursor: default; }
.dsh-jk-feed-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; }
.dsh-jk-feed-link { display: inline-flex; align-items: center; gap: 3px; color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-weight: 550; text-decoration: none; white-space: nowrap; }
.dsh-jk-feed-link:hover { text-decoration: underline; }
.dsh-jk-banner { flex: none; display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-top: 10px; padding: 9px 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l2)); border-radius: var(--dsw-radius-md); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-label-primary); font-size: 11.5px; line-height: 1.55; }
.dsh-jk-banner-text { display: flex; align-items: flex-start; gap: 7px; min-width: 0; overflow-wrap: anywhere; }
.dsh-jk-banner-text > .icon { margin-top: 2px; color: var(--dsw-alias-state-error-primary); }
.dsh-jk-link-button { flex: none; padding: 0 4px; border: 0; border-radius: 5px; background: transparent; color: var(--dsw-alias-state-error-primary); font-size: 11.5px; line-height: 1.55; font-weight: 600; cursor: pointer; white-space: nowrap; }
.dsh-jk-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 38px 10px 28px; color: var(--dsw-alias-label-secondary); text-align: center; }
.dsh-jk-empty-icon { width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-tertiary); }
.dsh-jk-empty-title { margin: 2px 0 0; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; font-weight: 600; }
.dsh-jk-empty-text { margin: 0; max-width: 270px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; }
.dsh-jk-empty-setup { gap: 9px; padding-top: 42px; }
.dsh-jk-empty-sentence { margin: 0; max-width: 300px; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.8; text-align: center; }
.dsh-jk-empty-sentence .dsh-jk-inline-settings { height: 26px; font-size: 12.5px; }
.dsh-jk-skeleton { display: flex; flex-direction: column; gap: 8px; margin-top: 21px; }
.dsh-jk-skeleton-row { height: 64px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 13px; background: linear-gradient(100deg, var(--dsw-alias-bg-layer-1) 20%, var(--dsw-alias-bg-layer-2) 40%, var(--dsw-alias-bg-layer-1) 60%); background-size: 220% 100%; animation: dsh-jk-shimmer 1.6s linear infinite; }
.dsh-jk-skeleton-row.is-short { height: 38px; width: 58%; }
@keyframes dsh-jk-shimmer { from { background-position: 160% 0; } to { background-position: -60% 0; } }

.dsh-jk-detail { padding-bottom: 12px; }
.dsh-jk-detail-topbar { flex: none; display: flex; align-items: center; justify-content: space-between; height: 28px; margin: -1px 0 10px; }
.dsh-jk-back { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 7px 0 1px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; font-weight: 550; cursor: pointer; }
.dsh-jk-back:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-detail-hero { display: flex; align-items: center; gap: 13px; margin-top: 3px; }
.dsh-jk-hero-orb { width: 42px; height: 42px; }
.dsh-jk-hero-main { flex: 1; min-width: 0; }
.dsh-jk-hero-line { display: flex; align-items: center; flex-wrap: wrap; gap: 5px 9px; min-width: 0; }
.dsh-jk-hero-number { color: var(--dsw-alias-label-primary); font-size: 29px; line-height: 32px; font-weight: 650; letter-spacing: -0.035em; font-variant-numeric: tabular-nums; }
.dsh-jk-status-pill { display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 9px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1; font-weight: 650; white-space: nowrap; }
.dsh-jk-status-pill.is-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 36%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-status-pill.is-failure { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 36%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 76%, var(--dsw-alias-label-primary)); }
.dsh-jk-status-pill.is-unstable { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 36%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-status-pill.is-running, .dsh-jk-status-pill.is-queued { border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 38%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jk-hero-job { margin-top: 3px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 19px; font-weight: 500; }
.dsh-jk-badge-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.dsh-jk-neutral-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 7px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 6px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 1; font-weight: 550; white-space: nowrap; }
.dsh-jk-remote-actions { display: flex; align-items: center; gap: 8px; margin-top: 15px; }
.dsh-jk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 34px; padding: 0 13px; border: 1px solid transparent; border-radius: var(--dsw-radius-md); background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); font-size: 12px; line-height: 18px; font-weight: 600; text-decoration: none; cursor: pointer; white-space: nowrap; }
.dsh-jk-btn:hover { background: var(--dsw-alias-button-primary-hover); }
.dsh-jk-btn:disabled { opacity: 0.5; cursor: default; }
.dsh-jk-btn.is-wide { flex: 1; height: 38px; border-radius: 11px; font-size: 13px; }
.dsh-jk-btn.is-small { height: 28px; padding: 0 10px; border-radius: 9px; font-size: 11.5px; }
.dsh-jk-btn.is-secondary { border-color: var(--dsw-alias-border-l3); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); }
.dsh-jk-btn.is-secondary:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-square-button { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; flex: none; padding: 0; border: 1px solid var(--dsw-alias-border-l2); border-radius: 11px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-secondary); cursor: pointer; }
.dsh-jk-square-button:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-detail-section { margin-top: 21px; }
.dsh-jk-detail-section > .dsh-jk-section-label { display: block; padding: 0 2px; }
.dsh-jk-info-card { margin-top: 7px; padding: 1px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 13px; background: var(--dsw-alias-bg-layer-2); }
.dsh-jk-info-row { display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 7px 0; border-bottom: 1px solid var(--dsw-alias-border-l1); font-size: 12px; line-height: 18px; }
.dsh-jk-info-row:last-child { border-bottom: 0; }
.dsh-jk-info-key { flex: none; width: 76px; color: var(--dsw-alias-label-tertiary); font-weight: 500; }
.dsh-jk-info-val { flex: 1; min-width: 0; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; color: var(--dsw-alias-label-primary); font-weight: 550; }
.dsh-jk-info-val.is-muted { color: var(--dsw-alias-label-secondary); font-weight: 450; }
.dsh-jk-info-val.is-url { display: block; overflow: hidden; color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 16px; font-weight: 450; overflow-wrap: anywhere; }
.dsh-jk-info-val.is-url a { color: inherit; text-decoration: none; }
.dsh-jk-info-val.is-url a:hover { text-decoration: underline; }
.dsh-jk-mini-copy { width: 24px; height: 24px; flex: none; display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
.dsh-jk-mini-copy:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.dsh-jk-tag-state { display: inline-flex; align-items: center; gap: 4px; }
.dsh-jk-tag-state.is-written { color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-tag-state.is-failed { color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 76%, var(--dsw-alias-label-primary)); }
.dsh-jk-description-card { margin-top: 17px; padding: 11px 12px 12px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); }
.dsh-jk-description-card .dsh-jk-section-label { display: block; margin-bottom: 7px; letter-spacing: 0.05em; }
.dsh-jk-description-text { margin: 0; padding-left: 10px; border-left: 2px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 42%, var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.65; overflow-wrap: anywhere; }
.dsh-jk-detail-foot { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 14px; color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; }
.dsh-jk-sync-state { display: inline-flex; align-items: center; gap: 5px; min-width: 0; }
.dsh-jk-foot-link { display: inline-flex; align-items: center; gap: 3px; color: var(--dsw-alias-label-secondary); font-weight: 500; text-decoration: none; white-space: nowrap; }
.dsh-jk-foot-link:hover { text-decoration: underline; }

.dsh-jk-chat-card { width: 100%; min-width: 0; margin: 8px 0; }
.dsh-jk-tool-card { box-sizing: border-box; min-width: 0; padding: 14px 16px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 36%, var(--dsw-alias-border-l2)); border-radius: var(--dsw-radius-lg); background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 10%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 58%); box-shadow: 0 1px 2px color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1.45; }
.dsh-jk-tool-card *, .dsh-jk-tool-card *::before, .dsh-jk-tool-card *::after { box-sizing: border-box; }
.dsh-jk-tool-card.is-success { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 36%, var(--dsw-alias-border-l2)); background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-state-success-primary) 8%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 58%); }
.dsh-jk-tool-card.is-failure, .dsh-jk-tool-card.is-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, var(--dsw-alias-border-l2)); background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 58%); }
.dsh-jk-tool-card.is-warning { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 36%, var(--dsw-alias-border-l2)); background: linear-gradient(135deg, color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, var(--dsw-alias-bg-layer-1)) 0%, var(--dsw-alias-bg-layer-1) 58%); }
.dsh-jk-tool-top { display: flex; align-items: flex-start; gap: 10px; }
.dsh-jk-tool-orb { width: 28px; height: 28px; flex: none; display: inline-flex; align-items: center; justify-content: center; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 11%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 75%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-card.is-success .dsh-jk-tool-orb { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-card.is-failure .dsh-jk-tool-orb, .dsh-jk-tool-card.is-error .dsh-jk-tool-orb { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1)); color: var(--dsw-alias-state-error-primary); }
.dsh-jk-tool-card.is-warning .dsh-jk-tool-orb { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-main { flex: 1; min-width: 0; }
.dsh-jk-tool-title-line { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; }
.dsh-jk-tool-title { color: var(--dsw-alias-label-primary); font-size: 13.5px; line-height: 20px; font-weight: 600; letter-spacing: -0.004em; }
.dsh-jk-state-chip { display: inline-flex; align-items: center; height: 19px; padding: 0 6px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary) 30%, var(--dsw-alias-border-l2)); border-radius: 6px; background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; line-height: 1; font-weight: 650; letter-spacing: 0.035em; }
.dsh-jk-tool-card.is-success .dsh-jk-state-chip { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-card.is-failure .dsh-jk-state-chip, .dsh-jk-tool-card.is-error .dsh-jk-state-chip { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 76%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-card.is-warning .dsh-jk-state-chip { border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 34%, var(--dsw-alias-border-l2)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, var(--dsw-alias-bg-layer-1)); color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 68%, var(--dsw-alias-label-primary)); }
.dsh-jk-tool-sub { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 19px; font-weight: 500; overflow-wrap: anywhere; }
.dsh-jk-tool-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 7px; margin-top: 9px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 19px; }
.dsh-jk-tool-meta.is-flush { padding-left: 38px; }
.dsh-jk-tool-progress-row { display: flex; align-items: center; gap: 10px; margin-top: 10px; }
.dsh-jk-tool-progress-row > .dsh-jk-tool-progress { flex: 1; }
.dsh-jk-progress-note { flex: none; color: color-mix(in srgb, var(--dsw-alias-state-business-primary) 72%, var(--dsw-alias-label-primary)); font-size: 10.5px; line-height: 16px; font-weight: 550; white-space: nowrap; }
.dsh-jk-tool-divider { height: 1px; margin: 11px 0 10px; background: var(--dsw-alias-border-l1); }
.dsh-jk-tool-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; }
.dsh-jk-tool-actions .dsh-jk-btn { min-width: 0; }
.dsh-jk-tool-actions .dsh-jk-spacer { flex: 1; min-width: 0; }
.dsh-jk-link-subtle { display: inline-flex; align-items: center; gap: 3px; padding: 4px 2px; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 18px; font-weight: 500; cursor: pointer; white-space: nowrap; }
.dsh-jk-link-subtle:hover { color: var(--dsw-alias-label-primary); }
.dsh-jk-link-subtle .icon { transition: transform 120ms ease; }
.dsh-jk-link-subtle[aria-expanded='true'] .icon { transform: rotate(180deg); }
.dsh-jk-tool-warning { margin-top: 7px; display: flex; align-items: flex-start; gap: 6px; color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 72%, var(--dsw-alias-label-primary)); font-size: 11px; line-height: 17px; }
.dsh-jk-tool-warning > .icon { margin-top: 2px; flex: none; }
.dsh-jk-tool-message { margin-top: 7px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.6; overflow-wrap: anywhere; }
.dsh-jk-tool-raw { margin: 10px 0 0; padding: 10px 12px; max-height: 240px; overflow: auto; border: 1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10.5px; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
.dsh-jk-tool-message + .dsh-jk-tool-actions { margin-top: 10px; }
.dsh-jk-tool-live-stamp { display: inline-flex; align-items: center; gap: 5px; }
.dsh-jk-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }

@media (prefers-reduced-motion: reduce) {
  .dsh-jk-spin { animation: none; }
  .dsh-jk-brand-tooltip, .dsh-jk-brand-button, .dsh-jk-quick-action { transition: none; }
  .dsh-jk-build-progress::after, .dsh-jk-tool-progress::after { animation: none; transform: translateX(70%); }
  .dsh-jk-skeleton-row { animation: none; }
  .dsh-jk-build { transition: none; }
}
@media (max-width: 360px) {
  .dsh-jk-panel { padding-left: 12px; padding-right: 12px; }
  .dsh-jk-hero-number { font-size: 26px; }
  .dsh-jk-feed-foot { flex-wrap: wrap; }
}
`.trim();

    function asText(value, fallback = '') {
      return typeof value === 'string' ? value : fallback;
    }

    function newEntityId(prefix) {
      const cryptoApi = globalThis.crypto;
      const random = cryptoApi && typeof cryptoApi.randomUUID === 'function'
        ? cryptoApi.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      return `${prefix}${random}`;
    }

    // Connections and projects are separate lists and legacy migration gives
    // both the id "legacy"; expansion state must never share one key across them.
    function expansionKey(kind, id) {
      return `${kind}:${id}`;
    }

    function draftFromView(view) {
      return {
        connections: (Array.isArray(view?.connections) ? view.connections : []).map((connection) => ({
          id: asText(connection.id),
          name: asText(connection.name),
          baseUrl: asText(connection.baseUrl),
          username: asText(connection.username),
          apiToken: '',
          clearApiToken: false,
        })),
        targets: (Array.isArray(view?.targets) ? view.targets : []).map((target) => ({
          id: asText(target.id),
          name: asText(target.name),
          connectionId: asText(target.connectionId),
          buildJob: asText(target.buildJob),
          deployJob: asText(target.deployJob),
          deployBuildParam: asText(target.deployBuildParam, 'BUILD_NUMBER'),
          workspacePaths: Array.isArray(target.workspacePaths) ? target.workspacePaths.join('\n') : '',
        })),
      };
    }

    function workspacePathsFromText(text) {
      return String(text ?? '').split(/\r?\n/).map((item) => item.trim()).filter((item) => item !== '');
    }

    function savedConnectionFields(connection) {
      return { id: connection.id, name: connection.name, baseUrl: connection.baseUrl, username: connection.username };
    }

    function savedTargetFields(target) {
      return {
        id: target.id, name: target.name, connectionId: target.connectionId,
        buildJob: target.buildJob, deployJob: target.deployJob, deployBuildParam: target.deployBuildParam,
        workspacePaths: Array.isArray(target.workspacePaths) ? target.workspacePaths : [],
      };
    }

    /** Baseline document for one-item saves: persisted items only, never another draft's edits. */
    function savedDocument(view) {
      return {
        connections: (view?.connections ?? []).map(savedConnectionFields),
        targets: (view?.targets ?? []).map(savedTargetFields),
      };
    }

    function connectionDraftPayload(connection) {
      return {
        id: connection.id, name: connection.name, baseUrl: connection.baseUrl, username: connection.username,
        ...(connection.apiToken.trim() === '' ? {} : { apiToken: connection.apiToken.trim() }),
        ...(connection.clearApiToken === true ? { clearApiToken: true } : {}),
      };
    }

    function targetDraftPayload(target) {
      return {
        id: target.id, name: target.name, connectionId: target.connectionId,
        buildJob: target.buildJob, deployJob: target.deployJob, deployBuildParam: target.deployBuildParam,
        workspacePaths: workspacePathsFromText(target.workspacePaths),
      };
    }

    function connectionIsDirty(connection, saved) {
      if (!saved) return true;
      return connection.name !== saved.name
        || connection.baseUrl !== saved.baseUrl
        || connection.username !== saved.username
        || connection.apiToken.trim() !== ''
        || connection.clearApiToken === true;
    }

    function targetIsDirty(target, saved) {
      if (!saved) return true;
      const draft = targetDraftPayload(target);
      return draft.name !== saved.name
        || draft.connectionId !== saved.connectionId
        || draft.buildJob !== saved.buildJob
        || draft.deployJob !== saved.deployJob
        || draft.deployBuildParam !== saved.deployBuildParam
        || JSON.stringify(draft.workspacePaths) !== JSON.stringify(saved.workspacePaths ?? []);
    }

    const ERROR_COPY_KEYS = {
      JENKINS_NOT_CONFIGURED: 'errNotConfigured',
      JENKINS_AUTH_FAILED: 'errAuth',
      JENKINS_FORBIDDEN: 'errForbidden',
      JENKINS_CRUMB_UNAVAILABLE: 'errCrumb',
      JENKINS_REDIRECT: 'errRedirect',
      JENKINS_INVALID_URL: 'errInvalidUrl',
      JENKINS_INVALID_USERNAME: 'errInvalidUsername',
      JENKINS_INVALID_JOB: 'errInvalidJob',
      JENKINS_JOB_REQUIRED: 'errInvalidJob',
      JENKINS_INVALID_PARAMETER: 'errInvalidParameter',
      JENKINS_INVALID_TOKEN: 'errInvalidToken',
      JENKINS_TARGET_REQUIRED: 'errTargetRequired',
      JENKINS_NO_TARGETS: 'errNoTargets',
      JENKINS_TARGET_NOT_FOUND: 'errTargetNotFound',
      JENKINS_TARGET_NOT_CONFIGURED: 'errTargetNotConfigured',
      JENKINS_TARGET_INVALIDATED: 'errTargetInvalidated',
      JENKINS_JOB_TARGET_MISMATCH: 'errJobTargetMismatch',
      JENKINS_CONNECTION_NOT_FOUND: 'errConnectionNotFound',
      JENKINS_BINDING_STORE_FAILED: 'errBindingStoreFailed',
      JENKINS_CONFIG_SAVE_FAILED: 'errConfigSave',
      JENKINS_CONFIG_UNAVAILABLE: 'errConfigUnavailable',
      JENKINS_TOKEN_SAVE_FAILED: 'errTokenSave',
      JENKINS_TOKEN_DELETE_FAILED: 'errTokenDelete',
      JENKINS_TOKEN_READ_FAILED: 'errTokenSave',
      JENKINS_CREDENTIALS_UNAVAILABLE: 'errTokenSave',
      JENKINS_JOB_NOT_FOUND: 'errJobNotFound',
      JENKINS_BUILD_NOT_FOUND: 'errBuildNotFound',
      JENKINS_QUEUE_NOT_FOUND: 'errQueueNotFound',
      JENKINS_INVALID_BUILD_NUMBER: 'errInvalidBuildNumber',
      JENKINS_ACTIVITY_STORE_FAILED: 'errActivityStore',
      JENKINS_ACTIVITY_REQUEST_FAILED: 'errUnknown',
      JENKINS_INVALID_RESPONSE: 'errBadResponse',
      JENKINS_RESPONSE_READ_FAILED: 'errBadResponse',
      JENKINS_REQUEST_TIMEOUT: 'errTimeout',
      JENKINS_SERVER_ERROR: 'errServer',
      JENKINS_HTTP_ERROR: 'errHttp',
      JENKINS_NETWORK_ERROR: 'errJenkinsNetwork',
      JENKINS_RESPONSE_TOO_LARGE: 'errMessageTooLarge',
    };

    function friendlyError(error, t) {
      const message = error && typeof error.message === 'string' ? error.message : '';
      const nonChineseUi = t('cancel') !== '取消';
      const cjkHostMessage = nonChineseUi && /[\u4e00-\u9fff]/u.test(message);
      if (message === 'NETWORK') return t('errNetwork');
      if (error && error.code === 'JENKINS_INVALID_ARGUMENT') {
        return message === '' || cjkHostMessage ? t('errInvalidArgument') : message;
      }
      const copyKey = error && typeof error.code === 'string' ? ERROR_COPY_KEYS[error.code] : undefined;
      if (copyKey !== undefined) return t(copyKey);
      return message === '' || cjkHostMessage ? t('errUnknown') : message;
    }

    async function apiRequest(path, init = {}) {
      const headers = { Accept: 'application/json', ...(init.headers ?? {}) };
      if (init.body !== undefined) headers['Content-Type'] = 'application/json';
      let response;
      try {
        response = await fetch(API_BASE + path, {
          ...init,
          headers,
          credentials: 'same-origin',
          cache: 'no-store',
        });
      } catch {
        throw new Error('NETWORK');
      }
      let body = null;
      try {
        body = await response.json();
      } catch {
        // The HTTP status and message below are still useful when the body is not JSON.
      }
      if (!response.ok || !body || body.ok !== true) {
        const message = body && body.error && typeof body.error.message === 'string'
          ? body.error.message
          : `HTTP ${response.status}`;
        const error = new Error(message);
        if (body && body.error && typeof body.error.code === 'string') error.code = body.error.code;
        throw error;
      }
      return body.value;
    }

    function renderField(options) {
      const {
        id, name, label, value, onChange, hint, type = 'text', placeholder = '', required = false,
        disabled = false, autoComplete = 'off', inputMode, role, right,
      } = options;
      const hintId = hint ? `${id}-hint` : undefined;
      return h('div', { className: 'dsh-jenkins-field' },
        h('div', { className: 'dsh-jenkins-label-row' },
          h('label', { className: 'dsh-jenkins-label', htmlFor: id },
            label,
            required ? h('span', { className: 'dsh-jenkins-required', 'aria-hidden': true }, ' *') : null,
          ),
          right ?? null,
        ),
        h('input', {
          id,
          name,
          className: type === 'password' ? 'dsh-jenkins-input is-token' : 'dsh-jenkins-input',
          type,
          value,
          placeholder,
          autoComplete,
          autoCapitalize: 'none',
          spellCheck: false,
          inputMode,
          disabled,
          'aria-required': required ? 'true' : undefined,
          'aria-describedby': hintId,
          onChange: (event) => onChange(event.target.value),
        }),
        hint ? h('p', { id: hintId, className: 'dsh-jenkins-hint' }, hint) : null,
      );
    }

    function JenkinsSettings(props) {
      const t = props.t;
      const [draft, setDraft] = React.useState(() => ({ connections: [], targets: [] }));
      const [saved, setSaved] = React.useState(null);
      const [loading, setLoading] = React.useState(true);
      const [loadError, setLoadError] = React.useState(null);
      const [busy, setBusy] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const [expanded, setExpanded] = React.useState(() => new Set());
      const [pendingDelete, setPendingDelete] = React.useState(null);
      const [confirmClearId, setConfirmClearId] = React.useState(null);
      const [focusTarget, setFocusTarget] = React.useState(null);
      const confirmButtonRef = React.useRef(null);
      const deleteConfirmRef = React.useRef(null);

      const savedConnections = new Map((saved?.connections ?? []).map((connection) => [connection.id, connection]));
      const savedTargets = new Map((saved?.targets ?? []).map((target) => [target.id, target]));
      const dirtyConnectionIds = new Set(draft.connections.filter((connection) => connectionIsDirty(connection, savedConnections.get(connection.id))).map((connection) => connection.id));
      const dirtyTargetIds = new Set(draft.targets.filter((target) => targetIsDirty(target, savedTargets.get(target.id))).map((target) => target.id));
      const dirtyCount = dirtyConnectionIds.size + dirtyTargetIds.size;
      const disabled = loading || busy !== null;

      async function loadSettings() {
        setLoading(true);
        setLoadError(null);
        setNotice(null);
        setExpanded(new Set());
        setPendingDelete(null);
        setConfirmClearId(null);
        try {
          const view = await apiRequest('/settings');
          setSaved(view);
          setDraft(draftFromView(view));
        } catch (error) {
          setLoadError(friendlyError(error, t));
        } finally {
          setLoading(false);
        }
      }

      React.useEffect(() => { void loadSettings(); }, []);

      React.useEffect(() => {
        if (confirmClearId !== null && confirmButtonRef.current !== null) confirmButtonRef.current.focus();
      }, [confirmClearId]);

      React.useEffect(() => {
        if (pendingDelete !== null && deleteConfirmRef.current !== null) deleteConfirmRef.current.focus();
      }, [pendingDelete]);

      React.useEffect(() => {
        if (focusTarget === null) return;
        const input = document.getElementById(focusTarget);
        if (input !== null) {
          input.focus();
          if (typeof input.select === 'function' && input.value !== '') input.select();
        }
        setFocusTarget(null);
      }, [focusTarget, draft.connections.length, draft.targets.length]);

      function updateDraft(updater) {
        setDraft(updater);
        setNotice(null);
        setPendingDelete(null);
        setConfirmClearId(null);
      }

      function patchConnection(id, field, value) {
        updateDraft((previous) => ({
          ...previous,
          connections: previous.connections.map((connection) => connection.id === id ? {
            ...connection, [field]: value,
            ...(field === 'apiToken' && value.trim() !== '' ? { clearApiToken: false } : {}),
          } : connection),
        }));
      }

      function patchTarget(id, field, value) {
        updateDraft((previous) => ({
          ...previous,
          targets: previous.targets.map((target) => target.id === id ? { ...target, [field]: value } : target),
        }));
      }

      function focusConnectionName(id) {
        setFocusTarget(`dsh-jenkins-connection-${id}-name`);
      }

      function focusProjectName(id) {
        setFocusTarget(`dsh-jenkins-project-${id}-name`);
      }

      function toggleItem(kind, id) {
        if (disabled) return;
        const key = expansionKey(kind, id);
        setExpanded((previous) => {
          const next = new Set(previous);
          if (next.has(key)) next.delete(key); else next.add(key);
          return next;
        });
        setPendingDelete(null);
        setConfirmClearId(null);
        setNotice(null);
      }

      function addConnection() {
        if (disabled) return;
        const fresh = draft.connections.find((connection) => !savedConnections.has(connection.id));
        if (fresh !== undefined) {
          setExpanded((previous) => new Set(previous).add(expansionKey('connection', fresh.id)));
          focusConnectionName(fresh.id);
          return;
        }
        const id = newEntityId('conn_');
        updateDraft((previous) => ({
          ...previous,
          connections: [...previous.connections, {
            id, name: '', baseUrl: '', username: '', apiToken: '', clearApiToken: false,
          }],
        }));
        setExpanded((previous) => new Set(previous).add(expansionKey('connection', id)));
        focusConnectionName(id);
      }

      function addTarget() {
        if (disabled) return;
        if (savedConnections.size === 0) {
          setNotice({ scope: 'global', kind: 'info', text: t('saveConnectionFirst') });
          return;
        }
        const fresh = draft.targets.find((target) => !savedTargets.has(target.id));
        if (fresh !== undefined) {
          setExpanded((previous) => new Set(previous).add(expansionKey('target', fresh.id)));
          focusProjectName(fresh.id);
          return;
        }
        const id = newEntityId('target_');
        const connectionId = saved?.connections?.[0]?.id ?? '';
        updateDraft((previous) => ({
          ...previous,
          targets: [...previous.targets, {
            id, name: '', connectionId, buildJob: '', deployJob: '', deployBuildParam: 'BUILD_NUMBER', workspacePaths: '',
          }],
        }));
        setExpanded((previous) => new Set(previous).add(expansionKey('target', id)));
        focusProjectName(id);
      }

      function removeConnection(id) {
        if (disabled) return;
        if (draft.targets.some((target) => target.connectionId === id)) {
          setNotice({ scope: 'global', kind: 'info', text: t('removeConnectionBlocked') });
          return;
        }
        if (savedConnections.has(id)) {
          setPendingDelete({ kind: 'connection', id });
          setConfirmClearId(null);
          return;
        }
        updateDraft((previous) => ({ ...previous, connections: previous.connections.filter((connection) => connection.id !== id) }));
        setExpanded((previous) => { const next = new Set(previous); next.delete(expansionKey('connection', id)); return next; });
      }

      function removeTarget(id) {
        if (disabled) return;
        if (savedTargets.has(id)) {
          setPendingDelete({ kind: 'target', id });
          setConfirmClearId(null);
          return;
        }
        updateDraft((previous) => ({ ...previous, targets: previous.targets.filter((target) => target.id !== id) }));
        setExpanded((previous) => { const next = new Set(previous); next.delete(expansionKey('target', id)); return next; });
      }

      function adoptSavedItem(view, kind, id) {
        const canonical = draftFromView(view);
        setSaved(view);
        setDraft((previous) => {
          const pool = kind === 'connection' ? canonical.connections : canonical.targets;
          const item = pool.find((candidate) => candidate.id === id);
          if (item === undefined) return previous;
          if (kind === 'connection') {
            return { ...previous, connections: previous.connections.map((connection) => connection.id === id ? item : connection) };
          }
          return { ...previous, targets: previous.targets.map((target) => target.id === id ? item : target) };
        });
      }

      async function saveConnection(id, { andTest = false } = {}) {
        if (disabled) return;
        const connection = draft.connections.find((candidate) => candidate.id === id);
        if (connection === undefined) return;
        setBusy(andTest ? `test:${id}` : `save:connection:${id}`);
        setNotice(null);
        setPendingDelete(null);
        setConfirmClearId(null);
        try {
          let view;
          try {
            const document = savedDocument(saved);
            const item = connectionDraftPayload(connection);
            const index = document.connections.findIndex((candidate) => candidate.id === id);
            if (index >= 0) document.connections[index] = item; else document.connections.push(item);
            view = await apiRequest('/settings', { method: 'PUT', body: JSON.stringify(document) });
            adoptSavedItem(view, 'connection', id);
          } catch (error) {
            setExpanded((previous) => new Set(previous).add(expansionKey('connection', id)));
            setNotice({ scope: `connection:${id}`, kind: 'error', text: friendlyError(error, t) });
            return;
          }
          if (!andTest) {
            setExpanded((previous) => { const next = new Set(previous); next.delete(expansionKey('connection', id)); return next; });
            return;
          }
          const canonicalName = view.connections.find((candidate) => candidate.id === id)?.name ?? connection.name.trim() ?? t('connectionOptionUnnamed');
          setExpanded((previous) => new Set(previous).add(expansionKey('connection', id)));
          try {
            const info = await apiRequest('/test', { method: 'POST', body: JSON.stringify({ connectionId: id }) });
            const parts = [t('connectionTestSuccess', { name: canonicalName || t('connectionOptionUnnamed') })];
            if (typeof info?.version === 'string' && info.version !== '') parts.push(`Jenkins ${info.version}`);
            if (typeof info?.user === 'string' && info.user !== '') parts.push(info.user);
            setNotice({ scope: `connection:${id}`, kind: 'success', text: parts.join(' · ') });
          } catch (error) {
            setNotice({ scope: `connection:${id}`, kind: 'error', text: t('connectionTestFailed', { name: canonicalName || t('connectionOptionUnnamed') }) + friendlyError(error, t) });
          }
        } finally {
          setBusy(null);
        }
      }

      async function saveTarget(id) {
        if (disabled) return;
        const target = draft.targets.find((candidate) => candidate.id === id);
        if (target === undefined) return;
        setPendingDelete(null);
        setConfirmClearId(null);
        setNotice(null);
        if (!savedConnections.has(target.connectionId)) {
          setExpanded((previous) => new Set(previous).add(expansionKey('target', id)));
          setNotice({ scope: `project:${id}`, kind: 'info', text: t('saveConnectionFirst') });
          return;
        }
        setBusy(`save:target:${id}`);
        try {
          let view;
          try {
            const document = savedDocument(saved);
            const item = targetDraftPayload(target);
            const index = document.targets.findIndex((candidate) => candidate.id === id);
            if (index >= 0) document.targets[index] = item; else document.targets.push(item);
            view = await apiRequest('/settings', { method: 'PUT', body: JSON.stringify(document) });
            adoptSavedItem(view, 'target', id);
          } catch (error) {
            setExpanded((previous) => new Set(previous).add(expansionKey('target', id)));
            setNotice({ scope: `project:${id}`, kind: 'error', text: friendlyError(error, t) });
            return;
          }
          setExpanded((previous) => { const next = new Set(previous); next.delete(expansionKey('target', id)); return next; });
        } finally {
          setBusy(null);
        }
      }

      async function confirmDelete() {
        if (pendingDelete === null || disabled) return;
        const { kind, id } = pendingDelete;
        setBusy(`delete:${kind}:${id}`);
        setNotice(null);
        try {
          const document = savedDocument(saved);
          if (kind === 'connection') {
            document.connections = document.connections.filter((connection) => connection.id !== id);
          } else {
            document.targets = document.targets.filter((target) => target.id !== id);
          }
          const view = await apiRequest('/settings', { method: 'PUT', body: JSON.stringify(document) });
          setSaved(view);
          setDraft((previous) => kind === 'connection'
            ? { ...previous, connections: previous.connections.filter((connection) => connection.id !== id) }
            : { ...previous, targets: previous.targets.filter((target) => target.id !== id) });
          setExpanded((previous) => { const next = new Set(previous); next.delete(expansionKey(kind, id)); return next; });
          setPendingDelete(null);
        } catch (error) {
          setNotice({ scope: 'global', kind: 'error', text: friendlyError(error, t) });
        } finally {
          setBusy(null);
        }
      }

      function beginClearToken(id) {
        setPendingDelete(null);
        setNotice(null);
        setConfirmClearId(id);
      }

      function stageClearToken(id) {
        setDraft((previous) => ({
          ...previous,
          connections: previous.connections.map((connection) => connection.id === id
            ? { ...connection, clearApiToken: true, apiToken: '' } : connection),
        }));
        setConfirmClearId(null);
        setExpanded((previous) => new Set(previous).add(expansionKey('connection', id)));
        setNotice({ scope: `connection:${id}`, kind: 'info', text: t('tokenWillBeCleared') });
      }

      function cancelClearToken(id) {
        setDraft((previous) => ({
          ...previous,
          connections: previous.connections.map((connection) => connection.id === id
            ? { ...connection, clearApiToken: false } : connection),
        }));
        setConfirmClearId(null);
        setNotice(null);
      }

      function renderNotice(scope) {
        if (notice === null || notice.scope !== scope) return null;
        return h('div', {
          className: `dsh-jenkins-settings-notice is-${notice.kind}`,
          role: notice.kind === 'error' ? 'alert' : 'status',
          'aria-live': notice.kind === 'error' ? 'assertive' : 'polite',
        }, notice.text);
      }

      function deleteConfirmation(kind, id, name) {
        if (pendingDelete === null || pendingDelete.kind !== kind || pendingDelete.id !== id) return null;
        return h('div', { className: 'dsh-jenkins-confirm dsh-jenkins-delete-confirm', role: 'group' },
          h('p', { className: 'dsh-jenkins-confirm-text', role: 'alert' },
            t(kind === 'connection' ? 'confirmDeleteConnection' : 'confirmDeleteProject', { name })),
          h('div', { className: 'dsh-jenkins-confirm-actions' },
            h('button', {
              ref: deleteConfirmRef, type: 'button', className: 'dsh-jenkins-btn is-danger is-compact', disabled,
              onClick: () => { void confirmDelete(); },
            }, t('confirmDelete')),
            h('button', {
              type: 'button', className: 'dsh-jenkins-btn is-outline is-compact', disabled,
              onClick: () => { setPendingDelete(null); },
            }, t('cancel'))));
      }

      function renderConnectionRow(connection) {
        const id = connection.id;
        const savedInfo = savedConnections.get(id);
        const dirty = dirtyConnectionIds.has(id);
        const open = expanded.has(expansionKey('connection', id));
        const referenced = draft.targets.some((target) => target.connectionId === id);
        const fieldId = `dsh-jenkins-connection-${id}`;
        const tokenConfigured = savedInfo?.apiTokenConfigured === true;
        const title = connection.name.trim();
        const titleForAria = title || t('connectionOptionUnnamed');
        const base = connection.baseUrl.trim().replace(/^https?:\/\//u, '').replace(/\/+$/u, '');
        const summary = `${base || t('connectionIncomplete')} · ${connection.username.trim() || '—'}`;
        const pendingClear = connection.clearApiToken === true;
        const saveButton = dirty ? h('button', {
          type: 'button', className: 'dsh-jenkins-icon-button is-save is-solid',
          title: t('saveConnectionAria', { name: titleForAria }), 'aria-label': t('saveConnectionAria', { name: titleForAria }),
          disabled, onClick: () => { void saveConnection(id); },
        }, h(JkIcon, { name: 'save', size: 15 })) : null;
        const deleteButton = h('button', {
          type: 'button', className: 'dsh-jenkins-icon-button is-trash',
          title: referenced ? t('removeConnectionBlocked') : (savedInfo ? t('removeConnection') : t('discardDraft')),
          'aria-label': referenced ? t('removeConnectionBlocked') : (savedInfo ? t('removeConnection') : t('discardDraft')),
          disabled: disabled || referenced, onClick: () => { removeConnection(id); },
        }, h(JkIcon, { name: 'trash', size: 16 }));

        if (!open) {
          return h('div', { key: id, className: 'dsh-jenkins-item-wrap' },
            h('div', {
              className: `dsh-jenkins-item is-collapsed${dirty ? ' is-dirty' : ''}`, 'data-connection-id': id,
            },
            h('button', {
              type: 'button', className: 'dsh-jenkins-item-toggle', 'aria-expanded': false,
              'aria-label': `${t('expandEntity')} ${titleForAria}`, disabled,
              onClick: () => { toggleItem('connection', id); },
            },
            h('span', { className: 'dsh-jenkins-chevron' }, h(JkIcon, { name: 'chevronRight', size: 16 })),
            h('span', { className: 'dsh-jenkins-type-icon' }, h(JkIcon, { name: 'server', size: 17 })),
            h('span', { className: 'dsh-jenkins-item-text' },
              h('span', { className: 'dsh-jenkins-item-title' }, dirty ? h('i', { className: 'dsh-jenkins-dirty-dot' }) : null, titleForAria),
              h('span', { className: 'dsh-jenkins-item-sub' }, summary))),
            dirty || savedInfo?.configured !== true ? null : h('span', { className: 'dsh-jenkins-item-status is-good' }, h('i'), t('ready')),
            dirty ? null : savedInfo?.configured === true ? null : h('span', { className: 'dsh-jenkins-item-status is-warn' }, h('i'), t('needsSetup')),
            saveButton, deleteButton),
            deleteConfirmation('connection', id, titleForAria));
        }

        const tokenStatus = pendingClear
          ? h('span', { className: 'dsh-jenkins-field-status is-missing' }, t('removeTokenPending'))
          : tokenConfigured
            ? h('span', { className: 'dsh-jenkins-field-status is-saved' }, t('tokenSaved'))
            : h('span', { className: 'dsh-jenkins-field-status is-missing' }, t('tokenMissing'));
        return h('div', { key: id, className: 'dsh-jenkins-item-wrap' },
          h('article', {
            className: `dsh-jenkins-item is-expanded${dirty ? ' is-dirty' : ''}`, 'data-connection-id': id,
          },
          h('div', { className: 'dsh-jenkins-editor-head' },
            h('button', {
              type: 'button', className: 'dsh-jenkins-item-toggle is-open', 'aria-expanded': true,
              'aria-label': `${t('collapseEntity')} ${titleForAria}`, disabled,
              onClick: () => { toggleItem('connection', id); },
            }, h(JkIcon, { name: 'chevronDown', size: 16 })),
            h('input', {
              id: `${fieldId}-name`, name: 'connectionName', className: 'dsh-jenkins-name-input', type: 'text',
              value: connection.name, placeholder: t('newConnectionPlaceholder'), 'aria-label': t('connectionName'),
              spellCheck: false, disabled, onChange: (event) => { patchConnection(id, 'name', event.target.value); },
            }),
            saveButton, deleteButton),
          h('div', { className: 'dsh-jenkins-editor-body' },
            renderNotice(`connection:${id}`),
            renderField({
              id: `${fieldId}-base-url`, name: 'baseUrl', label: t('baseUrl'), value: connection.baseUrl,
              onChange: (value) => { patchConnection(id, 'baseUrl', value); }, type: 'text', inputMode: 'url',
              placeholder: t('baseUrlPlaceholder'), disabled,
            }),
            h('div', { className: 'dsh-jenkins-field-grid' },
              renderField({
                id: `${fieldId}-username`, name: 'username', label: t('username'), value: connection.username,
                onChange: (value) => { patchConnection(id, 'username', value); }, type: 'text',
                placeholder: t('usernamePlaceholder'), disabled,
              }),
              renderField({
                id: `${fieldId}-api-token`, name: 'apiToken', label: t('apiToken'), value: connection.apiToken,
                onChange: (value) => { patchConnection(id, 'apiToken', value); },
                type: 'password', placeholder: tokenConfigured ? t('tokenPlaceholderSaved') : t('tokenPlaceholderNew'),
                disabled, autoComplete: 'new-password', right: tokenStatus,
              })),
            h('div', { className: 'dsh-jenkins-editor-foot' },
              h('span', { className: 'dsh-jenkins-microcopy' }, t('tokenStoredNote')),
              h('div', { className: 'dsh-jenkins-inline-actions' },
                tokenConfigured && !pendingClear ? h('button', {
                  type: 'button', className: 'dsh-jenkins-text-action is-danger', disabled,
                  'aria-expanded': confirmClearId === id, 'aria-controls': 'dsh-jenkins-token-removal',
                  onClick: () => { beginClearToken(id); },
                }, t('removeToken')) : null,
                pendingClear ? h('button', {
                  type: 'button', className: 'dsh-jenkins-text-action', disabled,
                  onClick: () => { cancelClearToken(id); },
                }, t('cancelRemoveToken')) : null,
                h('button', {
                  type: 'button', className: 'dsh-jenkins-test-button', disabled,
                  onClick: () => { void saveConnection(id, { andTest: true }); },
                }, busy === `test:${id}` ? h(JkSpinner, { size: 14 }) : h(JkIcon, { name: 'plug', size: 14 }),
                h('span', null, busy === `test:${id}` ? t('testingConnection') : t('testConnection'))))),
            confirmClearId === id ? h('div', {
              id: 'dsh-jenkins-token-removal', className: 'dsh-jenkins-confirm', role: 'group', 'aria-label': t('removeToken'),
            },
            h('p', { className: 'dsh-jenkins-confirm-text', role: 'alert' }, t('removeConfirm')),
            h('div', { className: 'dsh-jenkins-confirm-actions' },
              h('button', {
                ref: confirmButtonRef, type: 'button', className: 'dsh-jenkins-btn is-danger is-compact', disabled,
                onClick: () => { stageClearToken(id); },
              }, t('removeTokenPending')),
              h('button', {
                type: 'button', className: 'dsh-jenkins-btn is-outline is-compact', disabled,
                onClick: () => { setConfirmClearId(null); },
              }, t('cancel')))) : null)),
          deleteConfirmation('connection', id, titleForAria));
      }

      function renderTargetRow(target) {
        const id = target.id;
        const savedInfo = savedTargets.get(id);
        const dirty = dirtyTargetIds.has(id);
        const open = expanded.has(expansionKey('target', id));
        const fieldId = `dsh-jenkins-project-${id}`;
        const title = target.name.trim();
        const titleForAria = title || t('projectName');
        const connection = draft.connections.find((candidate) => candidate.id === target.connectionId);
        const connectionName = connection?.name.trim() || savedConnections.get(target.connectionId)?.name || t('chooseConnectionPlaceholder');
        const summary = `${connectionName} · ${target.buildJob.trim() || t('projectIncomplete')}`;
        const saveButton = dirty ? h('button', {
          type: 'button', className: 'dsh-jenkins-icon-button is-save is-solid',
          title: t('saveProjectAria', { name: titleForAria }), 'aria-label': t('saveProjectAria', { name: titleForAria }),
          disabled, onClick: () => { void saveTarget(id); },
        }, h(JkIcon, { name: 'save', size: 15 })) : null;
        const deleteButton = h('button', {
          type: 'button', className: 'dsh-jenkins-icon-button is-trash',
          title: savedInfo ? t('removeProject') : t('discardDraft'),
          'aria-label': savedInfo ? t('removeProject') : t('discardDraft'),
          disabled, onClick: () => { removeTarget(id); },
        }, h(JkIcon, { name: 'trash', size: 16 }));

        if (!open) {
          return h('div', { key: id, className: 'dsh-jenkins-item-wrap' },
            h('div', {
              className: `dsh-jenkins-item is-collapsed${dirty ? ' is-dirty' : ''}`, 'data-target-id': id,
            },
            h('button', {
              type: 'button', className: 'dsh-jenkins-item-toggle', 'aria-expanded': false,
              'aria-label': `${t('expandEntity')} ${titleForAria}`, disabled, onClick: () => { toggleItem('target', id); },
            },
            h('span', { className: 'dsh-jenkins-chevron' }, h(JkIcon, { name: 'chevronRight', size: 16 })),
            h('span', { className: 'dsh-jenkins-type-icon' }, h(JkIcon, { name: 'branch', size: 17 })),
            h('span', { className: 'dsh-jenkins-item-text' },
              h('span', { className: 'dsh-jenkins-item-title' }, dirty ? h('i', { className: 'dsh-jenkins-dirty-dot' }) : null, titleForAria),
              h('span', { className: 'dsh-jenkins-item-sub' }, summary))),
            dirty ? null : savedInfo?.configured === true ? h('span', { className: 'dsh-jenkins-item-status is-good' }, h('i'), t('ready')) : h('span', { className: 'dsh-jenkins-item-status is-warn' }, h('i'), t('needsSetup')),
            saveButton, deleteButton),
            deleteConfirmation('target', id, titleForAria));
        }

        const options = saved?.connections ?? [];
        return h('div', { key: id, className: 'dsh-jenkins-item-wrap' },
          h('article', {
            className: `dsh-jenkins-item is-expanded${dirty ? ' is-dirty' : ''}`, 'data-target-id': id,
          },
          h('div', { className: 'dsh-jenkins-editor-head' },
            h('button', {
              type: 'button', className: 'dsh-jenkins-item-toggle is-open', 'aria-expanded': true,
              'aria-label': `${t('collapseEntity')} ${titleForAria}`, disabled, onClick: () => { toggleItem('target', id); },
            }, h(JkIcon, { name: 'chevronDown', size: 16 })),
            h('input', {
              id: `${fieldId}-name`, name: 'projectName', className: 'dsh-jenkins-name-input', type: 'text',
              value: target.name, placeholder: t('newProjectPlaceholder'), 'aria-label': t('projectName'),
              spellCheck: false, disabled, onChange: (event) => { patchTarget(id, 'name', event.target.value); },
            }),
            saveButton, deleteButton),
          h('div', { className: 'dsh-jenkins-editor-body' },
            renderNotice(`project:${id}`),
            h('div', { className: 'dsh-jenkins-field' },
              h('label', { className: 'dsh-jenkins-label', htmlFor: `${fieldId}-connection` }, t('projectConnection')),
              h('select', {
                id: `${fieldId}-connection`, name: 'connectionId', className: 'dsh-jenkins-input dsh-jenkins-select', value: target.connectionId, disabled,
                onChange: (event) => { patchTarget(id, 'connectionId', event.target.value); },
              },
              h('option', { value: '' }, t('chooseConnectionPlaceholder')),
              options.map((item) => h('option', { key: item.id, value: item.id },
                item.name.trim() === '' ? t('connectionOptionUnnamed') : item.name.trim())))),
            renderField({
              id: `${fieldId}-build-job`, name: 'buildJob', label: t('buildJob'), value: target.buildJob,
              onChange: (value) => { patchTarget(id, 'buildJob', value); }, placeholder: t('buildJobPlaceholder'),
              hint: t('buildJobHint'), disabled,
            }),
            h('div', { className: 'dsh-jenkins-field-grid' },
              renderField({
                id: `${fieldId}-deploy-job`, name: 'deployJob', label: t('deployJob'), value: target.deployJob,
                onChange: (value) => { patchTarget(id, 'deployJob', value); }, placeholder: t('deployJobPlaceholder'), disabled,
              }),
              renderField({
                id: `${fieldId}-deploy-build-param`, name: 'deployBuildParam', label: t('deployBuildParam'), value: target.deployBuildParam,
                onChange: (value) => { patchTarget(id, 'deployBuildParam', value); }, placeholder: t('deployBuildParamPlaceholder'), disabled,
              })),
            h('div', { className: 'dsh-jenkins-field' },
              h('label', { className: 'dsh-jenkins-label', htmlFor: `${fieldId}-workspaces` }, t('projectWorkspacePaths')),
              h('textarea', {
                id: `${fieldId}-workspaces`, name: 'workspacePaths', className: 'dsh-jenkins-input dsh-jenkins-textarea',
                rows: 2, value: target.workspacePaths, placeholder: t('projectWorkspacePathsPlaceholder'),
                spellCheck: false, disabled, onChange: (event) => { patchTarget(id, 'workspacePaths', event.target.value); },
              }),
              h('p', { className: 'dsh-jenkins-hint' }, t('projectWorkspacePathsHint'))))),
          deleteConfirmation('target', id, titleForAria));
      }

      const header = h('header', { className: 'dsh-jenkins-header dsh-jenkins-settings-head' },
        h('div', { className: 'dsh-jenkins-heading' },
          h(JenkinsMark, { size: 42, className: 'dsh-jenkins-heading-mark' }),
          h('div', { className: 'dsh-jenkins-heading-copy' },
            h('h2', { className: 'dsh-jenkins-title' }, t('title')),
            h('p', { className: 'dsh-jenkins-subtitle' }, t('subtitle')))),
        saved !== null && !loading
          ? h('span', { className: `dsh-jenkins-save-state ${dirtyCount > 0 ? 'is-dirty' : 'is-clean'}` },
            h('i'), dirtyCount > 0 ? t('unsavedCount', { count: dirtyCount }) : t('allSaved'))
          : null);

      let content;
      if (loading && saved === null) {
        content = h('div', { className: 'dsh-jenkins-load-state', role: 'status' }, h('p', null, t('loading')));
      } else if (loadError !== null && saved === null) {
        content = h('div', { className: 'dsh-jenkins-load-state' },
          h('div', { className: 'dsh-jenkins-notice is-error', role: 'alert' }, `${t('loadFailed')}${loadError}`),
          h('button', {
            type: 'button', className: 'dsh-jenkins-btn is-outline', disabled: loading, onClick: () => { void loadSettings(); },
          }, t('retry')));
      } else {
        content = h('div', { className: 'dsh-jenkins-form' },
          renderNotice('global'),
          h('section', { className: 'dsh-jenkins-section', 'aria-labelledby': 'dsh-jenkins-connections-heading' },
            h('div', { className: 'dsh-jenkins-section-head' },
              h('h3', { id: 'dsh-jenkins-connections-heading', className: 'dsh-jenkins-section-title' },
                t('sectionConnections'), h('span', { className: 'dsh-jenkins-count' }, String(draft.connections.length))),
              h('button', {
                type: 'button', className: 'dsh-jenkins-icon-button is-add', title: t('addConnection'), 'aria-label': t('addConnection'),
                disabled, onClick: () => { addConnection(); },
              }, h(JkIcon, { name: 'plus', size: 18 }))),
            h('p', { className: 'dsh-jenkins-section-intro' }, t('connectionsIntro')),
            draft.connections.length === 0
              ? h('p', { className: 'dsh-jenkins-item-empty' }, t('noConnectionsYet'))
              : h('div', { className: 'dsh-jenkins-items' }, draft.connections.map((connection) => renderConnectionRow(connection)))),
          h('section', { className: 'dsh-jenkins-section dsh-jenkins-project-section', 'aria-labelledby': 'dsh-jenkins-projects-heading' },
            h('div', { className: 'dsh-jenkins-section-head' },
              h('h3', { id: 'dsh-jenkins-projects-heading', className: 'dsh-jenkins-section-title' },
                t('sectionProjects'), h('span', { className: 'dsh-jenkins-count' }, String(draft.targets.length))),
              h('button', {
                type: 'button', className: 'dsh-jenkins-icon-button is-add', title: t('addProject'), 'aria-label': t('addProject'),
                disabled, onClick: () => { addTarget(); },
              }, h(JkIcon, { name: 'plus', size: 18 }))),
            h('p', { className: 'dsh-jenkins-section-intro' }, t('projectsIntro')),
            draft.targets.length === 0
              ? h('p', { className: 'dsh-jenkins-item-empty' }, t('noProjectsYet'))
              : h('div', { className: 'dsh-jenkins-items' }, draft.targets.map((target) => renderTargetRow(target)))));
      }

      return h('div', { className: 'dsh-jenkins-settings' }, header, content);
    }

    const JENKINS_TAB_ID = 'dsh-jenkins-release/builds';
    const JENKINS_PACKAGE_NAME = JENKINS_TAB_ID.slice(0, -'/builds'.length);
    const JENKINS_TAB_KIND = 'dshJenkinsBuilds';
    const JENKINS_CHAT_KIND = 'dsh-jenkins-card';
    const JENKINS_CHAT_TOOLS = new Set(['jenkins_build', 'jenkins_release']);
    const ACTIVE_STATUSES = new Set(['QUEUED', 'RUNNING']);

    /*
     * One visible Chat row per Jenkins invocation, owned by DSH's Conversation
     * assembly. A PTC subcall starts at dispatch-start and settles at
     * dispatch; a model-direct call starts at tool/call and settles at
     * tool/result. The row exists before the result, so it can be the live card
     * rather than a child of the collapsible tool/program-call disclosure.
     */
    const JENKINS_CHAT_DEFINITION = {
      kind: JENKINS_CHAT_KIND,
      target: 'chat',
      match(event) {
        if (event.type === 'tool/call' || event.type === 'tool/ptc-dispatch-start' || event.type === 'tool/ptc-dispatch') {
          const data = event.data;
          if (!JENKINS_CHAT_TOOLS.has(data?.name)) return null;
          if (event.type === 'tool/call') {
            return typeof data.callId === 'string' && data.callId !== ''
              ? { id: data.callId, role: 'start' } : null;
          }
          if (typeof data.subCallId !== 'string' || data.subCallId === '') return null;
          return { id: data.subCallId, role: event.type === 'tool/ptc-dispatch-start' ? 'start' : 'update' };
        }
        if (event.type === 'tool/result') {
          const callId = event.data?.message?.source?.callId;
          if (typeof callId === 'string' && callId !== '') return { id: callId, role: 'update' };
        }
        return null;
      },
      start(_context, match) {
        const { event } = match;
        const data = event.data;
        if (event.type === 'tool/call') {
          return {
            callId: String(data.callId), toolName: data.name, startedAt: event.time,
            transport: 'direct', result: null,
          };
        }
        if (event.type === 'tool/ptc-dispatch-start') {
          return {
            callId: String(data.subCallId), toolName: data.name, startedAt: event.time,
            transport: 'ptc', result: null,
          };
        }
        throw new Error('Jenkins card requires a tool start event');
      },
      update(context, match) {
        const { event } = match;
        if (event.type === 'tool/ptc-dispatch') {
          if (event.data?.subCallId !== context.state.callId) return context.state;
          return {
            ...context.state,
            result: {
              content: Array.isArray(event.data.content) ? event.data.content : [],
              isError: event.data.isError === true,
            },
          };
        }
        if (event.type === 'tool/result') {
          const message = event.data?.message;
          if (message?.source?.callId !== context.state.callId) return context.state;
          return {
            ...context.state,
            result: {
              content: Array.isArray(message.content) ? message.content : [],
              isError: message.isError === true,
            },
          };
        }
        return context.state;
      },
      buildViewNode(context) {
        if (context.start === undefined || context.state === undefined) return null;
        return {
          key: context.key,
          kind: JENKINS_CHAT_KIND,
          id: context.id,
          target: 'chat',
          anchorSeq: context.start.event.seq,
          location: context.start.location,
          visibility: 'visible',
          groupTree: 'turn',
          data: context.state,
        };
      },
    };

    function createActivityStore(sessionId) {
      const EMPTY = {
        loaded: false,
        configured: false,
        target: null,
        targetSource: null,
        targets: [],
        targetRequired: false,
        targetDetached: false,
        targetInvalidated: false,
        targetMessage: null,
        connectionId: null,
        jobs: [],
        defaultJob: null,
        activeCount: 0,
        revision: 0,
        jobData: {},
        limits: { default: 20, max: 100, step: 20 },
        pollIntervalMs: 3000,
        localError: null,
      };
      const contextQuery = typeof sessionId === 'string' && sessionId !== ''
        ? `sessionId=${encodeURIComponent(sessionId)}`
        : '';
      function activityPath(extra = '') {
        const query = [contextQuery, extra].filter((part) => part !== '').join('&');
        return query === '' ? '/activity' : `/activity?${query}`;
      }
      let state = EMPTY;
      let timer = null;
      let polling = false;
      const listeners = new Set();
      const inFlight = new Map();

      function notify() {
        for (const listener of [...listeners]) {
          try { listener(); } catch { /* a listener must not break the shared store */ }
        }
      }

      function errorView(error) {
        return {
          code: error && typeof error.code === 'string' ? error.code : 'JENKINS_ACTIVITY_REQUEST_FAILED',
          message: error && typeof error.message === 'string' ? error.message : String(error),
        };
      }

      function mergeView(value) {
        if (value === null || typeof value !== 'object') return;
        const previous = state;
        const target = value.target !== null && typeof value.target === 'object' && typeof value.target.id === 'string'
          ? value.target : null;
        const targetChanged = (previous.target?.id ?? null) !== (target?.id ?? null);
        let jobData = previous.jobData;
        if (typeof value.job === 'string' && value.job !== '') {
          const baseJobData = targetChanged ? {} : jobData;
          jobData = {
            ...baseJobData,
            [value.job]: {
              active: Array.isArray(value.active) ? value.active : [],
              history: Array.isArray(value.history) ? value.history : [],
              hasMore: value.hasMore === true,
              sync: value.sync ?? null,
              jobUrl: typeof value.jobUrl === 'string' ? value.jobUrl : baseJobData[value.job]?.jobUrl ?? null,
            },
          };
        } else if (targetChanged) {
          jobData = {};
        }
        state = {
          ...previous,
          loaded: true,
          configured: value.configured === true,
          target,
          targetSource: typeof value.targetSource === 'string' ? value.targetSource : null,
          targets: Array.isArray(value.targets) ? value.targets : previous.targets,
          targetRequired: value.targetRequired === true,
          targetDetached: value.targetDetached === true || value.reason === 'JENKINS_TARGET_DETACHED',
          targetInvalidated: value.targetInvalidated === true || value.reason === 'JENKINS_TARGET_INVALIDATED',
          targetMessage: typeof value.message === 'string' ? value.message : null,
          connectionId: typeof value.connectionId === 'string' ? value.connectionId : null,
          jobs: Array.isArray(value.jobs) ? value.jobs : [],
          defaultJob: typeof value.defaultJob === 'string' ? value.defaultJob : null,
          activeCount: Number.isFinite(value.activeCount) ? value.activeCount : 0,
          revision: Number.isFinite(value.revision) ? value.revision : 0,
          jobData,
          limits: value.limits && typeof value.limits === 'object' ? value.limits : previous.limits,
          pollIntervalMs: Number.isFinite(value.pollIntervalMs) ? value.pollIntervalMs : previous.pollIntervalMs,
          localError: null,
        };
        notify();
      }

      function noteRequestError(job, error) {
        if (typeof job === 'string' && job !== '') {
          const previous = state.jobData[job];
          const current = previous ?? { active: [], history: [], hasMore: false, sync: null, jobUrl: null };
          const sync = {
            ok: false,
            attemptedAt: Date.now(),
            lastSuccessAt: current.sync?.lastSuccessAt ?? null,
            error: errorView(error),
          };
          state = {
            ...state,
            loaded: true,
            jobData: { ...state.jobData, [job]: { ...current, sync } },
            localError: null,
          };
        } else {
          state = { ...state, loaded: true, localError: errorView(error) };
        }
        notify();
      }

      async function pollLocal() {
        if (polling) return;
        polling = true;
        try {
          mergeView(await apiRequest(activityPath()));
        } catch (error) {
          state = { ...state, loaded: true, localError: errorView(error) };
          notify();
        } finally {
          polling = false;
        }
      }

      async function load(job, limit) {
        try {
          const value = await apiRequest(activityPath(`job=${encodeURIComponent(job)}&limit=${limit}`));
          mergeView(value);
          return value;
        } catch (error) {
          noteRequestError(null, error);
          throw error;
        }
      }

      async function refreshJob(job, limit) {
        const key = `${job}\u0000${limit}`;
        if (inFlight.has(key)) return inFlight.get(key);
        const request = (async () => {
          try {
            const value = await apiRequest('/activity/refresh', {
              method: 'POST', body: JSON.stringify({ job, limit, ...(sessionId ? { sessionId } : {}) }),
            });
            mergeView(value);
            return value;
          } catch (error) {
            noteRequestError(job, error);
            throw error;
          } finally {
            inFlight.delete(key);
          }
        })();
        inFlight.set(key, request);
        return request;
      }

      function start() {
        if (timer !== null) return;
        void pollLocal();
        timer = setInterval(() => {
          if (document.visibilityState !== 'hidden') void pollLocal();
        }, 4000);
      }

      function stop() {
        if (timer !== null) clearInterval(timer);
        timer = null;
      }

      async function setTarget(targetId) {
        try {
          await apiRequest('/session-target', {
            method: 'POST', body: JSON.stringify({ sessionId, targetId }),
          });
          await pollLocal();
        } catch (error) {
          state = { ...state, localError: errorView(error) };
          notify();
          throw error;
        }
      }

      async function bindTarget(targetId) {
        await setTarget(targetId);
      }

      async function unbindTarget() {
        await setTarget(null);
      }

      return {
        getSnapshot: () => state,
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        start, stop, pollLocal, load, refreshJob, bindTarget, unbindTarget,
      };
    }

    function normalizeTarget(raw) {
      if (raw === null || typeof raw !== 'object') return null;
      const job = typeof raw.job === 'string' ? raw.job.trim() : '';
      if (job === '') return null;
      const number = Number.isSafeInteger(raw.number) && raw.number > 0 ? raw.number : null;
      const queueId = Number.isSafeInteger(raw.queueId) && raw.queueId > 0 ? raw.queueId : null;
      if (number === null && queueId === null) return null;
      const targetId = typeof raw.targetId === 'string' && raw.targetId !== '' ? raw.targetId : null;
      return {
        job,
        ...(number === null ? {} : { number }),
        ...(queueId === null ? {} : { queueId }),
        ...(targetId === null ? {} : { targetId }),
      };
    }

    function targetKey(target) {
      if (target === null) return '';
      return `${target.targetId ?? ''}\u0000${target.job}\u0000${target.number ?? ''}\u0000${target.queueId ?? ''}`;
    }

    function buildTarget(record) {
      return normalizeTarget({ job: record.job, number: record.number, queueId: record.queueId, targetId: record.targetId });
    }

    function createFocusStore() {
      let snapshot = null;
      let serial = 0;
      const listeners = new Set();
      function notify() {
        for (const listener of [...listeners]) {
          try { listener(); } catch { /* ignore */ }
        }
      }
      return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        request(sessionId, rawTarget) {
          const target = normalizeTarget(rawTarget);
          if (target === null) return;
          serial += 1;
          snapshot = { id: serial, sessionId, target };
          notify();
        },
        clear(id) {
          if (snapshot === null || snapshot.id !== id) return;
          snapshot = null;
          notify();
        },
      };
    }

    function useStore(store) {
      return React.useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
    }

    function useNow(enabled, interval = 1000) {
      const [now, setNow] = React.useState(() => Date.now());
      React.useEffect(() => {
        if (!enabled) return undefined;
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), interval);
        return () => { clearInterval(timer); };
      }, [enabled, interval]);
      return now;
    }

    function padTwo(value) {
      return String(value).padStart(2, '0');
    }

    function formatClock(timestamp) {
      if (!Number.isFinite(timestamp)) return '';
      const date = new Date(timestamp);
      return `${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`;
    }

    function formatDateTime(timestamp) {
      if (!Number.isFinite(timestamp)) return '';
      const date = new Date(timestamp);
      return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())} ${formatClock(timestamp)}:${padTwo(date.getSeconds())}`;
    }

    function formatDuration(ms, t) {
      if (!Number.isFinite(ms) || ms < 0) return t('uiTimeUnavailable');
      const total = Math.floor(ms / 1000);
      const hours = Math.floor(total / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      return hours > 0
        ? t('uiDurationHours', { hours, minutes, seconds })
        : t('uiDurationMinutes', { minutes, seconds });
    }

    function readableUrl(href) {
      try { return decodeURI(href); } catch { return href; }
    }

    function hostOfUrl(href) {
      try { return new URL(href).host; } catch { return ''; }
    }

    function statusClass(status) {
      return ({
        SUCCESS: 'is-success', FAILURE: 'is-failure', UNSTABLE: 'is-unstable',
        ABORTED: 'is-aborted', NOT_BUILT: 'is-aborted', CANCELLED: 'is-aborted', UNKNOWN: 'is-unknown',
        RUNNING: 'is-running', QUEUED: 'is-queued',
      })[status] ?? 'is-unknown';
    }

    const STATUS_COPY = {
      SUCCESS: 'uiStatusSuccess', FAILURE: 'uiStatusFailure', UNSTABLE: 'uiStatusUnstable',
      ABORTED: 'uiStatusAborted', NOT_BUILT: 'uiStatusNotBuilt', CANCELLED: 'uiStatusCancelled',
      RUNNING: 'uiStatusRunning', QUEUED: 'uiStatusQueued', UNKNOWN: 'uiStatusUnknown', TIMEOUT: 'uiStatusTimeout',
    };

    function statusLabel(status, t) {
      return t(STATUS_COPY[status] ?? 'uiStatusUnknown');
    }

    const SOURCE_COPY = {
      build: 'uiSourceBuild', releaseSingle: 'uiSourceReleaseSingle', releaseBuild: 'uiSourceReleaseBuild',
      releaseDeploy: 'uiSourceReleaseDeploy', manual: 'uiSourceManual', other: 'uiSourceOther', unknown: 'uiSourceUnknown',
    };
    const SOURCE_STAGE_COPY = {
      releaseSingle: 'uiModeSingle', releaseBuild: 'uiStageBuild', releaseDeploy: 'uiStageDeploy',
    };

    function sourceText(code, t) {
      const label = t(SOURCE_COPY[code] ?? 'uiSourceUnknown');
      return code === 'manual' || code === 'other' || code === 'unknown' ? label : `[${label}]`;
    }

    function isDshSource(code) {
      return Object.hasOwn(SOURCE_STAGE_COPY, code) || code === 'build';
    }

    function externalHref(record) {
      return typeof record.url === 'string' && record.url !== '' ? record.url
        : typeof record.queueUrl === 'string' && record.queueUrl !== '' ? record.queueUrl : null;
    }

    async function copyText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        return;
      }
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if (!ok) throw new Error('COPY_FAILED');
    }

    const JK_ICONS = {
      check: [['path', { d: 'm20 6-11 11-5-5' }]],
      close: [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
      alert: [['path', { d: 'M10.3 3.7 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z' }], ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
      ban: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'm5.7 5.7 12.6 12.6' }]],
      external: [['path', { d: 'M15 3h6v6' }], ['path', { d: 'M10 14 21 3' }], ['path', { d: 'M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5' }]],
      chevronRight: [['path', { d: 'm9 18 6-6-6-6' }]],
      chevronDown: [['path', { d: 'm6 9 6 6 6-6' }]],
      arrowLeft: [['path', { d: 'M19 12H5' }], ['path', { d: 'm12 19-7-7 7-7' }]],
      refresh: [['path', { d: 'M21 12a9 9 0 1 1-2.64-6.36' }], ['path', { d: 'M21 3v6h-6' }]],
      plus: [['path', { d: 'M12 5v14' }], ['path', { d: 'M5 12h14' }]],
      panel: [['rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }], ['path', { d: 'M15 4v16' }]],
      activity: [['path', { d: 'M22 12h-4l-3 8L9 4l-3 8H2' }]],
      more: [['circle', { cx: 5, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 12, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }], ['circle', { cx: 19, cy: 12, r: 1.25, fill: 'currentColor', stroke: 'none' }]],
      branch: [['path', { d: 'M6 3v12' }], ['circle', { cx: 18, cy: 6, r: 3 }], ['circle', { cx: 6, cy: 18, r: 3 }], ['path', { d: 'M18 9a9 9 0 0 1-9 9' }]],
      copy: [['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }], ['path', { d: 'M5 15V5a2 2 0 0 1 2-2h10' }]],
      clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3 2' }]],
      help: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 3.2' }], ['path', { d: 'M12 17h.01' }]],
      save: [['path', { d: 'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z' }], ['path', { d: 'M17 21v-8H7v8' }], ['path', { d: 'M7 3v5h8' }]],
      unlink: [['path', { d: 'M9 17H7A5 5 0 0 1 7 7h2' }], ['path', { d: 'M15 7h2a5 5 0 0 1 4.3 7.5' }], ['path', { d: 'M8 12h8' }], ['path', { d: 'M3 3l18 18' }]],
      trash: [['path', { d: 'M3 6h18' }], ['path', { d: 'M8 6V4h8v2' }], ['path', { d: 'm19 6-1 14H6L5 6' }], ['path', { d: 'M10 11v5' }], ['path', { d: 'M14 11v5' }]],
      plug: [['path', { d: 'M12 22v-5' }], ['path', { d: 'M9 8V2' }], ['path', { d: 'M15 8V2' }], ['path', { d: 'M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z' }]],
      server: [['rect', { x: 3, y: 4, width: 18, height: 7, rx: 2 }], ['rect', { x: 3, y: 13, width: 18, height: 7, rx: 2 }], ['path', { d: 'M7 7.5h.01' }], ['path', { d: 'M7 16.5h.01' }], ['path', { d: 'M11 7.5h6' }], ['path', { d: 'M11 16.5h6' }]],
      sliders: [['path', { d: 'M4 21v-7' }], ['path', { d: 'M4 10V3' }], ['path', { d: 'M12 21v-9' }], ['path', { d: 'M12 8V3' }], ['path', { d: 'M20 21v-5' }], ['path', { d: 'M20 12V3' }], ['path', { d: 'M1 14h6' }], ['path', { d: 'M9 8h6' }], ['path', { d: 'M17 16h6' }]],
    };

    function JkIcon(props) {
      const parts = JK_ICONS[props.name] ?? [];
      return h('svg', {
        className: props.className ? `icon ${props.className}` : 'icon',
        width: props.size ?? 16, height: props.size ?? 16, viewBox: '0 0 24 24',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.85,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, parts.map(([tag, attributes], index) => h(tag, { key: index, ...attributes })));
    }

    function JkSpinner(props) {
      const size = props.size ?? 16;
      return h('svg', {
        className: 'dsh-jk-spin', width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true,
      },
      h('circle', { cx: 12, cy: 12, r: 8.5, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.2, strokeWidth: 2.4 }),
      h('path', { d: 'M12 3.5a8.5 8.5 0 0 1 8.5 8.5', fill: 'none', stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' }));
    }

    // Final coral "LAP" mark. Keep the geometry in sync with icon.svg; the compact
    // cut for ≤20px slots mirrors the designer's small-size variant.
    const LAP_MARK = {
      standard: [
        { fill: '#6680A4', d: 'M15.4 30.93L15.4 30.93A1.8 1.8 0 0 1 13.86 32.95L10.7 33.36A4.97 4.97 0 0 1 5.13 29.09L2.98 12.8A7 7 0 0 1 9.01 4.94L15.8 4.05A1 1 0 0 1 16.92 4.91L16.92 4.91A1 1 0 0 1 16.06 6.03L14.47 6.24A0.7 0.7 0 0 0 13.87 7.02L14.29 10.2A1.4 1.4 0 0 1 13.08 11.77L12.36 11.86A2.12 2.12 0 0 0 10.54 14.24L11.69 23.05A2.8 2.8 0 0 0 14.84 25.46L16.97 25.18A1 1 0 0 1 18.09 26.03L18.13 26.33A0.7 0.7 0 0 1 17.53 27.12L16.24 27.29A1.3 1.3 0 0 0 15.12 28.75Z' },
        { fill: '#E95546', d: 'M20.3 5.27L20.3 5.27A1.8 1.8 0 0 1 21.85 3.25L25.15 2.82A5.11 5.11 0 0 1 30.89 7.22L32.19 17.07A1 1 0 0 1 31.33 18.19L31.33 18.19A1 1 0 0 1 30.21 17.33L30 15.74A0.7 0.7 0 0 0 29.21 15.14L26.04 15.56A1.4 1.4 0 0 1 24.47 14.35L24.3 13.03A2.72 2.72 0 0 0 21.24 10.69L18.73 11.02A1 1 0 0 1 17.61 10.16L17.57 9.87A0.7 0.7 0 0 1 18.18 9.08L19.47 8.91A1.3 1.3 0 0 0 20.58 7.45Z' },
        { fill: '#6680A4', d: 'M30.97 21.57L30.97 21.57A1.8 1.8 0 0 1 32.99 23.12L33.34 25.83A4.52 4.52 0 0 1 29.45 30.89L19.9 32.15A1 1 0 0 1 18.78 31.29L18.78 31.29A1 1 0 0 1 19.64 30.17L21.23 29.96A0.7 0.7 0 0 0 21.83 29.17L21.41 26A1.4 1.4 0 0 1 22.62 24.43L23.49 24.32A2.27 2.27 0 0 0 25.45 21.77L25.21 20A1 1 0 0 1 26.07 18.88L26.37 18.84A0.7 0.7 0 0 1 27.16 19.45L27.33 20.74A1.3 1.3 0 0 0 28.78 21.85Z' },
      ],
      compact: [
        { fill: '#6680A4', d: 'M15.31 30.94L15.31 30.94A1.8 1.8 0 0 1 13.76 32.96L10.65 33.37A4.92 4.92 0 0 1 5.13 29.14L2.98 12.8A7 7 0 0 1 9.01 4.94L15.95 4.03A0.85 0.85 0 0 1 16.9 4.76L16.9 4.76A0.85 0.85 0 0 1 16.17 5.71L15.13 5.85A0.7 0.7 0 0 0 14.53 6.64L14.98 10.11A1.4 1.4 0 0 1 13.78 11.68L12.71 11.82A2.47 2.47 0 0 0 10.58 14.59L11.72 23.27A2.57 2.57 0 0 0 14.61 25.49L16.32 25.26A0.85 0.85 0 0 1 17.28 25.99L17.3 26.14A0.7 0.7 0 0 1 16.69 26.93L16.1 27A1.3 1.3 0 0 0 14.98 28.46Z' },
        { fill: '#E95546', d: 'M20.89 5.19L20.89 5.19A1.8 1.8 0 0 1 22.44 3.17L25.45 2.78A4.82 4.82 0 0 1 30.85 6.92L32.13 16.62A0.85 0.85 0 0 1 31.4 17.58L31.4 17.58A0.85 0.85 0 0 1 30.45 16.85L30.31 15.8A0.7 0.7 0 0 0 29.52 15.2L26.05 15.66A1.4 1.4 0 0 1 24.48 14.45L24.26 12.79A2.47 2.47 0 0 0 21.49 10.66L19.87 10.87A0.85 0.85 0 0 1 18.92 10.14L18.9 9.99A0.7 0.7 0 0 1 19.5 9.21L20.1 9.13A1.3 1.3 0 0 0 21.22 7.67Z' },
        { fill: '#6680A4', d: 'M30.97 21.57L30.97 21.57A1.8 1.8 0 0 1 32.99 23.12L33.34 25.83A4.52 4.52 0 0 1 29.45 30.89L20.25 32.11A0.85 0.85 0 0 1 19.3 31.38L19.3 31.37A0.85 0.85 0 0 1 20.03 30.42L21.07 30.28A0.7 0.7 0 0 0 21.67 29.5L21.21 26.03A1.4 1.4 0 0 1 22.42 24.46L23.59 24.3A2.17 2.17 0 0 0 25.46 21.87L25.28 20.55A0.85 0.85 0 0 1 26.01 19.6L26.17 19.58A0.7 0.7 0 0 1 26.95 20.18L27.03 20.78A1.3 1.3 0 0 0 28.48 21.89Z' },
      ],
    };

    function JenkinsMark(props) {
      const size = props.size ?? 20;
      const compact = props.compact ?? size <= 20;
      const paths = compact ? LAP_MARK.compact : LAP_MARK.standard;
      return h('svg', {
        className: props.className ? `dsh-jk-mark ${props.className}` : 'dsh-jk-mark',
        width: size, height: size, viewBox: '0 0 36 36', 'aria-hidden': true,
        'data-mark': compact ? 'lap-compact' : 'lap',
      }, paths.map((path, index) => h('path', { key: index, fill: path.fill, d: path.d })));
    }

    function JenkinsTabTitle(props) {
      return h(React.Fragment, null,
        h(JenkinsMark, { size: 16, className: 'dsh-jk-tab-mark' }),
        props.t('uiTabTitle'));
    }

    function JenkinsSettingsIcon(props) {
      return h(JenkinsMark, { size: props.size ?? 16 });
    }

    function SourceChip(props) {
      const code = props.code ?? 'unknown';
      return h('span', {
        className: `dsh-jk-source-chip${isDshSource(code) ? '' : ' is-neutral'}`,
      }, sourceText(code, props.t));
    }

    function StagePill(props) {
      const key = SOURCE_STAGE_COPY[props.code];
      if (key === undefined) return null;
      return h('span', { className: 'dsh-jk-neutral-pill' }, props.t(key));
    }

    function JkStatusOrb(props) {
      const { record, big = false } = props;
      const className = `dsh-jk-orb ${statusClass(record.status)}${big ? ' dsh-jk-hero-orb' : ''}`;
      if (record.status === 'RUNNING') {
        return h('span', { className }, h(JkSpinner, { size: big ? 28 : 22 }));
      }
      if (record.status === 'QUEUED') {
        return h('span', { className }, h(JkIcon, { name: 'clock', size: big ? 20 : 13 }));
      }
      const iconName = record.status === 'SUCCESS' ? 'check'
        : record.status === 'FAILURE' ? 'close'
          : record.status === 'UNSTABLE' ? 'alert'
            : record.status === 'UNKNOWN' ? 'help' : 'ban';
      return h('span', { className }, h(JkIcon, { name: iconName, size: big ? 21 : 13 }));
    }

    function JenkinsHeaderEntry(props) {
      const { t, activity, openJenkins, openPluginSettings } = props;
      const snapshot = useStore(activity);
      const active = Number.isFinite(snapshot.activeCount) ? snapshot.activeCount : 0;
      const targets = Array.isArray(snapshot.targets) ? snapshot.targets : [];
      const target = snapshot.target;
      const targetInvalidated = target === null && snapshot.targetInvalidated === true;
      const [menuOpen, setMenuOpen] = React.useState(false);
      const [confirmUnbind, setConfirmUnbind] = React.useState(false);
      const [pending, setPending] = React.useState(null);
      const [actionError, setActionError] = React.useState(null);
      const rootRef = React.useRef(null);
      const triggerRef = React.useRef(null);
      const menuRef = React.useRef(null);
      const confirmCancelRef = React.useRef(null);
      const activeLabel = active > 99 ? '99+' : String(active);
      const badge = active > 0 ? h('i', { className: 'dsh-jk-count', 'aria-hidden': true }, activeLabel) : null;
      const brandTooltipId = 'dsh-jk-brand-tooltip';
      const quickMenuId = 'dsh-jk-quick-menu';
      const triggerAria = target === null
        ? t(targetInvalidated ? 'uiTargetInvalidatedAria' : 'uiTargetUnbound')
        : t('uiTargetQuickEntryAria');

      React.useEffect(() => {
        if (!menuOpen) return undefined;
        const menu = menuRef.current;
        if (menu === null) return undefined;
        const initial = target !== null
          ? menu.querySelector('.dsh-jk-quick-action') ?? menu.querySelector('.dsh-jk-menu-item.is-selected') ?? menu.querySelector('.dsh-jk-menu-item:not(:disabled)')
          : menu.querySelector('.dsh-jk-menu-item.is-selected') ?? menu.querySelector('.dsh-jk-menu-item:not(:disabled)') ?? menu.querySelector('.dsh-jk-inline-settings');
        if (initial !== null && typeof initial.focus === 'function') initial.focus();
        return undefined;
      }, [menuOpen]);

      React.useEffect(() => {
        if (confirmUnbind && confirmCancelRef.current !== null) confirmCancelRef.current.focus();
      }, [confirmUnbind]);

      React.useEffect(() => {
        if (!menuOpen) return undefined;
        function handlePointerDown(event) {
          if (rootRef.current !== null && !rootRef.current.contains(event.target)) {
            setMenuOpen(false);
            setConfirmUnbind(false);
          }
        }
        function handleKeyDown(event) {
          if (event.key !== 'Escape' || pending !== null) return;
          if (confirmUnbind) {
            setConfirmUnbind(false);
            return;
          }
          setMenuOpen(false);
          if (triggerRef.current !== null) triggerRef.current.focus();
        }
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
          document.removeEventListener('mousedown', handlePointerDown);
          document.removeEventListener('keydown', handleKeyDown);
        };
      }, [menuOpen, confirmUnbind, pending]);

      function focusTrigger() {
        if (triggerRef.current !== null) triggerRef.current.focus();
      }

      function closeMenu(refocus = false) {
        setMenuOpen(false);
        setConfirmUnbind(false);
        setActionError(null);
        if (refocus) focusTrigger();
      }

      function toggleMenu() {
        if (pending !== null) return;
        setActionError(null);
        setConfirmUnbind(false);
        setMenuOpen((previous) => !previous);
      }

      async function chooseTarget(targetId) {
        if (pending !== null) return;
        if (target !== null && target.id === targetId) {
          closeMenu(true);
          return;
        }
        setPending(targetId);
        setActionError(null);
        try {
          await activity.bindTarget(targetId);
          closeMenu(true);
        } catch (error) {
          setActionError(t('uiTargetBindingFailed') + friendlyError(error, t));
        } finally {
          setPending(null);
        }
      }

      async function unbindCurrent() {
        if (pending !== null) return;
        setPending('unbind');
        setActionError(null);
        try {
          await activity.unbindTarget();
          closeMenu(true);
        } catch (error) {
          setActionError(error && typeof error.message === 'string' ? error.message : String(error));
        } finally {
          setPending(null);
        }
      }

      function openPanel() {
        if (pending !== null) return;
        closeMenu(false);
        openJenkins(null);
      }

      const trigger = h('button', {
        ref: triggerRef, type: 'button',
        className: `dsh-jk-brand-button${target === null ? ' is-unbound' : ''}${menuOpen ? ' is-open' : ''}`,
        'aria-label': triggerAria, 'aria-haspopup': 'menu', 'aria-expanded': menuOpen,
        'aria-describedby': brandTooltipId, 'aria-controls': menuOpen ? quickMenuId : undefined,
        disabled: pending !== null, onClick: toggleMenu,
      },
      h(JenkinsMark, { size: 20 }),
      target === null
        ? (targetInvalidated ? h('i', { className: 'dsh-jk-notice-dot', 'aria-hidden': true }) : null)
        : badge,
      h('span', { id: brandTooltipId, role: 'tooltip', className: 'dsh-jk-brand-tooltip' },
        h('span', { className: 'dsh-jk-brand-tooltip-title' }, triggerAria),
        target === null
          ? h('span', { className: 'dsh-jk-brand-tooltip-meta' },
              t(targetInvalidated ? 'uiTargetTooltipInvalidated' : 'uiTargetTooltipUnbound'))
          : h('span', { className: 'dsh-jk-brand-tooltip-meta' }, t('uiTargetTooltipProject', { name: target.name })),
        target !== null && active > 0 ? h('span', { className: 'dsh-jk-brand-tooltip-status' },
          h('i', { 'aria-hidden': true }),
          t('uiTargetBuildActiveStatus', { count: activeLabel })) : null));

      const bindingNotice = targetInvalidated
        ? h('div', { className: 'dsh-jk-binding-notice', role: 'status' }, t('uiTargetInvalidatedNotice'))
        : null;

      let menu = null;
      if (menuOpen) {
        const quickAction = target === null ? null : h('button', {
          type: 'button', role: 'menuitem', className: 'dsh-jk-quick-action', disabled: pending !== null,
          onClick: openPanel,
        },
        h('span', { className: 'dsh-jk-quick-action-icon', 'aria-hidden': true }, h(JkIcon, { name: 'activity', size: 16 })),
        h('span', { className: 'dsh-jk-quick-action-copy' },
          h('span', { className: 'dsh-jk-quick-action-title' }, t('uiTargetOpenAria')),
          h('span', { className: 'dsh-jk-quick-action-meta' },
            active > 0 ? `${target.name} · ${t('uiTargetBuildActiveStatus', { count: activeLabel })}` : target.name)),
        h('span', { className: 'dsh-jk-quick-action-key', 'aria-hidden': true }, '↵'));
        const configuredTargetCount = targets.filter((item) => item.configured === true).length;
        const items = targets.map((item) => {
          const selected = target !== null && target.id === item.id;
          const selectable = item.configured === true;
          const metaParts = [];
          if (typeof item.connectionName === 'string' && item.connectionName.trim() !== '') metaParts.push(item.connectionName.trim());
          if (typeof item.buildJob === 'string' && item.buildJob.trim() !== '') metaParts.push(item.buildJob.trim());
          if (!selectable) metaParts.push(t('uiTargetMenuNoMeta'));
          const meta = metaParts.join(' · ');
          return h('button', {
            key: item.id, type: 'button', role: 'menuitemradio', 'aria-checked': selected,
            className: `dsh-jk-menu-item${selected ? ' is-selected' : ''}`, disabled: pending !== null || !selectable,
            onClick: () => { void chooseTarget(item.id); },
          },
          h('span', { className: 'dsh-jk-menu-copy' },
            h('span', { className: 'dsh-jk-menu-name', title: item.name }, item.name),
            meta === '' ? null : h('span', { className: 'dsh-jk-menu-meta', title: meta }, meta)),
          selected ? h('span', { className: 'dsh-jk-menu-check', 'aria-hidden': true }, h(JkIcon, { name: 'check', size: 13 })) : null);
        });
        const footer = target === null ? null : h('div', { className: 'dsh-jk-menu-foot' },
          h('button', {
            type: 'button', className: 'dsh-jk-unlink-button', disabled: pending !== null,
            onClick: () => { setActionError(null); setConfirmUnbind(true); },
          },
          h('span', { className: 'dsh-jk-unlink-icon' }, h(JkIcon, { name: 'unlink', size: 15 })),
          h('span', { className: 'dsh-jk-unlink-copy' },
            h('span', { className: 'dsh-jk-unlink-title' }, t('uiTargetUnlinkTitle')),
            h('span', { className: 'dsh-jk-unlink-note' }, t('uiTargetUnlinkNote')))));
        const confirmation = confirmUnbind ? h('div', {
          className: 'dsh-jk-unbind-confirm', role: 'alertdialog', 'aria-labelledby': 'dsh-jk-unbind-title',
          'aria-describedby': 'dsh-jk-unbind-copy',
        },
        h('div', { id: 'dsh-jk-unbind-title', className: 'dsh-jk-unbind-title' }, t('uiTargetUnbindTitle')),
        h('p', { id: 'dsh-jk-unbind-copy', className: 'dsh-jk-unbind-copy' }, t('uiTargetUnbindBody')),
        h('div', { className: 'dsh-jk-unbind-actions' },
          h('button', {
            ref: confirmCancelRef, type: 'button', className: 'dsh-jk-unbind-btn', disabled: pending !== null,
            onClick: () => { setConfirmUnbind(false); },
          }, t('cancel')),
          h('button', {
            type: 'button', className: 'dsh-jk-unbind-btn is-danger', disabled: pending !== null,
            onClick: () => { void unbindCurrent(); },
          }, pending === 'unbind' ? h(JkSpinner, { size: 13 }) : h(JkIcon, { name: 'unlink', size: 14 }),
          h('span', null, pending === 'unbind' ? t('uiTargetUnlinking') : t('uiTargetUnbindConfirm'))))) : null;
        menu = h('div', {
          ref: menuRef, id: quickMenuId, className: 'dsh-jk-project-menu', role: 'menu', 'aria-label': triggerAria,
        },
        quickAction,
        h('div', { className: 'dsh-jk-menu-head' },
          h('span', { className: 'dsh-jk-menu-title' },
            target === null
              ? t(targetInvalidated ? 'uiTargetMenuReselectTitle' : 'uiTargetMenuTitle')
              : t('uiTargetMenuSwitchTitle')),
          h('span', { className: 'dsh-jk-menu-context' }, t('uiTargetMenuContext'))),
        actionError === null ? null : h('div', { className: 'dsh-jk-menu-error', role: 'alert' }, actionError),
        bindingNotice,
        configuredTargetCount === 0
          ? h('div', { className: 'dsh-jk-menu-empty-inline' },
            h('span', null, t('uiSetupInlineLead')),
            h('button', {
              type: 'button', role: 'menuitem', className: 'dsh-jk-inline-settings',
              'aria-label': t('uiConfigureJenkinsAria'),
              onClick: () => { closeMenu(false); openPluginSettings?.(); },
            }, h(JkIcon, { name: 'sliders', size: 13 }), h('span', null, t('uiSetupInlineAction')),
            h(JkIcon, { name: 'chevronRight', size: 12, className: 'dsh-jk-inline-arrow' })),
            h('span', null, t('uiSetupInlineAfter')))
          : h('div', { className: 'dsh-jk-menu-list' }, items),
        confirmation === null ? footer : null,
        confirmation);
      }

      return h('div', {
        ref: rootRef, className: `dsh-jk-header-entry${menuOpen ? ' is-menu-open' : ''}`,
      },
      trigger,
      menu);
    }

    function BuildRow(props) {
      const { record, t, now, selected, onOpen } = props;
      const target = buildTarget(record);
      const href = externalHref(record);
      const identifier = record.number !== null ? `#${record.number}` : `Q#${record.queueId ?? ''}`;
      const active = ACTIVE_STATUSES.has(record.status);
      const running = record.status === 'RUNNING';
      const queued = record.status === 'QUEUED';
      const sourceCode = record.source?.code ?? 'unknown';
      const duration = formatDuration(record.duration ?? 0, t);
      const time = formatClock(record.timestamp ?? record.updatedAt);
      let subChildren;
      if (running) {
        const started = record.timestamp ?? record.updatedAt ?? now;
        subChildren = [h('span', { key: 'elapsed' }, t('uiRunningFor', {
          duration: formatDuration(Math.max(0, now - started), t),
        }))];
      } else if (queued) {
        const waitingSince = record.queuedAt ?? record.updatedAt ?? now;
        subChildren = [h('span', { key: 'waiting' }, t('uiWaitingFor', {
          duration: formatDuration(Math.max(0, now - waitingSince), t),
        }))];
      } else {
        subChildren = [
          h('span', { className: 'dsh-jk-duration', key: 'duration' }, duration),
          h('span', { className: 'dsh-jk-meta-dot', key: 'dot' }),
          h('span', { key: 'time' }, time),
        ];
      }
      return h('div', {
        className: `dsh-jk-build${selected ? ' is-selected' : ''}${active ? ' is-running' : ''}`,
      },
      h('button', {
        type: 'button', className: 'dsh-jk-build-hit',
        'aria-label': record.number !== null
          ? t('uiOpenBuild', { number: record.number })
          : t('uiOpenQueue', { queueId: record.queueId ?? '' }),
        onClick: () => onOpen(target),
      }),
      h(JkStatusOrb, { record }),
      h('div', { className: 'dsh-jk-build-main' },
        h('div', { className: 'dsh-jk-build-line' },
          h('span', { className: 'dsh-jk-build-number' }, identifier),
          h('span', { className: `dsh-jk-result ${statusClass(record.status)}` }, statusLabel(record.status, t)),
          h(SourceChip, { code: sourceCode, t }),
        ),
        h('div', { className: 'dsh-jk-build-sub' }, subChildren),
        running ? h('div', { className: 'dsh-jk-build-progress', 'aria-hidden': true }) : null,
      ),
      h('div', { className: 'dsh-jk-row-actions' },
        href === null ? null : h('a', {
          className: 'dsh-jk-row-link', href, target: '_blank', rel: 'noopener noreferrer',
          title: t('uiOpenInJenkinsAria'), 'aria-label': t('uiOpenInJenkinsAria'),
        }, h(JkIcon, { name: 'external', size: 14 })),
        h('span', { className: 'dsh-jk-row-chevron' }, h(JkIcon, { name: 'chevronRight', size: 15 })),
      ));
    }

    function findActiveToolRecord(toolName, snapshot, callId) {
      const allowed = toolName === 'jenkins_build'
        ? new Set(['build'])
        : new Set(['releaseSingle', 'releaseBuild', 'releaseDeploy']);
      const candidates = [];
      for (const data of Object.values(snapshot.jobData)) {
        for (const record of data.active ?? []) {
          if (record.source?.local !== true || !allowed.has(record.source.code)) continue;
          if (!ACTIVE_STATUSES.has(record.status)) continue;
          candidates.push(record);
        }
      }
      if (candidates.length === 0) return null;
      if (typeof callId === 'string' && callId !== '') {
        const linked = candidates.filter((record) => record.source?.callId === callId);
        if (linked.length > 0) {
          return linked.reduce((best, record) => record.updatedAt > best.updatedAt ? record : best);
        }
        // New local records always carry their call id. If another invocation's
        // card is present but ours is not written yet, keep our generic starting
        // state rather than borrowing the other invocation's build.
        if (candidates.some((record) => typeof record.source?.callId === 'string')) return null;
      }
      return candidates.reduce((best, record) => record.updatedAt > best.updatedAt ? record : best);
    }

    function toolBlockText(block, phase) {
      if (phase !== 'result' || block === null || typeof block !== 'object' || !Array.isArray(block.content)) return '';
      return block.content
        .filter((part) => part !== null && typeof part === 'object' && part.type === 'text' && typeof part.text === 'string')
        .map((part) => part.text)
        .join('\n')
        .trim();
    }

    function ToolDetailsToggle(props) {
      return h('button', {
        type: 'button', className: 'dsh-jk-link-subtle', 'aria-expanded': props.expanded,
        onClick: props.onToggle,
      },
      h('span', null, props.expanded ? props.t('uiToolDetailsHide') : props.t('uiToolDetailsShow')),
      h(JkIcon, { name: 'chevronDown', size: 14 }));
    }

    function JenkinsToolCard(props) {
      const { toolName, block, phase, t, activity, openJenkins, callId, startedAt } = props;
      const [expanded, setExpanded] = React.useState(false);
      const live = phase !== 'result';
      const snapshot = useStore(activity);
      const activeRecord = live ? findActiveToolRecord(toolName, snapshot, callId) : null;
      const now = useNow(live, 1000);
      const rawText = toolBlockText(block, phase);
      const parsed = React.useMemo(() => {
        if (rawText === '') return null;
        try {
          const value = JSON.parse(rawText);
          return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : null;
        } catch {
          return null;
        }
      }, [rawText]);

      React.useEffect(() => {
        if (!live) return undefined;
        void activity.pollLocal();
        const timer = setInterval(() => { void activity.pollLocal(); }, 1500);
        return () => { clearInterval(timer); };
      }, [live, activity, toolName]);

      if (live) {
        const title = toolName === 'jenkins_release' ? t('uiToolReleaseRunning') : t('uiToolBuildRunning');
        if (activeRecord !== null) {
          const target = buildTarget(activeRecord);
          const identifier = activeRecord.number !== null ? `#${activeRecord.number}` : `Q#${activeRecord.queueId ?? ''}`;
          const started = activeRecord.timestamp ?? activeRecord.queuedAt ?? activeRecord.updatedAt ?? now;
          const running = activeRecord.status === 'RUNNING';
          const elapsedKey = running ? 'uiRunningFor' : 'uiWaitingFor';
          return h('div', { className: 'dsh-jk-tool-card is-running' },
            h('div', { className: 'dsh-jk-tool-top' },
              h('span', { className: 'dsh-jk-tool-orb' }, h(JkSpinner, { size: 18 })),
              h('div', { className: 'dsh-jk-tool-main' },
              h('div', { className: 'dsh-jk-tool-title-line' },
                  h('span', { className: 'dsh-jk-tool-title' }, title),
                  h('span', { className: 'dsh-jk-state-chip' }, activeRecord.status)),
                h('div', { className: 'dsh-jk-tool-sub' },
                  `${snapshot.target?.name ? `${snapshot.target.name} · ` : ''}${activeRecord.job} · ${identifier}`)),
            ),
            h('div', { className: 'dsh-jk-tool-meta' },
              h(SourceChip, { code: activeRecord.source?.code ?? 'unknown', t }),
              h('span', { className: 'dsh-jk-meta-dot' }),
              h('span', null, t(elapsedKey, { duration: formatDuration(Math.max(0, now - started), t) }))),
            running ? h('div', { className: 'dsh-jk-tool-progress-row' },
              h('div', { className: 'dsh-jk-tool-progress', 'aria-hidden': true }),
              h('span', { className: 'dsh-jk-progress-note' }, t('uiLiveUpdating'))) : null,
            h('div', { className: 'dsh-jk-tool-divider' }),
            h('div', { className: 'dsh-jk-tool-actions' },
              target === null ? null : h('button', {
                type: 'button', className: 'dsh-jk-btn is-small',
                onClick: () => { openJenkins(target); },
              }, h(JkIcon, { name: 'panel', size: 15 }),
              h('span', null, activeRecord.number !== null
                ? t('uiToolViewBuild', { number: activeRecord.number })
                : t('uiToolViewQueue', { queueId: activeRecord.queueId ?? '' })))));
        }
        return h('div', { className: 'dsh-jk-tool-card is-running' },
          h('div', { className: 'dsh-jk-tool-top' },
            h('span', { className: 'dsh-jk-tool-orb' }, h(JkSpinner, { size: 18 })),
            h('div', { className: 'dsh-jk-tool-main' },
              h('div', { className: 'dsh-jk-tool-title-line' },
                h('span', { className: 'dsh-jk-tool-title' }, title)),
              h('div', { className: 'dsh-jk-tool-sub' },
                snapshot.target?.name ? `${snapshot.target.name} · ${t('uiToolRunningSubmit')}` : t('uiToolRunningSubmit'))),
            Number.isFinite(startedAt) ? h('div', { className: 'dsh-jk-tool-meta' },
              h('span', null, t('uiRunningFor', {
                duration: formatDuration(Math.max(0, now - startedAt), t),
              }))) : null),
          h('div', { className: 'dsh-jk-tool-progress-row' },
            h('div', { className: 'dsh-jk-tool-progress', 'aria-hidden': true }),
            h('span', { className: 'dsh-jk-progress-note' }, t('uiLiveUpdating'))));
      }

      if (parsed === null) {
        const isError = block?.isError === true;
        const fallbackMessage = rawText === '' ? t('uiToolNoStructuredResult') : rawText;
        return h('div', { className: `dsh-jk-tool-card${isError ? ' is-error' : ''}` },
          h('div', { className: 'dsh-jk-tool-top' },
            h('span', { className: 'dsh-jk-tool-orb' },
              h(JkIcon, { name: isError ? 'alert' : 'help', size: 17 })),
            h('div', { className: 'dsh-jk-tool-main' },
              h('div', { className: 'dsh-jk-tool-title-line' },
                h('span', { className: 'dsh-jk-tool-title' }, isError ? t('uiToolError') : t('uiToolBuildFallback')),
                isError ? h('span', { className: 'dsh-jk-state-chip' }, 'ERROR') : null),
              h('div', { className: 'dsh-jk-tool-message' }, fallbackMessage)),
          ),
          rawText === '' ? null : h('div', { className: 'dsh-jk-tool-actions' },
            h('span', { className: 'dsh-jk-spacer' }),
            h(ToolDetailsToggle, { t, expanded, onToggle: () => setExpanded((value) => !value) })),
          expanded && rawText !== '' ? h('pre', { className: 'dsh-jk-tool-raw' }, rawText) : null);
      }

      const isBuild = toolName === 'jenkins_build';
      const actions = [];
      const meta = [];
      let title = '';
      let tone = '';
      let chip = '';
      let subtitle = '';
      let message = '';
      let tagWarning = false;
      const parsedTargetId = typeof parsed.target?.id === 'string' && parsed.target.id !== '' ? parsed.target.id : undefined;
      const parsedTargetName = typeof parsed.target?.name === 'string' ? parsed.target.name : '';

      if (isBuild) {
        const status = typeof parsed.status === 'string' ? parsed.status : 'UNKNOWN';
        const snapshotBuild = parsed.build !== null && typeof parsed.build === 'object' ? parsed.build : null;
        const job = typeof parsed.job === 'string' && parsed.job !== '' ? parsed.job
          : typeof snapshotBuild?.job === 'string' ? snapshotBuild.job : '';
        const number = Number.isSafeInteger(snapshotBuild?.number) && snapshotBuild.number > 0 ? snapshotBuild.number : null;
        const queueId = Number.isSafeInteger(parsed.queueId) && parsed.queueId > 0 ? parsed.queueId : null;
        const titleKey = ({
          SUCCESS: 'uiToolBuildSuccess', FAILURE: 'uiToolBuildFailure', UNSTABLE: 'uiToolBuildUnstable',
          ABORTED: 'uiToolBuildAborted', NOT_BUILT: 'uiToolBuildAborted', TIMEOUT: 'uiToolBuildTimeout',
          QUEUED: 'uiToolBuildQueued', CANCELLED: 'uiToolBuildCancelled',
        })[status] ?? 'uiToolBuildFallback';
        title = t(titleKey);
        chip = status;
        tone = status === 'SUCCESS' && parsed.ok !== false ? ' is-success'
          : status === 'FAILURE' || status === 'ABORTED' || status === 'NOT_BUILT' ? ' is-failure'
            : status === 'TIMEOUT' || status === 'UNSTABLE' || status === 'CANCELLED' ? ' is-warning' : ' is-running';
        subtitle = job + (number !== null ? ` · #${number}` : queueId !== null ? ` · Q#${queueId}` : '');
        if (parsedTargetName !== '') subtitle = `${parsedTargetName} · ${subtitle}`;
        if (typeof parsed.message === 'string' && parsed.ok !== true) message = parsed.message;
        if (parsed.automationTag && parsed.automationTag.applied === false
          && parsed.automationTag.code !== 'JENKINS_TAG_NOT_ATTEMPTED') tagWarning = true;
        meta.push(h(SourceChip, { key: 'source', code: 'build', t }));
        if (Number.isFinite(snapshotBuild?.duration) && snapshotBuild.duration >= 0) {
          meta.push(h('span', { className: 'dsh-jk-meta-dot', key: 'dd' }));
          meta.push(h('span', { key: 'duration' }, t('uiToolDuration', {
            duration: formatDuration(snapshotBuild.duration, t),
          })));
        }
        if (Number.isFinite(snapshotBuild?.timestamp)) {
          meta.push(h('span', { className: 'dsh-jk-meta-dot', key: 'td' }));
          meta.push(h('span', { key: 'time' }, formatClock(snapshotBuild.timestamp)));
        }
        const target = normalizeTarget({ job, number, queueId, targetId: parsedTargetId });
        if (target !== null) {
          actions.push(h('button', {
            key: 'view', type: 'button', className: 'dsh-jk-btn is-small',
            onClick: () => { openJenkins(target); },
          }, h(JkIcon, { name: 'panel', size: 15 }),
          h('span', null, number !== null
            ? t('uiToolViewBuild', { number })
            : t('uiToolViewQueue', { queueId: queueId ?? '' }))));
        }
      } else {
        const mode = parsed.mode === 'single' || parsed.mode === 'two-stage' ? parsed.mode : null;
        const buildStage = parsed.build !== null && typeof parsed.build === 'object' ? parsed.build : null;
        const deployStage = parsed.deploy !== null && typeof parsed.deploy === 'object' ? parsed.deploy : null;
        const buildSnapshot = buildStage?.build !== null && typeof buildStage?.build === 'object' ? buildStage.build : null;
        const deploySnapshot = deployStage?.build !== null && typeof deployStage?.build === 'object' ? deployStage.build : null;
        const ok = parsed.ok === true;
        const timeout = parsed.code === 'JENKINS_WAIT_TIMEOUT' || buildStage?.status === 'TIMEOUT' || deployStage?.status === 'TIMEOUT';
        let effective = ok ? 'SUCCESS' : timeout ? 'TIMEOUT' : 'FAILED';
        if (!ok && deployStage?.status) effective = deployStage.status;
        else if (!ok && buildStage?.status) effective = buildStage.status;
        else if (!ok && parsed.stage && !timeout) effective = String(parsed.stage).toUpperCase();
        title = ok ? t('uiToolReleaseSuccess') : timeout ? t('uiToolReleaseTimeout') : t('uiToolReleaseFailed');
        tone = ok ? ' is-success' : timeout ? ' is-warning' : ' is-failure';
        chip = effective;
        const buildJob = typeof buildStage?.job === 'string' ? buildStage.job
          : typeof buildSnapshot?.job === 'string' ? buildSnapshot.job : '';
        const deployJob = typeof deployStage?.job === 'string' ? deployStage.job
          : typeof deploySnapshot?.job === 'string' ? deploySnapshot.job : '';
        const buildNumber = Number.isSafeInteger(buildSnapshot?.number) && buildSnapshot.number > 0 ? buildSnapshot.number : null;
        const deployNumber = Number.isSafeInteger(deploySnapshot?.number) && deploySnapshot.number > 0 ? deploySnapshot.number : null;
        const buildQueueId = Number.isSafeInteger(buildStage?.queueId) && buildStage.queueId > 0 ? buildStage.queueId : null;
        const deployQueueId = Number.isSafeInteger(deployStage?.queueId) && deployStage.queueId > 0 ? deployStage.queueId : null;
        const parts = [];
        if (buildJob !== '') parts.push(`${buildJob}${buildNumber !== null ? ` #${buildNumber}` : ''}`);
        if (deployJob !== '') parts.push(`${deployJob}${deployNumber !== null ? ` #${deployNumber}` : ''}`);
        subtitle = parts.join(' → ');
        if (parsedTargetName !== '') subtitle = `${parsedTargetName} · ${subtitle}`;
        const buildCode = mode === 'single' || (mode === null && deployStage === null) ? 'releaseSingle' : 'releaseBuild';
        if (buildStage !== null) meta.push(h(SourceChip, { key: 'source-build', code: buildCode, t }));
        if (deployStage !== null) meta.push(h(SourceChip, { key: 'source-deploy', code: 'releaseDeploy', t }));
        const durationSource = buildSnapshot ?? deploySnapshot;
        if (Number.isFinite(durationSource?.duration) && durationSource.duration >= 0) {
          meta.push(h('span', { className: 'dsh-jk-meta-dot', key: 'dd' }));
          meta.push(h('span', { key: 'duration' }, t('uiToolDuration', {
            duration: formatDuration(durationSource.duration, t),
          })));
        }
        if (Number.isFinite(durationSource?.timestamp)) {
          meta.push(h('span', { className: 'dsh-jk-meta-dot', key: 'td' }));
          meta.push(h('span', { key: 'time' }, formatClock(durationSource.timestamp)));
        }
        if (!ok) {
          const stageKey = parsed.stage === 'preflight' ? 'uiToolPreflightStage'
            : parsed.stage === 'build' ? 'uiToolStageBuild'
              : parsed.stage === 'deploy' ? 'uiToolStageDeploy'
                : parsed.stage === 'done' ? 'uiToolStageDone' : null;
          if (stageKey !== null) {
            if (meta.length > 0) meta.push(h('span', { className: 'dsh-jk-meta-dot', key: 'sd' }));
            meta.push(h('span', { key: 'stage' }, t(stageKey)));
          }
          if (typeof parsed.message === 'string') message = parsed.message;
        }
        const stageViews = [];
        const singleLike = mode === 'single' || (mode === null && deployStage === null);
        if (buildStage !== null) stageViews.push({
          role: 'build', job: buildJob, number: buildNumber, queueId: buildQueueId,
        });
        if (deployStage !== null) stageViews.push({
          role: 'deploy', job: deployJob, number: deployNumber, queueId: deployQueueId,
        });
        for (const view of stageViews) {
          const target = normalizeTarget({ job: view.job, number: view.number, queueId: view.queueId, targetId: parsedTargetId });
          if (target === null) continue;
          const label = view.role === 'deploy'
            ? t('uiToolViewStageDeploy', { number: view.number ?? 0 })
            : singleLike
              ? view.number !== null ? t('uiToolViewBuild', { number: view.number }) : t('uiToolViewQueue', { queueId: view.queueId ?? 0 })
              : view.number !== null ? t('uiToolViewStageBuild', { number: view.number }) : t('uiToolViewQueue', { queueId: view.queueId ?? 0 });
          actions.push(h('button', {
            key: view.role, type: 'button', className: 'dsh-jk-btn is-small',
            onClick: () => { openJenkins(target); },
          }, h(JkIcon, { name: 'panel', size: 15 }), h('span', null, label)));
        }
        tagWarning = [buildStage, deployStage].some((stage) => stage?.automationTag
          && stage.automationTag.applied === false && stage.automationTag.code !== 'JENKINS_TAG_NOT_ATTEMPTED');
      }

      return h('div', { className: `dsh-jk-tool-card${tone}` },
        h('div', { className: 'dsh-jk-tool-top' },
          h('span', { className: 'dsh-jk-tool-orb' }, h(JkIcon, {
            name: tone === ' is-success' ? 'check' : tone === ' is-warning' ? 'alert' : 'close', size: 18,
          })),
          h('div', { className: 'dsh-jk-tool-main' },
            h('div', { className: 'dsh-jk-tool-title-line' },
              h('span', { className: 'dsh-jk-tool-title' }, title),
              h('span', { className: 'dsh-jk-state-chip' }, chip)),
            h('div', { className: 'dsh-jk-tool-sub' }, subtitle))),
        meta.length > 0 ? h('div', { className: 'dsh-jk-tool-meta is-flush' }, meta) : null,
        message !== '' ? h('div', { className: 'dsh-jk-tool-message' }, message) : null,
        tagWarning ? h('div', { className: 'dsh-jk-tool-warning' },
          h(JkIcon, { name: 'alert', size: 13 }), h('span', null, t('uiToolTagNotWritten'))) : null,
        h('div', { className: 'dsh-jk-tool-divider' }),
        h('div', { className: 'dsh-jk-tool-actions' },
          actions.length > 0 ? actions : null,
          h('span', { className: 'dsh-jk-spacer' }),
          h(ToolDetailsToggle, { t, expanded, onToggle: () => setExpanded((value) => !value) })),
        expanded && rawText !== '' ? h('pre', { className: 'dsh-jk-tool-raw' }, rawText) : null);
    }

    function JenkinsChatCard(props) {
      const { node, t, activity, openJenkins } = props;
      const data = node?.data;
      if (data === null || typeof data !== 'object' || typeof data.toolName !== 'string') return null;
      const settled = data.result !== null && typeof data.result === 'object';
      const block = settled
        ? {
            content: Array.isArray(data.result.content) ? data.result.content : [],
            isError: data.result.isError === true,
          }
        : null;
      return h('div', { className: 'dsh-jk-chat-card', 'data-jenkins-call': data.callId },
        h(JenkinsToolCard, {
          toolName: data.toolName,
          phase: settled ? 'result' : 'start',
          block,
          callId: data.callId,
          startedAt: data.startedAt,
          t, activity, openJenkins,
        }));
    }

    function findRecordForTarget(data, target) {
      if (data === null || target === null) return null;
      const records = [...(data.active ?? []), ...(data.history ?? [])];
      const scoped = target.targetId === undefined ? records : records.filter((record) => record.targetId === undefined || record.targetId === target.targetId);
      if (target.number !== undefined) {
        const byNumber = scoped.find((record) => record.job === target.job && record.number === target.number);
        if (byNumber !== undefined) return byNumber;
      }
      if (target.queueId !== undefined) {
        return scoped.find((record) => record.job === target.job && record.queueId === target.queueId) ?? null;
      }
      return null;
    }

    function JenkinsBuildTab(props) {
      const { t, activity, focusRequests, useTabInfo, sessionId, openPluginSettings } = props;
      const tab = useTabInfo().tab;
      const snapshot = useStore(activity);
      const focusRequest = useStore(focusRequests);
      const [selectedJob, setSelectedJob] = React.useState(null);
      const [pageLimit, setPageLimit] = React.useState(20);
      const [detail, setDetail] = React.useState(null);
      const [selected, setSelected] = React.useState(null);
      const [nonce, setNonce] = React.useState(0);
      const [targetBusy, setTargetBusy] = React.useState(false);
      const [busy, setBusy] = React.useState(null);
      const [copied, setCopied] = React.useState(false);
      const copyTimer = React.useRef(null);
      const appliedNavigation = React.useRef(null);

      const job = selectedJob !== null ? selectedJob : snapshot.defaultJob ?? snapshot.jobs[0] ?? null;
      const jobData = job === null ? null : snapshot.jobData[job] ?? null;
      const hasActive = (jobData?.active ?? []).some((record) => ACTIVE_STATUSES.has(record.status));
      const now = useNow(hasActive, 1000);
      const defaultLimit = snapshot.limits?.default ?? 20;
      const stepLimit = snapshot.limits?.step ?? 20;
      const maxLimit = snapshot.limits?.max ?? 100;
      const pollInterval = Math.max(1000, snapshot.pollIntervalMs || 3000);
      const pollSeconds = Math.max(1, Math.round(pollInterval / 1000));
      const activeTargetId = snapshot.target?.id ?? null;

      const acceptTarget = React.useCallback((target) => {
        if (target !== null && target.targetId !== undefined
          && activeTargetId !== null && target.targetId !== activeTargetId) return;
        setSelectedJob(target.job);
        setDetail(target);
        setSelected(target);
        setTargetBusy(true);
        setCopied(false);
        setNonce((value) => value + 1);
      }, [activeTargetId]);

      React.useEffect(() => {
        setSelectedJob(null);
        setDetail(null);
        setSelected(null);
        setTargetBusy(false);
        setCopied(false);
        setPageLimit(defaultLimit);
        setNonce((value) => value + 1);
      }, [activeTargetId]);

      React.useEffect(() => {
        if (appliedNavigation.current === tab.navigation.revision) return;
        appliedNavigation.current = tab.navigation.revision;
        const target = normalizeTarget(tab.navigation.params);
        if (target !== null) acceptTarget(target);
      }, [tab.navigation.revision, tab.navigation.params, acceptTarget]);

      React.useEffect(() => {
        if (focusRequest === null || focusRequest.sessionId !== sessionId) return;
        const requestId = focusRequest.id;
        acceptTarget(focusRequest.target);
        focusRequests.clear(requestId);
      }, [focusRequest, sessionId, acceptTarget, focusRequests]);

      React.useEffect(() => {
        if (job === null) return undefined;
        let cancelled = false;
        (async () => {
          try {
            await activity.load(job, pageLimit);
            if (cancelled) return;
            if (tab.visible && snapshot.configured) await activity.refreshJob(job, pageLimit);
          } catch {
            // Both request paths publish their failure into the shared store.
          } finally {
            if (!cancelled) setTargetBusy(false);
          }
        })();
        return () => { cancelled = true; };
      }, [job, pageLimit, tab.visible, snapshot.configured, nonce, activity]);

      React.useEffect(() => {
        if (!tab.visible || !snapshot.configured || job === null || !hasActive) return undefined;
        const timer = setInterval(() => {
          if (document.visibilityState === 'hidden') return;
          void activity.refreshJob(job, pageLimit).catch(() => {});
        }, pollInterval);
        return () => { clearInterval(timer); };
      }, [tab.visible, snapshot.configured, job, pageLimit, hasActive, pollInterval, activity]);

      React.useEffect(() => () => {
        if (copyTimer.current !== null) clearTimeout(copyTimer.current);
      }, []);

      async function refreshNow() {
        if (busy !== null || job === null || !snapshot.configured) return;
        setBusy('refresh');
        try {
          await activity.refreshJob(job, pageLimit);
          await activity.load(job, pageLimit);
        } catch {
          // The store exposes the failed sync with its last successful cached data.
        } finally {
          setBusy(null);
        }
      }

      async function loadMore() {
        if (busy !== null || job === null || !snapshot.configured || jobData?.hasMore !== true) return;
        const nextLimit = Math.min(pageLimit + stepLimit, maxLimit);
        setBusy('more');
        setPageLimit(nextLimit);
        try {
          await activity.load(job, nextLimit);
          if (tab.visible) await activity.refreshJob(job, nextLimit);
        } catch {
          // Keep the currently cached rows and let the banner offer retry.
        } finally {
          setBusy(null);
        }
      }

      async function chooseTarget(targetId) {
        if (busy !== null) return;
        setBusy('target');
        try {
          await activity.bindTarget(targetId);
        } catch {
          // The shared store publishes localError; the chooser renders it below.
        } finally {
          setBusy(null);
        }
      }

      function changeJob(event) {
        const next = event.target.value;
        if (next === job) return;
        setSelectedJob(next);
        setDetail(null);
        setSelected(null);
        setTargetBusy(false);
        setCopied(false);
        setPageLimit(defaultLimit);
        setNonce((value) => value + 1);
      }

      function openRecord(target) {
        if (target === null) return;
        setDetail(target);
        setSelected(target);
        setTargetBusy(false);
        setCopied(false);
      }

      function backToHistory() {
        setDetail(null);
        setTargetBusy(false);
        setCopied(false);
      }

      async function copyRemoteUrl(href) {
        if (typeof href !== 'string' || href === '') return;
        try {
          await copyText(href);
          setCopied(true);
          if (copyTimer.current !== null) clearTimeout(copyTimer.current);
          copyTimer.current = setTimeout(() => {
            copyTimer.current = null;
            setCopied(false);
          }, 1800);
        } catch {
          setCopied(false);
        }
      }

      function renderRefreshButton() {
        const refreshing = busy === 'refresh' || busy === 'more';
        return h('button', {
          type: 'button', className: 'dsh-jk-icon-btn',
          title: t('uiRefresh'), 'aria-label': t('uiRefresh'),
          disabled: refreshing || job === null || !snapshot.configured,
          onClick: () => { void refreshNow(); },
        }, h(JkIcon, { name: 'refresh', size: 15, className: refreshing ? 'dsh-jk-spin' : '' }));
      }

      function renderHead() {
        return h('div', { className: 'dsh-jk-head' },
          h('div', { className: 'dsh-jk-head-title' },
            h(JenkinsMark, { size: 24, className: 'dsh-jk-head-mark' }),
            h('h2', { className: 'dsh-jk-heading' }, t('uiPanelTitle'))),
          renderRefreshButton());
      }

      function renderBanner(error, onRetry) {
        if (!error) return null;
        return h('div', { className: 'dsh-jk-banner', role: 'alert' },
          h('div', { className: 'dsh-jk-banner-text' },
            h(JkIcon, { name: 'alert', size: 14 }),
            h('span', null, friendlyError(error, t))),
          h('button', {
            type: 'button', className: 'dsh-jk-link-button',
            onClick: () => { void onRetry(); },
          }, t('retry')));
      }

      function renderSkeleton() {
        return h('div', { className: 'dsh-jk-skeleton', role: 'status', 'aria-label': t('uiLoading') },
          [0, 1, 2, 3].map((index) => h('div', { key: index, className: 'dsh-jk-skeleton-row' })));
      }

      function inlineSettingsButton() {
        return h('button', {
          type: 'button', className: 'dsh-jk-inline-settings',
          'aria-label': t('uiConfigureJenkinsAria'),
          onClick: () => { openPluginSettings?.(); },
        }, h(JkIcon, { name: 'sliders', size: 13 }), h('span', null, t('uiSetupInlineAction')),
        h(JkIcon, { name: 'chevronRight', size: 12, className: 'dsh-jk-inline-arrow' }));
      }

      function renderSetupInlineEmpty() {
        return h('div', { className: 'dsh-jk-empty dsh-jk-empty-setup' },
          h('span', { className: 'dsh-jk-empty-icon' }, h(JenkinsMark, { size: 28 })),
          h('p', { className: 'dsh-jk-empty-sentence' },
            h('span', null, t('uiSetupInlineLead')), inlineSettingsButton(), h('span', null, t('uiSetupInlineAfter'))));
      }

      function renderEmpty(title, body) {
        return h('div', { className: 'dsh-jk-empty' },
          h('span', { className: 'dsh-jk-empty-icon' }, h(JenkinsMark, { size: 28 })),
          h('p', { className: 'dsh-jk-empty-title' }, title),
          h('p', { className: 'dsh-jk-empty-text' }, body));
      }

      function renderTargetChooser() {
        const targets = Array.isArray(snapshot.targets) ? snapshot.targets : [];
        const configuredTargets = targets.filter((item) => item.configured === true);
        if (configuredTargets.length === 0) {
          return h('div', { className: 'dsh-jk-scroll' },
            renderSetupInlineEmpty());
        }
        return h('div', { className: 'dsh-jk-scroll' },
          snapshot.localError === null ? null : renderBanner(snapshot.localError, () => activity.pollLocal()),
          h('div', { className: 'dsh-jk-target-chooser' },
            h('span', { className: 'dsh-jk-empty-icon' }, h(JenkinsMark, { size: 28 })),
            h('h3', { className: 'dsh-jk-target-chooser-title' },
              snapshot.targetDetached === true
                ? t('uiTargetDetachedViewTitle')
                : snapshot.targetInvalidated === true ? t('uiTargetInvalidatedViewTitle') : t('uiChooseTargetTitle')),
            h('p', { className: 'dsh-jk-target-chooser-text' },
              snapshot.targetDetached === true
                ? t('uiTargetDetachedViewBody')
                : snapshot.targetInvalidated === true ? t('uiTargetInvalidatedViewBody') : t('uiChooseTargetBody')),
            h('div', { className: 'dsh-jk-target-list', role: 'group', 'aria-label': t('uiTargetSelectAria') },
              targets.map((item) => h('button', {
                key: item.id, type: 'button', className: 'dsh-jk-target-option', disabled: busy !== null || item.configured !== true,
                onClick: () => { void chooseTarget(item.id); },
              },
              h(JenkinsMark, { size: 18 }),
              h('span', { className: 'dsh-jk-target-option-name' }, item.name),
              item.connected === false || item.configured === false
                ? h('span', { className: 'dsh-jk-target-option-state' }, t('uiChooseTargetIncomplete')) : null,
              h(JkIcon, { name: 'chevronRight', size: 14 })))),
            h('p', { className: 'dsh-jk-target-chooser-hint' }, t('uiChooseTargetSwitchHint'))));
      }

      function renderJobLine() {
        if (job === null) return null;
        const jobs = snapshot.jobs.includes(job) ? snapshot.jobs : [job, ...snapshot.jobs];
        const picker = jobs.length > 1;
        const syncFailed = jobData?.sync?.ok === false;
        return h('div', { className: 'dsh-jk-job-line' },
          h(JkIcon, { name: 'branch', size: 15 }),
          snapshot.target?.name ? h('span', { className: 'dsh-jk-target-name', title: t('uiTargetLabel', { name: snapshot.target.name }) }, snapshot.target.name) : null,
          snapshot.target?.name ? h('span', { className: 'dsh-jk-meta-dot' }) : null,
          picker
            ? h('span', { className: 'dsh-jk-job-picker' },
                h('select', {
                  className: 'dsh-jk-job-select', value: job, 'aria-label': t('uiSelectJob'),
                  onChange: changeJob,
                }, jobs.map((name) => h('option', { key: name, value: name }, name))),
                h(JkIcon, { name: 'chevronDown', size: 13 }))
            : h('span', { className: 'dsh-jk-job-name' }, job),
          h('span', { className: 'dsh-jk-connected' },
            h('span', { className: `dsh-jk-dot${syncFailed ? ' is-error' : ''}` }),
            syncFailed ? t('uiSyncFailed') : t('uiConnected')));
      }

      function renderBuildRow(record) {
        const target = buildTarget(record);
        const rowKey = `${record.job}\u0000${record.number !== null ? `b${record.number}` : `q${record.queueId ?? ''}`}`;
        return h(BuildRow, {
          key: rowKey, record, t, now,
          selected: selected !== null && targetKey(selected) === targetKey(target),
          onOpen: openRecord,
        });
      }

      function renderDetailTopbar() {
        return h('div', { className: 'dsh-jk-detail-topbar' },
          h('button', { type: 'button', className: 'dsh-jk-back', onClick: backToHistory },
            h(JkIcon, { name: 'arrowLeft', size: 16 }),
            h('span', null, t('uiBack'))));
      }

      function renderDetailLoading() {
        return h('div', { className: 'dsh-jk-panel dsh-jk-detail' },
          renderDetailTopbar(),
          h('div', { className: 'dsh-jk-scroll' },
            h('div', { className: 'dsh-jk-skeleton', role: 'status', 'aria-label': t('uiLoading') },
              [0, 1, 2].map((index) => h('div', { key: index, className: 'dsh-jk-skeleton-row' })))));
      }

      function renderDetailMissing() {
        return h('div', { className: 'dsh-jk-panel dsh-jk-detail' },
          renderDetailTopbar(),
          h('div', { className: 'dsh-jk-scroll' },
            renderEmpty(t('uiDetailMissingTitle'), t('uiDetailMissingBody'))));
      }

      function renderDetail(record, detailData) {
        const href = externalHref(record);
        const status = record.status;
        const active = ACTIVE_STATUSES.has(status);
        const identifier = record.number !== null ? `#${record.number}` : `Q#${record.queueId ?? ''}`;
        const sourceCode = record.source?.code ?? 'unknown';
        const startedValue = Number.isFinite(record.timestamp) ? formatDateTime(record.timestamp) : t('uiTimeUnavailable');
        const durationMs = status === 'RUNNING'
          ? Math.max(0, now - (record.timestamp ?? record.updatedAt ?? now))
          : record.duration ?? 0;
        const durationValue = status === 'QUEUED' ? t('uiTimeUnavailable') : formatDuration(durationMs, t);
        const tagState = record.source?.automationTag ?? null;
        const tagClass = tagState === 'written' ? ' is-written'
          : tagState === 'failed' ? ' is-failed' : '';
        const tagText = tagState === 'written' ? t('uiTagWritten')
          : tagState === 'failed' ? t('uiTagFailed')
            : tagState === 'not_attempted' ? t('uiTagNotAttempted') : t('uiTagPending');
        const tagIcon = tagState === 'written' ? 'check' : tagState === 'failed' ? 'alert' : null;
        const statusValueText = `${statusLabel(status, t)}${record.result ? ` · ${record.result}` : ''}`;
        const infoRows = [
          h('div', { className: 'dsh-jk-info-row', key: 'status' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoStatus')),
            h('span', { className: 'dsh-jk-info-val' },
              h('span', { className: `dsh-jk-result ${statusClass(status)}` }, statusValueText))),
          h('div', { className: 'dsh-jk-info-row', key: 'started' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoStarted')),
            h('span', { className: 'dsh-jk-info-val' }, startedValue)),
          h('div', { className: 'dsh-jk-info-row', key: 'duration' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoDuration')),
            h('span', { className: 'dsh-jk-info-val' }, durationValue)),
          h('div', { className: 'dsh-jk-info-row', key: 'source' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoSource')),
            h('span', { className: 'dsh-jk-info-val' },
              h(SourceChip, { code: sourceCode, t }),
              h(StagePill, { code: sourceCode, t }))),
        ];
        if (record.source?.local === true || record.source?.automationTag !== null) {
          infoRows.push(h('div', { className: 'dsh-jk-info-row', key: 'tag' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoTag')),
            h('span', { className: `dsh-jk-tag-state${tagClass}`, style: { display: 'inline-flex' } },
              tagIcon === null ? null : h(JkIcon, { name: tagIcon, size: 13 }),
              h('span', null, tagText))));
        }
        if (href !== null) {
          infoRows.push(h('div', { className: 'dsh-jk-info-row', key: 'url' },
            h('span', { className: 'dsh-jk-info-key' }, t('uiInfoUrl')),
            h('span', { className: 'dsh-jk-info-val is-url' },
              h('a', { href, target: '_blank', rel: 'noopener noreferrer', title: href }, readableUrl(href))),
            h('button', {
              type: 'button', className: 'dsh-jk-mini-copy',
              title: t('uiCopyUrl'), 'aria-label': t('uiCopyUrl'),
              onClick: () => { void copyRemoteUrl(href); },
            }, h(JkIcon, { name: copied ? 'check' : 'copy', size: 13 }))));
        }
        const description = typeof record.description === 'string' ? record.description.trim() : '';
        const sync = detailData?.sync ?? null;
        const jobUrl = detailData?.jobUrl ?? jobData?.jobUrl ?? null;
        const syncLabel = sync?.lastSuccessAt
          ? t('uiLastSynced', { time: formatClock(sync.lastSuccessAt) })
          : t('uiNotSynced');
        return h('div', { className: 'dsh-jk-panel dsh-jk-detail' },
          renderDetailTopbar(),
          h('div', { className: 'dsh-jk-scroll' },
            sync?.ok === false && sync.error
              ? renderBanner(sync.error, refreshNow)
              : null,
            h('div', { className: 'dsh-jk-detail-hero' },
              h(JkStatusOrb, { record, big: true }),
              h('div', { className: 'dsh-jk-hero-main' },
                h('div', { className: 'dsh-jk-hero-line' },
                  h('span', { className: 'dsh-jk-hero-number' }, identifier),
                  h('span', { className: `dsh-jk-status-pill ${statusClass(status)}` },
                    status === 'RUNNING' ? h(JkSpinner, { size: 11 })
                      : status === 'SUCCESS' ? h(JkIcon, { name: 'check', size: 11 })
                        : status === 'FAILURE' ? h(JkIcon, { name: 'close', size: 11 })
                          : status === 'QUEUED' ? h(JkIcon, { name: 'clock', size: 11 }) : null,
                    h('span', null, statusLabel(status, t)))),
                h('div', { className: 'dsh-jk-hero-job', title: record.job }, record.job))),
            h('div', { className: 'dsh-jk-badge-row' },
              h(SourceChip, { code: sourceCode, t }),
              h(StagePill, { code: sourceCode, t })),
            h('div', { className: 'dsh-jk-remote-actions' },
              href !== null
                ? h('a', {
                    className: 'dsh-jk-btn is-wide', href, target: '_blank', rel: 'noopener noreferrer',
                  }, h(JkIcon, { name: 'external', size: 16 }),
                  h('span', null, active && record.number === null ? t('uiOpenQueueInJenkins') : t('uiOpenInJenkins')))
                : h('button', { type: 'button', className: 'dsh-jk-btn is-wide', disabled: true },
                    h(JkIcon, { name: 'external', size: 16 }),
                    h('span', null, t('uiOpenInJenkins'))),
              href === null ? null : h('button', {
                type: 'button', className: 'dsh-jk-square-button',
                title: t('uiCopyUrl'), 'aria-label': copied ? t('uiCopied') : t('uiCopyUrl'),
                onClick: () => { void copyRemoteUrl(href); },
              }, h(JkIcon, { name: copied ? 'check' : 'copy', size: 16 })),
              h('span', { className: 'dsh-jk-sr-only', 'aria-live': 'polite' }, copied ? t('uiCopied') : ''),
            ),
            h('div', { className: 'dsh-jk-detail-section' },
              h('span', { className: 'dsh-jk-section-label' }, t('uiBuildInfo')),
              h('div', { className: 'dsh-jk-info-card' }, infoRows)),
            description === '' ? null : h('div', { className: 'dsh-jk-description-card' },
              h('span', { className: 'dsh-jk-section-label' }, t('uiDescriptionLabel')),
              h('p', { className: 'dsh-jk-description-text' }, description)),
          ),
          h('div', { className: 'dsh-jk-detail-foot' },
            h('span', { className: 'dsh-jk-sync-state' },
              h('span', { className: `dsh-jk-dot${sync?.ok === false ? ' is-error' : ''}` }),
              h('span', null, syncLabel)),
            jobUrl === null ? null : h('a', {
              className: 'dsh-jk-foot-link', href: jobUrl, target: '_blank', rel: 'noopener noreferrer',
              title: jobUrl,
            }, h('span', null, hostOfUrl(jobUrl) || t('uiJenkinsJobPage')), h(JkIcon, { name: 'external', size: 12 }))));
      }

      function renderListPanel() {
        const head = renderHead();
        if (!snapshot.loaded) {
          return h('div', { className: 'dsh-jk-panel' }, head, h('div', { className: 'dsh-jk-scroll' }, renderSkeleton()));
        }
        if (snapshot.target === null) {
          return h('div', { className: 'dsh-jk-panel' }, head, renderTargetChooser());
        }
        if (!snapshot.configured && snapshot.localError === null) {
          return h('div', { className: 'dsh-jk-panel' }, head, h('div', { className: 'dsh-jk-scroll' },
            renderSetupInlineEmpty()));
        }
        const syncFailure = jobData?.sync?.ok === false ? jobData.sync.error : null;
        const error = snapshot.localError ?? syncFailure;
        const errorRetry = snapshot.localError !== null ? () => activity.pollLocal() : refreshNow;
        const main = [head, error === null ? null : renderBanner(error, errorRetry), renderJobLine()];
        const scroll = [];
        if (job === null) {
          scroll.push(snapshot.configured
            ? h('div', { key: 'no-job' }, renderEmpty(t('uiSetupNoJobTitle'), t('uiSetupNoJobBody')))
            : null);
        } else if (jobData === null) {
          scroll.push(h('div', { key: 'loading' }, renderSkeleton()));
        } else {
          if (jobData.active.length > 0) {
            scroll.push(h('div', { key: 'active-head', className: 'dsh-jk-section-head' },
              h('span', { className: 'dsh-jk-section-label' }, t('uiActive')),
              h('span', { className: 'dsh-jk-live-note' },
                h('span', { className: 'dsh-jk-live-dot' }),
                h('span', null, t('uiLiveEvery', { seconds: pollSeconds })))));
            scroll.push(h('div', { key: 'active-list', className: 'dsh-jk-build-list' },
              jobData.active.map(renderBuildRow)));
          }
          if (jobData.history.length > 0) {
            scroll.push(h('div', { key: 'history-head', className: 'dsh-jk-section-head' },
              h('span', { className: 'dsh-jk-section-label' }, t('uiHistory')),
              h('span', { className: 'dsh-jk-section-note' }, t('uiNewestFirst'))));
            scroll.push(h('div', { key: 'history-list', className: 'dsh-jk-build-list' },
              jobData.history.map(renderBuildRow)));
          }
          if (jobData.active.length === 0 && jobData.history.length === 0) {
            scroll.push(h('div', { key: 'empty' }, renderEmpty(t('uiEmptyTitle'), t('uiEmptyBody'))));
          }
          if (jobData.hasMore && pageLimit < maxLimit) {
            scroll.push(h('button', {
              key: 'load-more', type: 'button', className: 'dsh-jk-load-more', disabled: busy !== null,
              onClick: () => { void loadMore(); },
            }, busy === 'more' ? t('uiLoadingMore') : t('uiLoadMore')));
          }
          scroll.push(h('div', { key: 'feed-foot', className: 'dsh-jk-feed-foot' },
            h('span', null, t('uiRecentLimit', { count: pageLimit })),
            jobData.jobUrl === null || jobData.jobUrl === undefined ? null : h('a', {
              className: 'dsh-jk-feed-link', href: jobData.jobUrl, target: '_blank', rel: 'noopener noreferrer',
            }, h('span', null, t('uiMoreOnJenkins')), h(JkIcon, { name: 'external', size: 12 }))));
        }
        return h('div', { className: 'dsh-jk-panel' }, ...main, h('div', { className: 'dsh-jk-scroll' }, scroll));
      }

      if (detail !== null) {
        const detailData = snapshot.jobData[detail.job] ?? null;
        const record = findRecordForTarget(detailData, detail);
        if (record !== null) return renderDetail(record, detailData);
        if (detailData === null || targetBusy) return renderDetailLoading();
        return renderDetailMissing();
      }
      return renderListPanel();
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-jenkins: dictionaries');
      ctx.effect(() => {
        const style = document.createElement('style');
        style.setAttribute('data-dsh-jenkins', 'styles');
        style.textContent = STYLE;
        document.head.appendChild(style);
        return () => { style.remove(); };
      }, 'dsh-jenkins: styles');
      const t = ctx.locale.bind(NS);
      const openPluginSettings = () => {
        try {
          const settingsEntry = ctx.slots.entries('sidebar.settings')
            .find((entry) => entry?.store !== undefined && typeof entry.store.create === 'function');
          const settings = settingsEntry?.store?.create?.();
          if (settings !== undefined && settings !== null && typeof settings.actions?.openSection === 'function') {
            settings.actions.openSection('jenkins');
            return;
          }
        } catch {
          // Fall through to the plugin details page if the settings shell is unavailable.
        }
        const navigation = ctx.get('pluginNavigation');
        if (navigation !== undefined && navigation !== null) navigation.openBundle(JENKINS_PACKAGE_NAME);
      };
      const activityStores = new Map();
      function activityFor(sessionId) {
        const key = typeof sessionId === 'string' ? sessionId : '';
        let store = activityStores.get(key);
        if (store === undefined) {
          store = createActivityStore(key);
          store.start();
          activityStores.set(key, store);
        }
        return store;
      }
      const focusRequests = createFocusStore();
      ctx.effect(() => ctx.uiConversation.events.register(JENKINS_CHAT_DEFINITION), 'dsh-jenkins: live call rows');
      ctx.effect(() => {
        return () => {
          for (const store of activityStores.values()) store.stop();
          activityStores.clear();
        };
      }, 'dsh-jenkins: activity polling');

      function openForSession(candidateSessionId, rawTarget) {
        const sessionId = typeof candidateSessionId === 'string'
          ? candidateSessionId
          : ctx.sidebarRight.mounted.getSnapshot();
        if (typeof sessionId !== 'string' || sessionId === '') return;
        const target = normalizeTarget(rawTarget);
        let existing;
        try {
          existing = ctx.sidebarRight.tabsIn(sessionId).find((tab) => tab.kind === JENKINS_TAB_KIND);
        } catch {
          existing = undefined;
        }
        if (existing !== undefined) {
          if (target !== null) focusRequests.request(sessionId, target);
          if (!ctx.sidebarRight.isExpanded()) ctx.sidebarRight.toggleExpanded();
          ctx.sidebarRight.focus(existing.id);
          return;
        }
        ctx.sidebarRight.openTab(JENKINS_TAB_KIND, target === null ? undefined : { params: target });
      }

      ctx.effect(() => ctx.sidebarRightTabs.register({
        id: JENKINS_TAB_ID,
        kind: JENKINS_TAB_KIND,
        priority: 'extension',
        title: () => t('uiTabTitle'),
      }), 'dsh-jenkins: build tab type');

      ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: JENKINS_TAB_ID,
        locale: NS,
        inject: (sessionId) => ({ t, activity: activityFor(sessionId), focusRequests, openPluginSettings }),
      }, JenkinsBuildTab));

      ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab.title',
        key: JENKINS_TAB_ID,
        locale: NS,
        inject: () => ({ t }),
      }, JenkinsTabTitle));

      ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'jenkins-builds',
        order: -4,
        locale: NS,
        inject: (sessionId) => ({
          t, activity: activityFor(sessionId),
          openJenkins: (target) => openForSession(sessionId, target),
          openPluginSettings,
        }),
      }, JenkinsHeaderEntry));

      ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
        name: 'conversation.chat.node',
        key: JENKINS_CHAT_KIND,
        locale: NS,
        inject: (sessionId) => ({
          t, activity: activityFor(sessionId),
          openJenkins: (target) => openForSession(sessionId, target),
        }),
      }, JenkinsChatCard));

      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'jenkins',
        order: 95,
        label: () => t('title'),
        locale: NS,
        inject: () => ({ t }),
      }, JenkinsSettings));

      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
        name: 'settings.section.icon',
        id: 'jenkins',
        order: 95,
        label: () => t('title'),
      }, JenkinsSettingsIcon));
    }

    return { inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'uiConversation'], apply };
  },
});

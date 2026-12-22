/**
 * Agent tools contributed by the Jenkins plugin. Tool descriptions carry the
 * side-effect warnings, and every tool delegates to the same JenkinsRuntime
 * methods the settings page uses for connection checks.
 */

function renderJson(_args, value) {
  return [{ type: 'text', text: JSON.stringify(value, null, 2) }];
}

function jsonOutput() {
  return {
    schema: { type: 'object', additionalProperties: true },
    render: renderJson,
  };
}

function asJsonValue(value) {
  return JSON.parse(JSON.stringify(value));
}

function tool(name, description, parameters, timeoutMs, execute) {
  return {
    name,
    description,
    parameters,
    timeoutMs,
    output: jsonOutput(),
    async execute(args, exec) {
      const value = await execute(args ?? {}, exec);
      return asJsonValue(value);
    },
  };
}

const JOB_HELP = 'Jenkins Job 全名。顶层 Job 直接写名称；文件夹里的 Job 用 folder/job 的形式。不要粘贴 Jenkins 页面 URL。';
const PARAMS_SCHEMA = {
  type: 'object',
  description: 'Jenkins 构建参数；值会转换成 Jenkins 表单接受的字符串。只支持字符串、有限数字或布尔值。',
  additionalProperties: { oneOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] },
};
const FINAL_REPLY_HINT = ' 工具结果会由对话中的 Jenkins 原生实时卡片完整承载（运行中也会显示）。不要再用文字总结、复述或提及任何 Jenkins 结果字段（包括构建号、状态、耗时、时间、链接、来源和自动标记），也不要写“结果由卡片展示”之类的说明；最终回复只保留与 Jenkins 无关的说明，除非用户明确要求额外文字报告。';

/**
 * Conversation identity for project binding. A target is never accepted as a
 * model argument: the user selects it in the Jenkins header, and runtime
 * resolution fails closed for an unbound conversation with several projects.
 */
function invocationContext(exec) {
  const agent = exec?.agent;
  const sessionId = typeof agent?.id === 'string' ? agent.id : undefined;
  const cwd = typeof agent?.session?.header?.cwd === 'string' ? agent.session.header.cwd : undefined;
  return {
    ...(sessionId === undefined ? {} : { sessionId }),
    ...(cwd === undefined ? {} : { cwd }),
  };
}

/**
 * Build definitions for the four Jenkins tools. Numeric limits are captured
 * from the loaded plugin Config, matching the Host enforcement in runtime.js.
 */
export function createToolDefinitions(runtime) {
  const limits = runtime.limits();
  const maxWaitSeconds = limits.maxWaitSeconds;
  const overheadMs = Math.max(120_000, limits.requestTimeoutMs * 4);
  const buildTimeoutMs = limits.waitTimeoutMs + overheadMs;
  const releaseTimeoutMs = limits.waitTimeoutMs * 2 + overheadMs;

  const overview = tool(
    'jenkins_overview',
    '查看当前对话绑定的 Jenkins 项目：连接、账号、版本，以及该项目的打包 Job 和部署 Job 的最新构建状态（含最新构建的 description 自动标记）；可选择一个请求同时列出顶层 Job 名称。只读操作。开始调试构建流程时先调用它；若返回 target-required，说明有多个项目但当前对话尚未选择，请让用户在 DSH 顶栏的 Jenkins 入口旁选择项目，不要猜。若 configured=false，请让用户在「设置 → Jenkins」中完成配置。',
    {
      type: 'object',
      properties: {
        includeJobs: {
          type: 'boolean',
          description: '设为 true 时同时列出 Jenkins 的顶层 Job（最多 200 个，不含文件夹内子 Job）。默认 false。',
          default: false,
        },
      },
      additionalProperties: false,
    },
    Math.max(90_000, limits.requestTimeoutMs * 4 + 15_000),
    async (args, exec) => runtime.runOverview({ includeJobs: args.includeJobs ?? false, signal: exec.signal, ...invocationContext(exec) }),
  );

  const build = tool(
    'jenkins_build',
    '触发当前对话绑定项目所属 Jenkins 连接上的一个 Job（省略 job 时使用该项目的打包 Job；也可以显式传入其他 Job 单独构建/部署，但如果该 Job 属于另一个已配置项目会被拒绝），默认等待它到达终态并返回结果。工具调用不能切换项目；需要另一个项目时，由用户在对话顶栏选择或新开对话。触发构建会真实修改 Jenkins 和后续部署环境，仅在用户明确要求构建或部署时调用。wait=true 时，构建开始后会在 Jenkins 构建描述写入 `[DSH 自动构建] …` 标记（结果中的 automationTag 给出是否成功；写入失败只警告、不重试触发；wait=false 尚未开始构建，不写标记）。返回的 status 为 SUCCESS、FAILURE、UNSTABLE、ABORTED、NOT_BUILT、CANCELLED、TIMEOUT 或 QUEUED；只有 SUCCESS 才算成功。超时不会取消 Jenkins 上仍在运行的构建。' + FINAL_REPLY_HINT,
    {
      type: 'object',
      properties: {
        job: { type: 'string', description: `${JOB_HELP} 省略时使用当前对话项目的打包 Job；不能借此切换到其他已配置项目。` },
        parameters: PARAMS_SCHEMA,
        wait: {
          type: 'boolean',
          description: '默认 true，等待构建结束再返回最终状态，并在构建开始后写入 [DSH 自动构建] 描述。设为 false 只返回已入队凭证（status=QUEUED 和 queueId），不表示构建成功，也不会等待写入自动标记。',
          default: true,
        },
        timeoutSeconds: {
          type: 'integer',
          minimum: 1,
          maximum: maxWaitSeconds,
          description: `等待构建结束的上限（秒）。默认与最大值为 ${maxWaitSeconds} 秒（来自插件配置）。`,
        },
      },
      additionalProperties: false,
    },
    buildTimeoutMs,
    async (args, exec) => runtime.runBuild({
      job: args.job,
      parameters: args.parameters ?? {},
      wait: args.wait ?? true,
      timeoutSeconds: args.timeoutSeconds,
      signal: exec.signal,
      ...invocationContext(exec),
      ...(typeof exec.callId === 'string' && exec.callId !== '' ? { callId: exec.callId } : {}),
    }),
  );

  const release = tool(
    'jenkins_release',
    '执行当前对话绑定项目的发布流程，支持两种模式；工具调用不能切换项目，需要另一个项目时由用户在对话顶栏选择或新开对话。部署 Job 留空（或与打包 Job 相同）时是单 Job 流水线：只触发打包 Job 一次并等待 SUCCESS，部署由该 Job 自身完成，返回 mode=single、deployIncluded=true、deploy=null，不会触发第二个 Job。配置了另一个部署 Job 时是两段式：先触发打包 Job 并等待 SUCCESS，只有打包成功才用该构建号触发部署 Job，再等待部署结束，返回 mode=two-stage、deployIncluded=false 及 deploy 结果。插件触发的构建开始后会把自动标记写入 Jenkins 构建描述：单 Job 为 `[DSH 自动发布] …`，两段式分别为 `[DSH 自动打包] …` 与 `[DSH 自动部署] …对应打包构建 #N`；automationTag 报告是否写入。写入失败只警告，不重试触发。会真实触发构建和部署，仅在用户明确要求发布或部署时调用。打包失败、取消或超时会立即停止，不继续触发后续阶段。两段式要求部署 Job 声明设置里指定的构建号参数（留空则不传）；缺少该参数时在触发任何构建前就返回 preflight 错误。结果中的 stage 指出结果停在 preflight、build、deploy 还是 done。' + FINAL_REPLY_HINT,
    {
      type: 'object',
      properties: {
        buildParameters: { ...PARAMS_SCHEMA, description: `${PARAMS_SCHEMA.description} 传给打包 Job。` },
        deployParameters: { ...PARAMS_SCHEMA, description: `${PARAMS_SCHEMA.description} 传给部署 Job；同名构建号参数会被本次打包成功的构建号覆盖。单 Job 模式忽略本字段。` },
        timeoutSeconds: {
          type: 'integer',
          minimum: 1,
          maximum: maxWaitSeconds,
          description: `每个阶段（打包、部署）各自的等待上限（秒），默认与最大值为 ${maxWaitSeconds} 秒。`,
        },
      },
      additionalProperties: false,
    },
    releaseTimeoutMs,
    async (args, exec) => runtime.runRelease({
      buildParameters: args.buildParameters ?? {},
      deployParameters: args.deployParameters ?? {},
      timeoutSeconds: args.timeoutSeconds,
      signal: exec.signal,
      ...invocationContext(exec),
      ...(typeof exec.callId === 'string' && exec.callId !== '' ? { callId: exec.callId } : {}),
    }),
  );

  const logs = tool(
    'jenkins_logs',
    '读取当前对话绑定项目所属 Jenkins 连接上的构建控制台日志末尾片段，用于诊断失败原因；省略 buildNumber 时读取该项目的打包 Job 最近一次构建。工具调用不能切换项目；job 属于另一个已配置项目会被拒绝。日志可能包含敏感信息，并会作为工具结果进入当前会话上下文，仅在确实需要诊断时调用。返回内容受 tailChars 限制，超大日志会报错并给出 Jenkins 链接。',
    {
      type: 'object',
      properties: {
        job: { type: 'string', description: `${JOB_HELP} 省略时使用当前对话项目的打包 Job。` },
        buildNumber: { type: 'integer', minimum: 1, description: '要读取的构建号；省略时取该 Job 的最近一次构建。' },
        tailChars: {
          type: 'integer',
          minimum: 200,
          maximum: 32_000,
          description: '返回日志末尾的最大字符数，默认 8000。',
          default: 8000,
        },
      },
      additionalProperties: false,
    },
    Math.max(120_000, limits.requestTimeoutMs * 3 + 30_000),
    async (args, exec) => runtime.runLogs({
      job: args.job,
      buildNumber: args.buildNumber,
      tailChars: args.tailChars ?? 8000,
      signal: exec.signal,
      ...invocationContext(exec),
    }),
  );

  return [overview, build, release, logs];
}

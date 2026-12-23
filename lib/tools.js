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

const JOB_HELP = 'Jenkins job full name. Use a top-level name such as `app`, or `folder/job` for a job inside a folder. Do not paste a Jenkins page URL.';
const PARAMS_SCHEMA = {
  type: 'object',
  description: 'Jenkins build parameters; values are converted to strings accepted by Jenkins forms. Only strings, finite numbers, and booleans are supported.',
  additionalProperties: { oneOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }] },
};
const FINAL_REPLY_HINT = ' The tool result is fully presented by the Jenkins native live card in the conversation (including while running). Do not summarize, restate, or mention any Jenkins result fields in text (including build number, status, duration, time, links, source, and automatic marker), and do not write that the result is shown by the card; keep the final reply limited to non-Jenkins notes unless the user explicitly asks for an additional text report.';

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
    'Inspect the Jenkins project bound to this conversation: connection, account, version, and the latest build status of the project\'s build and deploy jobs (including the automatic marker in the latest build description). Optionally list top-level Jenkins job names in the same request. Read-only. Call this first when debugging a build pipeline. If it returns target-required, the conversation has not selected a project; ask the user to choose one from the Jenkins entry in the DSH top bar, do not guess. If configured=false, ask the user to finish setup in Settings → Jenkins.',
    {
      type: 'object',
      properties: {
        includeJobs: {
          type: 'boolean',
          description: 'When true, also list top-level Jenkins jobs (up to 200; nested jobs inside folders are excluded). Defaults to false.',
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
    'Trigger a job on the Jenkins connection of the project bound to this conversation (when job is omitted, use the project\'s build job; you may pass another job for a standalone build/deploy, but a job belonging to another configured project is rejected). By default, wait for it to reach a terminal state and return the result. Tool calls cannot switch projects; if another project is needed, ask the user to choose it in the DSH top bar or start a new conversation. Triggering a build really modifies Jenkins and downstream environments; call only when the user explicitly asks to build or deploy. With wait=true, once the build starts, the plugin writes a `[DSH 自动构建] …` marker to the Jenkins build description (the result\'s automationTag reports whether it succeeded; a failed write only warns and never retries the trigger; wait=false does not start a build yet and writes no marker). status is SUCCESS, FAILURE, UNSTABLE, ABORTED, NOT_BUILT, CANCELLED, TIMEOUT, or QUEUED; only SUCCESS counts as success. A timeout does not cancel a build still running on Jenkins.' + FINAL_REPLY_HINT,
    {
      type: 'object',
      properties: {
        job: { type: 'string', description: `${JOB_HELP} When omitted, uses the current conversation project's build job; passing a job cannot switch projects.` },
        parameters: PARAMS_SCHEMA,
        wait: {
          type: 'boolean',
          description: 'Defaults to true: wait for the build to finish before returning its final status, and write the [DSH 自动构建] marker after the build starts. When false, return only the queued receipt (status=QUEUED and queueId); this does not mean the build succeeded and does not wait for the automatic marker.',
          default: true,
        },
        timeoutSeconds: {
          type: 'integer',
          minimum: 1,
          maximum: maxWaitSeconds,
          description: `Maximum time to wait for the build to finish, in seconds. Defaults to and is capped at ${maxWaitSeconds} seconds from plugin config.`,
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
    'Run the release flow for the project bound to this conversation. Two modes are supported; tool calls cannot switch projects—if another project is needed, ask the user to choose it in the DSH top bar or start a new conversation. When the deploy job is blank (or identical to the build job), this is a single-job pipeline: trigger the build job once and wait for SUCCESS; deployment is handled by that job itself; returns mode=single, deployIncluded=true, deploy=null, and never triggers a second job. When a separate deploy job is configured, this is a two-stage release: trigger the build job and wait for SUCCESS; only after packaging succeeds is the deploy job triggered with this successful build number, then wait for deployment to finish; returns mode=two-stage, deployIncluded=false, and the deploy result. Once a plugin-triggered build starts, the plugin writes automatic markers into Jenkins build descriptions: `[DSH 自动发布] …` for a single job, and `[DSH 自动打包] …` plus `[DSH 自动部署] …对应打包构建 #N` for two-stage releases; automationTag reports whether the write succeeded. A failed write only warns and never retries the trigger. This really triggers builds and deployments; call only when the user explicitly asks to release or deploy. If packaging fails, is cancelled, or times out, stop immediately and do not trigger later stages. Two-stage mode requires the deploy job to declare the build-number parameter configured in settings (blank means no parameter is sent); if it is missing, a preflight error is returned before triggering any build. stage reports whether the result stopped at preflight, build, deploy, or done.' + FINAL_REPLY_HINT,
    {
      type: 'object',
      properties: {
        buildParameters: { ...PARAMS_SCHEMA, description: `${PARAMS_SCHEMA.description} Passed to the build job.` },
        deployParameters: { ...PARAMS_SCHEMA, description: `${PARAMS_SCHEMA.description} Passed to the deploy job; a build-number parameter with the same name is overwritten by the successful build number from this package build. Ignored in single-job mode.` },
        timeoutSeconds: {
          type: 'integer',
          minimum: 1,
          maximum: maxWaitSeconds,
          description: `Maximum wait per stage (build, deploy), in seconds. Defaults to and is capped at ${maxWaitSeconds} seconds from plugin config.`,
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
    'Read the tail of a build\'s Jenkins console log on the connection of the project bound to this conversation, to diagnose failures. When buildNumber is omitted, read the latest build of the project\'s build job. Tool calls cannot switch projects; a job belonging to another configured project is rejected. Logs may contain sensitive information and will enter this conversation\'s context as the tool result; call only when diagnosis truly requires it. The returned content is limited by tailChars; oversized logs return an error with a Jenkins link.',
    {
      type: 'object',
      properties: {
        job: { type: 'string', description: `${JOB_HELP} When omitted, uses the current conversation project's build job.` },
        buildNumber: { type: 'integer', minimum: 1, description: 'Build number to read; when omitted, uses the most recent build of that job.' },
        tailChars: {
          type: 'integer',
          minimum: 200,
          maximum: 32_000,
          description: 'Maximum number of trailing characters to return; defaults to 8000.',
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

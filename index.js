/**
 * DSH Host entry for the Jenkins automation plugin.
 *
 * Volatile config fields are edited live through the Settings → Jenkins page,
 * using the profile's config editor. The API Token never lives in that config:
 * JenkinsRuntime stores and reads it through the scoped credential record.
 */

import z from '@deepseek-ai/schemastery';
import { JenkinsRuntime } from './lib/runtime.js';
import { API_PREFIX, createApiHandler } from './lib/http-api.js';
import { createToolDefinitions } from './lib/tools.js';
import { ACTIVITY_DOMAIN, JenkinsActivityStore } from './lib/activity-store.js';
import { BINDINGS_DOMAIN, JenkinsBindingStore } from './lib/binding-store.js';

export const name = 'dsh-jenkins';
export const inject = ['tools', 'webServer', 'credentials', 'configEditor', 'storageDomain', 'sessions'];

export const Config = z.object({
  schemaVersion: z.natural().default(1).volatile()
    .description('Internal configuration schema version. Version 2 stores connections and targets.'),
  connections: z.array(z.object({
    id: z.string().required(),
    name: z.string().required(),
    baseUrl: z.string().required(),
    username: z.string().required(),
  })).default([]).volatile()
    .description('Jenkins connections (server and account). API Tokens live only in the credential store.'),
  targets: z.array(z.object({
    id: z.string().required(),
    name: z.string().required(),
    connectionId: z.string().required(),
    buildJob: z.string().required(),
    deployJob: z.string().required(),
    deployBuildParam: z.string().required(),
    workspacePaths: z.array(z.string()).default([]),
  })).default([]).volatile()
    .description('Jenkins projects/pipelines. Each project selects one connection and its build/deploy jobs.'),
  baseUrl: z.string().default('')
    .description('Jenkins root URL, optionally with a reverse-proxy path. No username, token, query, or fragment.')
    .volatile(),
  username: z.string().default('')
    .description('Jenkins user id paired with the API Token for HTTP Basic authentication.')
    .volatile(),
  buildJob: z.string().default('')
    .description('Default packaging/build job full name. Use folder/job for a job inside a folder.')
    .volatile(),
  deployJob: z.string().default('')
    .description('Default deployment job full name. Triggered only after the packaging build succeeds.')
    .volatile(),
  deployBuildParam: z.string().default('BUILD_NUMBER')
    .description('Optional parameter name on the deployment job that receives the successful build number. Blank disables passing it.')
    .volatile(),
  waitTimeoutMs: z.natural().min(10_000).max(3_600_000).default(1_800_000)
    .description('Default and maximum wait per build, in milliseconds (10s–60min).'),
  pollIntervalMs: z.natural().min(50).max(60_000).default(3_000)
    .description('Queue and build polling interval in milliseconds.'),
  requestTimeoutMs: z.natural().min(1_000).max(120_000).default(20_000)
    .description('Single HTTP request timeout in milliseconds.'),
});

export async function apply(ctx, config) {
  const [domain, bindingDomain] = await Promise.all([
    ctx.storageDomain.open(ACTIVITY_DOMAIN),
    ctx.storageDomain.open(BINDINGS_DOMAIN),
  ]);
  ctx.effect(
    () => () => {
      for (const [label, store] of [['活动记录', domain], ['会话绑定', bindingDomain]]) {
        void store.close().catch((error) => console.warn(`[dsh-jenkins] 关闭${label}存储失败：${error instanceof Error ? error.message : String(error)}`));
      }
    },
    'dsh-jenkins: durable stores',
  );
  const runtime = new JenkinsRuntime(ctx, config, {
    activity: new JenkinsActivityStore(domain),
    bindings: new JenkinsBindingStore(bindingDomain),
  });

  ctx.effect(
    () => ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'anonymous',
      handler: createApiHandler({ runtime, ctx }),
    }),
    'dsh-jenkins: settings API',
  );

  for (const definition of createToolDefinitions(runtime)) {
    ctx.effect(() => ctx.tools.register(definition), `dsh-jenkins: tool ${definition.name}`);
  }
}

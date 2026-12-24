/**
 * DSH-facing Jenkins operations. This is the one implementation shared by the
 * agent tools and by the settings page's HTTP endpoints.
 */

import path from 'node:path';
import {
  JenkinsClient,
  JenkinsError,
  normalizeBaseUrl,
  normalizeJobName,
  normalizeParameterName,
  normalizeParameters,
  normalizeUsername,
  validateApiToken,
} from './jenkins-client.js';
import { HISTORY_PAGE_SIZE, MAX_HISTORY_LIMIT, presentRecord } from './activity-store.js';

/** Scoped credential record: the only place the API Token is stored. */
export const TOKEN_RECORD_KEY = 'dsh-jenkins/api-token';
const LEGACY_CONNECTION_ID = 'legacy';
const LEGACY_TARGET_ID = 'legacy';
const ID_PATTERN = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/u;
const TARGET_NAME_MAX = 120;

/** Each connection has its own token record; the migrated legacy one keeps the old key. */
export function tokenRecordKey(connectionId) {
  return connectionId === LEGACY_CONNECTION_ID
    ? TOKEN_RECORD_KEY
    : `dsh-jenkins/connections/${connectionId}/api-token`;
}

/** Human-readable Jenkins build descriptions that mark these as DSH-triggered. */
export const AUTOMATION_MARKERS = Object.freeze({
  build: '[DSH 自动构建] 由 DeepSeek Harness 自动触发，非人工操作',
  releaseSingle: '[DSH 自动发布] 由 DeepSeek Harness 自动触发（打包 + 部署，非人工操作）',
  releaseBuild: '[DSH 自动打包] 由 DeepSeek Harness 自动触发；成功后将自动部署',
  releaseDeploy: (buildNumber) => `[DSH 自动部署] 由 DeepSeek Harness 自动触发；对应打包构建 #${buildNumber}`,
});

const DEFAULT_WAIT_TIMEOUT_MS = 1_800_000;
const DEFAULT_POLL_INTERVAL_MS = 3_000;
const DEFAULT_REQUEST_TIMEOUT_MS = 20_000;
const MAX_WAIT_TIMEOUT_MS = 3_600_000;
const SETTINGS_KEYS = new Set(['connections', 'targets']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function configValue(value, fallback) {
  if (value !== null && (typeof value === 'object' || typeof value === 'function') && typeof value.get === 'function') {
    value = value.get();
  }
  return value === undefined || value === null ? fallback : value;
}

function textValue(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function numberValue(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function jobPageUrl(rawBaseUrl, job) {
  if (typeof job !== 'string' || job === '') return null;
  try {
    const root = normalizeBaseUrl(textValue(rawBaseUrl, ''));
    if (root === '') return null;
    const path = job.split('/').map((part) => `job/${encodeURIComponent(part)}`).join('/');
    return `${root}/${path}/`;
  } catch {
    return null;
  }
}

function optionalJob(raw) {
  if (typeof raw !== 'string') {
    throw new JenkinsError('JENKINS_INVALID_JOB', 'Jenkins Job 名称必须是文本。');
  }
  const value = raw.trim();
  return value === '' ? '' : normalizeJobName(value);
}

function optionalParameterName(raw) {
  if (typeof raw !== 'string') {
    throw new JenkinsError('JENKINS_INVALID_PARAMETER', '部署构建号参数名必须是文本。');
  }
  const value = raw.trim();
  return value === '' ? '' : normalizeParameterName(value);
}

function invalidArgument(message) {
  return new JenkinsError('JENKINS_INVALID_ARGUMENT', message);
}

function normalizeIdentifier(raw, label) {
  if (typeof raw !== 'string' || raw === '') {
    throw invalidArgument(`${label}缺少有效标识。`);
  }
  if (!ID_PATTERN.test(raw)) {
    throw invalidArgument(`${label}标识无效：只能使用字母、数字、下划线和连字符，且以字母开头。`);
  }
  return raw;
}

function normalizeDisplayName(raw, label) {
  if (typeof raw !== 'string') throw invalidArgument(`${label}名称必须是文本。`);
  const value = raw.trim();
  if (value === '') throw invalidArgument(`${label}名称不能为空。`);
  if (value.length > TARGET_NAME_MAX) throw invalidArgument(`${label}名称不能超过 ${TARGET_NAME_MAX} 个字符。`);
  if (/[\u0000-\u001f\u007f]/u.test(value)) throw invalidArgument(`${label}名称不能包含换行或控制字符。`);
  return value;
}

function normalizeWorkspacePaths(raw) {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw invalidArgument('工作区路径必须是字符串列表。');
  if (raw.length > 50) throw invalidArgument('一个项目最多关联 50 个工作区路径。');
  const out = [];
  for (const item of raw) {
    if (typeof item !== 'string') throw invalidArgument('工作区路径必须是文本。');
    const value = item.trim();
    if (value === '') continue;
    if (!path.isAbsolute(value)) throw invalidArgument(`工作区路径必须是绝对路径：${value}`);
    const normalized = path.resolve(value);
    if (!out.includes(normalized)) out.push(normalized);
  }
  return out;
}

function normalizeWorkspacePathsSafe(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const value = item.trim();
    if (value === '' || !path.isAbsolute(value)) continue;
    const normalized = path.resolve(value);
    if (!out.includes(normalized)) out.push(normalized);
  }
  return out;
}

function normalizedDocumentFromInput(input) {
  if (!isPlainObject(input)) throw invalidArgument('保存配置的请求格式无效。');
  for (const key of Object.keys(input)) {
    if (!SETTINGS_KEYS.has(key)) throw invalidArgument(`保存配置时收到不支持的字段：${key}`);
  }
  if (!Array.isArray(input.connections) || !Array.isArray(input.targets)) {
    throw invalidArgument('保存配置时必须同时提交 connections 和 targets 列表。');
  }
  if (input.connections.length > 100) throw invalidArgument('连接数量不能超过 100。');
  if (input.targets.length > 200) throw invalidArgument('项目数量不能超过 200。');

  const connectionIds = new Set();
  const connectionNames = new Set();
  const connections = input.connections.map((raw, index) => {
    if (!isPlainObject(raw)) throw invalidArgument(`第 ${index + 1} 条连接格式无效。`);
    const allowed = new Set(['id', 'name', 'baseUrl', 'username', 'apiToken', 'clearApiToken']);
    for (const key of Object.keys(raw)) if (!allowed.has(key)) throw invalidArgument(`连接配置包含不支持的字段：${key}`);
    const id = normalizeIdentifier(raw.id, '连接', 'conn_');
    if (connectionIds.has(id)) throw invalidArgument(`连接标识重复：${id}`);
    connectionIds.add(id);
    const name = normalizeDisplayName(raw.name, '连接');
    const folded = name.toLocaleLowerCase();
    if (connectionNames.has(folded)) throw invalidArgument(`连接名称重复：${name}`);
    connectionNames.add(folded);
    if (typeof raw.baseUrl !== 'string') throw invalidArgument(`连接“${name}”的服务器地址必须是文本。`);
    if (typeof raw.username !== 'string') throw invalidArgument(`连接“${name}”的用户名必须是文本。`);
    const apiToken = raw.apiToken === undefined ? '' : validateApiToken(raw.apiToken);
    const clearApiToken = raw.clearApiToken === true;
    if (raw.clearApiToken !== undefined && typeof raw.clearApiToken !== 'boolean') {
      throw invalidArgument('clearApiToken 必须是布尔值。');
    }
    if (clearApiToken && apiToken !== '') {
      throw invalidArgument(`连接“${name}”不能在同一次保存中既移除旧 Token 又写入新 Token。`);
    }
    return {
      id, name,
      baseUrl: normalizeBaseUrl(raw.baseUrl),
      username: normalizeUsername(raw.username),
      apiToken, clearApiToken,
    };
  });

  const targetIds = new Set();
  const targetNames = new Set();
  const targets = input.targets.map((raw, index) => {
    if (!isPlainObject(raw)) throw invalidArgument(`第 ${index + 1} 个项目格式无效。`);
    const allowed = new Set(['id', 'name', 'connectionId', 'buildJob', 'deployJob', 'deployBuildParam', 'workspacePaths']);
    for (const key of Object.keys(raw)) if (!allowed.has(key)) throw invalidArgument(`项目配置包含不支持的字段：${key}`);
    const id = normalizeIdentifier(raw.id, '项目', 'target_');
    if (targetIds.has(id)) throw invalidArgument(`项目标识重复：${id}`);
    targetIds.add(id);
    const name = normalizeDisplayName(raw.name, '项目');
    const folded = name.toLocaleLowerCase();
    if (targetNames.has(folded)) throw invalidArgument(`项目名称重复：${name}`);
    targetNames.add(folded);
    if (typeof raw.connectionId !== 'string' || !connectionIds.has(raw.connectionId)) {
      throw invalidArgument(`项目“${name}”引用的 Jenkins 连接不存在。`);
    }
    if (typeof raw.buildJob !== 'string' || typeof raw.deployJob !== 'string' || typeof raw.deployBuildParam !== 'string') {
      throw invalidArgument(`项目“${name}”的 Job 与参数配置必须是文本。`);
    }
    return {
      id, name,
      connectionId: raw.connectionId,
      buildJob: optionalJob(raw.buildJob),
      deployJob: optionalJob(raw.deployJob),
      deployBuildParam: optionalParameterName(raw.deployBuildParam),
      workspacePaths: normalizeWorkspacePaths(raw.workspacePaths),
    };
  });

  return { connections, targets };
}

/**
 * Runtime state for one loaded plugin instance. Live fields (URL, username,
 * and job defaults) are volatile Config getters, so saved values apply to the
 * next tool call without reloading the plugin. The token is read afresh from
 * the credential record for every Jenkins operation.
 */
export class JenkinsRuntime {
  #activitySync = new Map();
  #activityRefreshes = new Map();
  #configuredCache = new Map();

  constructor(ctx, config, { activity = null, bindings = null } = {}) {
    this.ctx = ctx;
    this.config = config;
    this.activity = activity;
    this.bindings = bindings;
  }

  #value(name, fallback) {
    return configValue(this.config?.[name], fallback);
  }

  #legacyFields() {
    return {
      baseUrl: textValue(this.#value('baseUrl', ''), ''),
      username: textValue(this.#value('username', ''), ''),
      buildJob: textValue(this.#value('buildJob', ''), ''),
      deployJob: textValue(this.#value('deployJob', ''), ''),
      deployBuildParam: textValue(this.#value('deployBuildParam', 'BUILD_NUMBER'), 'BUILD_NUMBER'),
    };
  }

  /** Read the active schema, projecting the old single-connection fields as one virtual project. */
  #rawDocument() {
    const version = numberValue(this.#value('schemaVersion', 1), 1);
    if (version >= 2) {
      const rawConnections = this.#value('connections', []);
      const rawTargets = this.#value('targets', []);
      return {
        connections: (Array.isArray(rawConnections) ? rawConnections : []).filter(isPlainObject).map((raw) => ({
          id: raw.id, name: raw.name, baseUrl: raw.baseUrl, username: raw.username,
        })),
        targets: (Array.isArray(rawTargets) ? rawTargets : []).filter(isPlainObject).map((raw) => ({
          id: raw.id, name: raw.name, connectionId: raw.connectionId,
          buildJob: raw.buildJob, deployJob: raw.deployJob, deployBuildParam: raw.deployBuildParam,
          workspacePaths: Array.isArray(raw.workspacePaths) ? raw.workspacePaths.filter((item) => typeof item === 'string') : [],
        })),
        legacy: false,
      };
    }
    const fields = this.#legacyFields();
    // A fresh install used to ship an empty legacy-shaped config. Projecting
    // that as a "default connection/project" made unconfigured placeholders
    // appear selectable in the conversation menu. Only migrate when some real
    // legacy content exists; deployBuildParam alone is just the old default.
    if ([fields.baseUrl, fields.username, fields.buildJob, fields.deployJob].every((value) => value.trim() === '')) {
      return { connections: [], targets: [], legacy: false };
    }
    return {
      connections: [{
        id: LEGACY_CONNECTION_ID, name: '默认连接',
        baseUrl: fields.baseUrl, username: fields.username,
      }],
      targets: [{
        id: LEGACY_TARGET_ID, name: '默认项目', connectionId: LEGACY_CONNECTION_ID,
        buildJob: fields.buildJob, deployJob: fields.deployJob, deployBuildParam: fields.deployBuildParam,
        workspacePaths: [],
      }],
      legacy: true,
    };
  }

  /** Strict canonical model for Jenkins operations; malformed manual config fails loudly. */
  #canonicalDocument(raw = this.#rawDocument()) {
    const connections = raw.connections.map((connection) => {
      const id = normalizeIdentifier(connection.id, '连接');
      const name = normalizeDisplayName(connection.name, '连接');
      if (typeof connection.baseUrl !== 'string' || typeof connection.username !== 'string') {
        throw invalidArgument(`连接“${name}”的服务器地址和用户名必须是文本。`);
      }
      return {
        id, name,
        baseUrl: normalizeBaseUrl(connection.baseUrl),
        username: normalizeUsername(connection.username),
      };
    });
    const connectionIds = new Set(connections.map((connection) => connection.id));
    const targets = raw.targets.map((target) => {
      const id = normalizeIdentifier(target.id, '项目');
      const name = normalizeDisplayName(target.name, '项目');
      if (!connectionIds.has(target.connectionId)) {
        throw invalidArgument(`项目“${name}”引用的 Jenkins 连接不存在。`);
      }
      if (typeof target.buildJob !== 'string' || typeof target.deployJob !== 'string' || typeof target.deployBuildParam !== 'string') {
        throw invalidArgument(`项目“${name}”的 Job 与参数配置必须是文本。`);
      }
      return {
        id, name,
        connectionId: target.connectionId,
        buildJob: optionalJob(target.buildJob),
        deployJob: optionalJob(target.deployJob),
        deployBuildParam: typeof target.deployBuildParam === 'string' ? target.deployBuildParam : '',
        workspacePaths: normalizeWorkspacePaths(target.workspacePaths),
      };
    });
    return { connections, targets };
  }

  /** Timeouts are fixed at load time; they are not edited by the settings page. */
  limits() {
    const waitTimeoutMs = numberValue(this.#value('waitTimeoutMs', DEFAULT_WAIT_TIMEOUT_MS), DEFAULT_WAIT_TIMEOUT_MS);
    const pollIntervalMs = numberValue(this.#value('pollIntervalMs', DEFAULT_POLL_INTERVAL_MS), DEFAULT_POLL_INTERVAL_MS);
    const requestTimeoutMs = numberValue(this.#value('requestTimeoutMs', DEFAULT_REQUEST_TIMEOUT_MS), DEFAULT_REQUEST_TIMEOUT_MS);
    return {
      waitTimeoutMs,
      maxWaitSeconds: Math.floor(waitTimeoutMs / 1000),
      pollIntervalMs,
      requestTimeoutMs,
    };
  }

  #credentialStore() {
    const credentials = this.ctx.credentials;
    if (credentials === undefined || credentials === null) {
      throw new JenkinsError('JENKINS_CREDENTIALS_UNAVAILABLE', '当前 DSH 配置没有凭据库，无法保存或读取 Jenkins API Token。');
    }
    return credentials;
  }

  async #readToken(connectionId) {
    let record;
    try {
      record = await this.#credentialStore().readRecord(tokenRecordKey(connectionId));
    } catch (error) {
      throw new JenkinsError('JENKINS_TOKEN_READ_FAILED', `无法从凭据库读取 Jenkins API Token：${errorMessage(error)}`, { cause: error });
    }
    if (record?.kind === 'api-key' && typeof record.key === 'string' && record.key.trim() !== '') return record.key;
    return '';
  }

  /** UI-safe view: never contains the token or a token-derived value. */
  async getSettingsView() {
    const raw = this.#rawDocument();
    const credentials = this.#credentialStore();
    const tokenInfos = await Promise.all(raw.connections.map(async (connection) => {
      if (typeof connection.id !== 'string' || connection.id === '') return { tokenInfo: null, error: true };
      try {
        return { tokenInfo: await credentials.describeRecord(tokenRecordKey(connection.id)), error: false };
      } catch (error) {
        throw new JenkinsError('JENKINS_TOKEN_READ_FAILED', `无法从凭据库读取 Jenkins API Token 的状态：${errorMessage(error)}`, { cause: error });
      }
    }));

    const connections = raw.connections.map((rawConnection, index) => {
      const id = typeof rawConnection.id === 'string' ? rawConnection.id : '';
      const name = typeof rawConnection.name === 'string' && rawConnection.name.trim() !== ''
        ? rawConnection.name.trim() : (id || '未命名连接');
      const rawBaseUrl = typeof rawConnection.baseUrl === 'string' ? rawConnection.baseUrl : '';
      const rawUsername = typeof rawConnection.username === 'string' ? rawConnection.username : '';
      let baseUrl = rawBaseUrl;
      let username = rawUsername;
      let baseUrlValid = true;
      let usernameValid = true;
      try { baseUrl = normalizeBaseUrl(rawBaseUrl); } catch { baseUrlValid = false; }
      try { username = normalizeUsername(rawUsername); } catch { usernameValid = false; }
      const tokenConfigured = tokenInfos[index]?.tokenInfo?.configured === true;
      const tokenWritable = tokenInfos[index]?.tokenInfo?.writable !== false;
      const configured = baseUrlValid && usernameValid && baseUrl !== '' && username !== '' && tokenConfigured;
      return {
        id, name: name, baseUrl, username,
        apiTokenConfigured: tokenConfigured, tokenWritable,
        baseUrlValid, usernameValid, configured,
        ...(raw.legacy ? { legacy: true } : {}),
      };
    });
    const byId = new Map(connections.map((connection) => [connection.id, connection]));
    const targets = raw.targets.map((rawTarget) => {
      const id = typeof rawTarget.id === 'string' ? rawTarget.id : '';
      const name = typeof rawTarget.name === 'string' && rawTarget.name.trim() !== ''
        ? rawTarget.name.trim() : (id || '未命名项目');
      const connectionId = typeof rawTarget.connectionId === 'string' ? rawTarget.connectionId : '';
      const connection = byId.get(connectionId);
      const rawBuildJob = typeof rawTarget.buildJob === 'string' ? rawTarget.buildJob : '';
      const rawDeployJob = typeof rawTarget.deployJob === 'string' ? rawTarget.deployJob : '';
      const rawDeployBuildParam = typeof rawTarget.deployBuildParam === 'string'
        ? rawTarget.deployBuildParam : 'BUILD_NUMBER';
      let buildJob = rawBuildJob;
      let deployJob = rawDeployJob;
      let deployBuildParam = rawDeployBuildParam;
      let buildJobValid = true;
      let deployJobValid = true;
      let deployBuildParamValid = true;
      try { buildJob = optionalJob(rawBuildJob); } catch { buildJobValid = false; }
      try { deployJob = optionalJob(rawDeployJob); } catch { deployJobValid = false; }
      try { deployBuildParam = optionalParameterName(rawDeployBuildParam); } catch { deployBuildParamValid = false; }
      const workspacePaths = normalizeWorkspacePathsSafe(rawTarget.workspacePaths);
      const valid = connection !== undefined && connection.id !== '' && buildJobValid
        && deployJobValid && deployBuildParamValid;
      const configured = valid && connection.configured && buildJob !== '';
      return {
        id, name, connectionId,
        buildJob, deployJob, deployBuildParam, workspacePaths,
        connectionValid: connection !== undefined && connection.id !== '',
        buildJobValid, deployJobValid, deployBuildParamValid,
        configured,
        ...(raw.legacy ? { legacy: true } : {}),
      };
    });
    return {
      connections,
      targets,
      configured: targets.some((target) => target.configured),
    };
  }

  /**
   * Persist non-secret fields through the profile's config editor and the
   * token through the scoped credential record. A blank token draft keeps the
   * stored token; removing it requires clearApiToken=true.
   */
  async saveSettings(input) {
    const previous = this.#rawDocument();
    const next = normalizedDocumentFromInput(input);
    const ctx = this.ctx;
    const editor = ctx.configEditor;
    const entry = ctx.fiber?.entry;
    if (editor === undefined || editor === null || entry === undefined) {
      throw new JenkinsError('JENKINS_CONFIG_UNAVAILABLE', '当前 DSH 配置不允许写入 Jenkins 插件配置；请检查配置编辑器是否已加载。');
    }
    const storedConnections = next.connections.map(({ apiToken: _apiToken, clearApiToken: _clearApiToken, ...connection }) => connection);
    try {
      await editor.edit(entry, (raw) => ({
        ...raw,
        schemaVersion: 2,
        connections: storedConnections,
        targets: next.targets,
        baseUrl: '', username: '', buildJob: '', deployJob: '', deployBuildParam: '',
      }));
    } catch (error) {
      throw new JenkinsError('JENKINS_CONFIG_SAVE_FAILED', `无法保存 Jenkins 连接和项目设置：${errorMessage(error)}`, { cause: error });
    }

    const credentials = this.#credentialStore();
    for (const connection of next.connections) {
      const key = tokenRecordKey(connection.id);
      if (connection.clearApiToken) {
        try {
          await credentials.deleteRecord(key);
        } catch (error) {
          throw new JenkinsError('JENKINS_TOKEN_DELETE_FAILED', `连接设置已保存，但从凭据库移除连接“${connection.name}”的 API Token 失败：${errorMessage(error)}`, { cause: error });
        }
      } else if (connection.apiToken !== '') {
        try {
          await credentials.modifyRecord(key, async () => ({ kind: 'api-key', key: connection.apiToken }));
        } catch (error) {
          throw new JenkinsError('JENKINS_TOKEN_SAVE_FAILED', `连接设置已保存，但连接“${connection.name}”的 API Token 未能保存到凭据库：${errorMessage(error)}`, { cause: error });
        }
      }
    }
    const keptIds = new Set(next.connections.map((connection) => connection.id));
    for (const oldConnection of previous.connections) {
      if (keptIds.has(oldConnection.id)) continue;
      try {
        await credentials.deleteRecord(tokenRecordKey(oldConnection.id));
      } catch (error) {
        throw new JenkinsError('JENKINS_TOKEN_DELETE_FAILED', `连接配置已保存，但移除已删除连接的旧 API Token 失败：${errorMessage(error)}`, { cause: error });
      }
    }
    if (this.bindings !== null) {
      try { await this.bindings.retainTargets(new Set(next.targets.map((target) => target.id))); }
      catch (error) { console.warn(`[dsh-jenkins] 未能清理已删除项目的对话绑定：${errorMessage(error)}`); }
    }
    this.#configuredCache.clear();
    return this.getSettingsView();
  }

  async #client(connection) {
    const baseUrl = connection.baseUrl;
    const username = connection.username;
    const apiToken = await this.#readToken(connection.id);
    const missing = [];
    if (baseUrl === '') missing.push('服务器地址');
    if (username === '') missing.push('用户名');
    if (apiToken === '') missing.push('API Token');
    if (missing.length > 0) {
      throw new JenkinsError(
        'JENKINS_NOT_CONFIGURED',
        `Jenkins 连接“${connection.name}”尚未配置完整：缺少${missing.join('、')}。请在 DSH 的「设置 → Jenkins」中填写并保存。`,
      );
    }
    const limits = this.limits();
    return new JenkinsClient({
      baseUrl,
      username,
      apiToken,
      requestTimeoutMs: limits.requestTimeoutMs,
      pollIntervalMs: limits.pollIntervalMs,
    });
  }

  #sessionCwd(sessionId) {
    if (typeof sessionId !== 'string' || sessionId === '') return undefined;
    try {
      const session = this.ctx.sessions?.get(sessionId);
      return typeof session?.header?.cwd === 'string' ? session.header.cwd : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * Resolve the conversation's project. An explicit target id is for internal
   * runtime calls/tests only; tools and the settings API never offer an agent
   * argument for switching targets. If several projects remain possible, fail
   * closed instead of choosing one for a real build.
   */
  async #resolveTarget({ sessionId, cwd, targetId } = {}) {
    const document = this.#canonicalDocument();
    let target;
    let source = null;
    if (typeof targetId === 'string' && targetId !== '') {
      target = document.targets.find((candidate) => candidate.id === targetId);
      if (target === undefined) {
        throw new JenkinsError('JENKINS_TARGET_NOT_FOUND', '选择的 Jenkins 项目不存在，可能已被删除。', {
          details: { targets: document.targets.map((candidate) => ({ id: candidate.id, name: candidate.name })) },
        });
      }
      source = 'explicit';
    }
    if (target === undefined && typeof sessionId === 'string' && sessionId !== '' && this.bindings !== null) {
      const bound = this.bindings.targetFor(sessionId);
      if (bound !== null) {
        const matched = document.targets.find((candidate) => candidate.id === bound);
        if (matched !== undefined) {
          target = matched;
          source = 'binding';
        } else {
          try { await this.bindings.markInvalidated(sessionId); } catch (error) {
            console.warn(`[dsh-jenkins] 未能记录失效的 Jenkins 项目绑定：${errorMessage(error)}`);
          }
          throw new JenkinsError(
            'JENKINS_TARGET_INVALIDATED',
            '原绑定的 Jenkins 项目已失效，请在 DSH 顶栏重新选择项目，或在「设置 → Jenkins」修复配置。',
            { details: { reason: 'invalidated', targets: document.targets.map((candidate) => ({ id: candidate.id, name: candidate.name })) } },
          );
        }
      } else if (this.bindings.isExplicitlyUnbound(sessionId)) {
        if (this.bindings.isInvalidated(sessionId)) {
          throw new JenkinsError(
            'JENKINS_TARGET_INVALIDATED',
            '原绑定的 Jenkins 项目已失效，请在 DSH 顶栏重新选择项目，或在「设置 → Jenkins」修复配置。',
            { details: { reason: 'invalidated', targets: document.targets.map((candidate) => ({ id: candidate.id, name: candidate.name })) } },
          );
        }
        throw new JenkinsError(
          'JENKINS_TARGET_DETACHED',
          '当前对话已解除 Jenkins 项目关联，请在 DSH 顶栏的 Jenkins 入口选择项目后再操作。',
          { details: { reason: 'detached', targets: document.targets.map((candidate) => ({ id: candidate.id, name: candidate.name })) } },
        );
      }
    }
    const effectiveCwd = typeof cwd === 'string' && cwd !== ''
      ? path.resolve(cwd) : this.#sessionCwd(sessionId);
    if (target === undefined && typeof effectiveCwd === 'string' && effectiveCwd !== '') {
      let matches = document.targets.filter((candidate) => candidate.workspacePaths.includes(effectiveCwd));
      if (matches.length > 0) {
        // Unconfigured projects may keep stale workspace hints, but must not
        // silently claim a conversation.
        const view = await this.getSettingsView();
        const configured = new Set(view.targets.filter((item) => item.configured === true).map((item) => item.id));
        matches = matches.filter((candidate) => configured.has(candidate.id));
      }
      if (matches.length === 1) {
        target = matches[0];
        source = 'workspace';
        if (typeof sessionId === 'string' && sessionId !== '' && this.bindings !== null) {
          try { await this.bindings.set(sessionId, target.id); } catch (error) {
            console.warn(`[dsh-jenkins] 未能记录工作区自动匹配的 Jenkins 项目：${errorMessage(error)}`);
          }
        }
      } else if (matches.length > 1) {
        throw new JenkinsError(
          'JENKINS_TARGET_REQUIRED',
          `当前工作区匹配到多个 Jenkins 项目（${matches.map((candidate) => candidate.name).join('、')}），请在 DSH 顶栏 Jenkins 入口旁选择当前对话要使用的项目。`,
          { details: { reason: 'ambiguous', targets: matches.map((candidate) => ({ id: candidate.id, name: candidate.name })) } },
        );
      }
    }
    if (target === undefined) {
      if (document.targets.length === 0) {
        throw new JenkinsError('JENKINS_NO_TARGETS', '尚未配置 Jenkins 项目。请先在 DSH 的「设置 → Jenkins」中添加连接和项目。');
      }
      const hasConversation = typeof sessionId === 'string' && sessionId !== '';
      // A conversation must explicitly choose its project, even when only one
      // exists. The convenience fallback is only for direct runtime calls that
      // have no conversation identity at all (never shown in a conversation UI).
      if (document.targets.length === 1 && !hasConversation) {
        target = document.targets[0];
        source = 'single';
      } else {
        const onlyHint = document.targets.length === 1
          ? `即使只配置了一个项目，也需要先选择“${document.targets[0].name}”。` : '';
        throw new JenkinsError(
          'JENKINS_TARGET_REQUIRED',
          `当前对话尚未选择 Jenkins 项目。${onlyHint}请在 DSH 顶栏的 Jenkins 入口选择要使用的项目。`,
          {
            details: {
              reason: document.targets.length === 1 ? 'unbound' : 'multiple',
              targets: document.targets.map((candidate) => ({ id: candidate.id, name: candidate.name })),
            },
          },
        );
      }
    }
    const connection = document.connections.find((candidate) => candidate.id === target.connectionId);
    if (connection === undefined) {
      if (source === 'binding' && typeof sessionId === 'string' && sessionId !== '' && this.bindings !== null) {
        try { await this.bindings.markInvalidated(sessionId); } catch (error) {
          console.warn(`[dsh-jenkins] 未能记录失效的 Jenkins 项目绑定：${errorMessage(error)}`);
        }
        throw new JenkinsError('JENKINS_TARGET_INVALIDATED', `原绑定的项目“${target.name}”所属 Jenkins 连接已不存在，请重新选择项目或在「设置 → Jenkins」修复配置。`);
      }
      throw new JenkinsError('JENKINS_TARGET_NOT_FOUND', `项目“${target.name}”所属的 Jenkins 连接不存在。`);
    }
    return { document, target, connection, source };
  }

  #targetRef(target) {
    return { id: target.id, name: target.name };
  }

  async #publicTargets() {
    const view = await this.getSettingsView();
    const connectionNames = new Map(view.connections.map((connection) => [connection.id, connection.name]));
    return view.targets.map((target) => ({
      id: target.id, name: target.name, connectionId: target.connectionId,
      connectionName: connectionNames.get(target.connectionId) ?? '',
      configured: target.configured, buildJob: target.buildJob, deployJob: target.deployJob,
    }));
  }

  /** UI view of the conversation's current project (the client binds only by explicit user action). */
  async getSessionTargetView({ sessionId, cwd } = {}) {
    const view = await this.getSettingsView();
    try {
      const resolved = await this.#resolveTarget({ sessionId, cwd });
      const targetView = view.targets.find((item) => item.id === resolved.target.id);
      if (targetView?.configured !== true) {
        if (typeof sessionId === 'string' && sessionId !== '' && this.bindings !== null
          && this.bindings.targetFor(sessionId) === resolved.target.id) {
          try {
            await this.bindings.markInvalidated(sessionId);
          } catch (error) {
            console.warn(`[dsh-jenkins] 未能记录失效的 Jenkins 项目绑定：${errorMessage(error)}`);
          }
        }
        return {
          target: null, source: null, reason: 'JENKINS_TARGET_NOT_CONFIGURED',
          message: '当前对话绑定的 Jenkins 项目已不可用，请重新选择项目或修复 Jenkins 配置。',
          targets: view.targets, configured: view.configured, targetDetached: false, targetInvalidated: true,
        };
      }
      return {
        target: { ...this.#targetRef(resolved.target), configured: true },
        source: resolved.source,
        targets: view.targets,
        configured: view.configured,
      };
    } catch (error) {
      if (error instanceof JenkinsError && (error.code === 'JENKINS_TARGET_REQUIRED'
        || error.code === 'JENKINS_NO_TARGETS' || error.code === 'JENKINS_TARGET_NOT_FOUND'
        || error.code === 'JENKINS_TARGET_DETACHED' || error.code === 'JENKINS_TARGET_INVALIDATED')) {
        return {
          target: null, source: null, reason: error.code, message: error.message, targets: view.targets,
          configured: view.configured, targetDetached: error.code === 'JENKINS_TARGET_DETACHED',
          targetInvalidated: error.code === 'JENKINS_TARGET_INVALIDATED',
        };
      }
      throw error;
    }
  }

  async setSessionTarget({ sessionId, targetId } = {}) {
    if (typeof sessionId !== 'string' || sessionId === '') throw invalidArgument('缺少会话标识，无法选择 Jenkins 项目。');
    if (targetId !== null && (typeof targetId !== 'string' || targetId === '')) {
      throw invalidArgument('缺少要选择的 Jenkins 项目。');
    }
    if (this.bindings === null) {
      throw new JenkinsError('JENKINS_BINDING_STORE_FAILED', '当前配置没有可用的会话项目绑定存储。');
    }
    if (targetId === null) {
      await this.bindings.setUnbound(sessionId);
      return { sessionId, targetId: null, targetName: null, unbound: true };
    }
    const document = this.#canonicalDocument();
    const target = document.targets.find((candidate) => candidate.id === targetId);
    if (target === undefined) {
      throw new JenkinsError('JENKINS_TARGET_NOT_FOUND', '选择的 Jenkins 项目不存在，可能已被删除。');
    }
    const view = await this.getSettingsView();
    const configured = view.targets.find((item) => item.id === target.id)?.configured === true;
    if (!configured) {
      throw new JenkinsError('JENKINS_TARGET_NOT_CONFIGURED', '选择的 Jenkins 项目尚未配置完整，请先在「设置 → Jenkins」中补充连接与 Job。');
    }
    await this.bindings.set(sessionId, target.id);
    return { sessionId, targetId: target.id, targetName: target.name };
  }

  async testConnection({ connectionId, signal } = {}) {
    let connection;
    if (typeof connectionId === 'string' && connectionId !== '') {
      const document = this.#canonicalDocument();
      connection = document.connections.find((candidate) => candidate.id === connectionId);
      if (connection === undefined) {
        throw new JenkinsError('JENKINS_CONNECTION_NOT_FOUND', '选择的 Jenkins 连接不存在，可能已被删除。');
      }
    } else {
      const resolved = await this.#resolveTarget({});
      connection = resolved.connection;
    }
    const client = await this.#client(connection);
    return client.testConnection({ signal });
  }

  async runOverview({ includeJobs = false, signal, sessionId, cwd, targetId } = {}) {
    if (typeof includeJobs !== 'boolean') {
      throw new JenkinsError('JENKINS_INVALID_ARGUMENT', 'includeJobs 必须是布尔值。');
    }
    let resolved;
    try {
      resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    } catch (error) {
      if (error instanceof JenkinsError && (error.code === 'JENKINS_TARGET_REQUIRED'
        || error.code === 'JENKINS_NO_TARGETS' || error.code === 'JENKINS_TARGET_NOT_FOUND'
        || error.code === 'JENKINS_TARGET_DETACHED' || error.code === 'JENKINS_TARGET_INVALIDATED')) {
        return {
          configured: false, reason: error.code, message: error.message,
          targets: await this.#publicTargets(),
          targetInvalidated: error.code === 'JENKINS_TARGET_INVALIDATED',
        };
      }
      throw error;
    }
    const { target, connection } = resolved;
    let client;
    try {
      client = await this.#client(connection);
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_NOT_CONFIGURED') {
        return { configured: false, reason: 'not_configured', target: this.#targetRef(target), message: error.message };
      }
      throw error;
    }
    const server = await client.testConnection({ signal });
    const fields = target;
    const jobSummary = async (name) => {
      if (name.trim() === '') return null;
      let canonical;
      try {
        canonical = normalizeJobName(name);
      } catch (error) {
        return { ok: false, error: { code: error.code ?? 'JENKINS_INVALID_JOB', message: errorMessage(error) } };
      }
      try {
        const info = await client.getJob(canonical, { signal });
        return { ok: true, ...info };
      } catch (error) {
        if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
        if (error instanceof JenkinsError) {
          return { ok: false, job: canonical, error: { code: error.code, message: error.message } };
        }
        throw error;
      }
    };
    const [buildJob, deployJob] = await Promise.all([jobSummary(fields.buildJob), jobSummary(fields.deployJob)]);
    const result = {
      configured: true,
      target: this.#targetRef(target),
      server,
      buildJob,
      deployJob,
      waitTimeoutSeconds: this.limits().maxWaitSeconds,
    };
    if (includeJobs) {
      const listed = await client.listJobs({ signal });
      result.jobs = listed.jobs;
      result.jobsTruncated = listed.truncated;
      result.jobsTotal = listed.total;
    }
    return result;
  }

  #timeoutFor(timeoutSeconds) {
    const limits = this.limits();
    if (timeoutSeconds === undefined || timeoutSeconds === null) return limits.waitTimeoutMs;
    if (!Number.isInteger(timeoutSeconds) || timeoutSeconds < 1) {
      throw new JenkinsError('JENKINS_INVALID_ARGUMENT', 'timeoutSeconds 必须是正整数。');
    }
    if (timeoutSeconds > limits.maxWaitSeconds) {
      throw new JenkinsError('JENKINS_INVALID_ARGUMENT', `timeoutSeconds 不能超过配置的等待上限 ${limits.maxWaitSeconds} 秒。`);
    }
    return timeoutSeconds * 1000;
  }

  #assertJobAllowed(document, target, job) {
    const ownJobs = [target.buildJob, target.deployJob];
    const owner = document.targets.find((candidate) => candidate.id !== target.id
      && (candidate.buildJob === job || candidate.deployJob === job));
    if (owner !== undefined && !ownJobs.includes(job)) {
      throw new JenkinsError(
        'JENKINS_JOB_TARGET_MISMATCH',
        `Job“${job}”属于项目“${owner.name}”，不属于当前对话的项目“${target.name}”。请在对应项目的对话中操作，或在顶栏显式切换当前项目。`,
        { details: { target: this.#targetRef(target), jobOwner: this.#targetRef(owner) } },
      );
    }
  }

  async runBuild({ job, parameters = {}, wait = true, timeoutSeconds, signal, callId, sessionId, cwd, targetId } = {}) {
    if (typeof wait !== 'boolean') throw new JenkinsError('JENKINS_INVALID_ARGUMENT', 'wait 必须是布尔值。');
    const normalizedParams = normalizeParameters(parameters);
    const timeoutMs = this.#timeoutFor(timeoutSeconds);
    const resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    const { document, target: project, connection } = resolved;
    let target;
    const rawJob = job === undefined ? project.buildJob : job;
    if (typeof rawJob !== 'string' || rawJob.trim() === '') {
      throw new JenkinsError('JENKINS_JOB_REQUIRED', `没有指定 Jenkins Job：请传入 job，或在「设置 → Jenkins」的项目“${project.name}”中填写打包 Job。`);
    }
    target = normalizeJobName(rawJob);
    this.#assertJobAllowed(document, project, target);
    const client = await this.#client(connection);
    await this.#safeActivity((activity) => activity.trackJob(target, connection.id));
    const activityContext = {
      tool: 'jenkins_build', connectionId: connection.id,
      ...(typeof callId === 'string' && callId !== '' ? { callId } : {}),
    };
    const result = await client.build(target, normalizedParams, {
      wait, timeoutMs, signal, requestTimeoutMs: this.limits().requestTimeoutMs,
      buildDescription: AUTOMATION_MARKERS.build,
      onEvent: (event) => this.#observeToolEvent(activityContext, event),
    });
    await this.#recordToolOutcome(activityContext, result);
    return result !== null && typeof result === 'object' && !Array.isArray(result)
      ? { ...result, target: this.#targetRef(project) } : result;
  }

  async runRelease({ buildParameters = {}, deployParameters = {}, timeoutSeconds, signal, callId, sessionId, cwd, targetId } = {}) {
    const timeoutMs = this.#timeoutFor(timeoutSeconds);
    const resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    const { target: project, connection } = resolved;
    const fields = project;
    if (fields.buildJob.trim() === '') {
      throw new JenkinsError(
        'JENKINS_JOB_REQUIRED',
        `自动发布需要配置打包 Job。请到「设置 → Jenkins」的项目“${project.name}”中填写；如果部署由同一个流水线完成，部署 Job 留空即可。`,
      );
    }
    const buildJob = normalizeJobName(fields.buildJob);
    const deployJobText = fields.deployJob.trim();
    const deployJob = deployJobText === '' ? '' : normalizeJobName(deployJobText);
    // Single-job pipelines ignore the deploy build-number parameter entirely.
    // Two-stage pipelines (a different deploy Job) validate it as before.
    const deployBuildParam = deployJob === '' || deployJob === buildJob
      ? ''
      : optionalParameterName(fields.deployBuildParam);
    const singleJob = deployJob === '' || deployJob === buildJob;
    const client = await this.#client(connection);
    await this.#safeActivity(async (activity) => {
      await activity.trackJob(buildJob, connection.id);
      if (deployJob !== '' && deployJob !== buildJob) await activity.trackJob(deployJob, connection.id);
    });
    const activityContext = {
      tool: 'jenkins_release', connectionId: connection.id,
      ...(typeof callId === 'string' && callId !== '' ? { callId } : {}),
    };
    const result = await client.runRelease({
      buildJob,
      deployJob,
      deployBuildParam,
      buildParameters,
      deployParameters,
      timeoutMs,
      signal,
      requestTimeoutMs: this.limits().requestTimeoutMs,
      buildDescription: singleJob ? AUTOMATION_MARKERS.releaseSingle : AUTOMATION_MARKERS.releaseBuild,
      deployDescription: singleJob ? '' : AUTOMATION_MARKERS.releaseDeploy,
      onEvent: (event) => this.#observeToolEvent(activityContext, event),
    });
    await this.#recordToolOutcome(activityContext, result);
    return result !== null && typeof result === 'object' && !Array.isArray(result)
      ? { ...result, target: this.#targetRef(project) } : result;
  }

  async runLogs({ job, buildNumber, tailChars = 8000, signal, sessionId, cwd, targetId } = {}) {
    if (tailChars !== undefined && tailChars !== null
      && (!Number.isInteger(tailChars) || tailChars < 200 || tailChars > 32_000)) {
      throw new JenkinsError('JENKINS_INVALID_ARGUMENT', 'tailChars 必须是 200–32000 之间的整数。');
    }
    if (buildNumber !== undefined && buildNumber !== null && (!Number.isInteger(buildNumber) || buildNumber < 1)) {
      throw new JenkinsError('JENKINS_INVALID_ARGUMENT', 'buildNumber 必须是正整数。');
    }
    const resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    const { document, target: project, connection } = resolved;
    const rawJob = job === undefined ? project.buildJob : job;
    if (typeof rawJob !== 'string' || rawJob.trim() === '') {
      throw new JenkinsError('JENKINS_JOB_REQUIRED', `没有指定 Jenkins Job：请传入 job，或在「设置 → Jenkins」的项目“${project.name}”中填写打包 Job。`);
    }
    const target = normalizeJobName(rawJob);
    this.#assertJobAllowed(document, project, target);
    const client = await this.#client(connection);
    const result = await client.getLogs(target, buildNumber ?? undefined, { tailChars, signal });
    return result !== null && typeof result === 'object' && !Array.isArray(result)
      ? { ...result, target: this.#targetRef(project) } : result;
  }

  /**
   * Local-only activity view. This never contacts Jenkins, so rendering the
   * header entry and polling for live badge changes stays cheap.
   */
  async getActivitySnapshot({ job, limit = HISTORY_PAGE_SIZE, sessionId, cwd, targetId } = {}) {
    const pageSize = this.#historyLimit(limit);
    const emptyBase = {
      configured: false,
      jobs: [],
      defaultJob: null,
      job: null,
      jobUrl: null,
      active: [],
      history: [],
      hasMore: false,
      activeCount: 0,
      revision: this.activity?.revision ?? 0,
      sync: null,
      limits: {
        default: HISTORY_PAGE_SIZE,
        max: MAX_HISTORY_LIMIT,
        step: HISTORY_PAGE_SIZE,
      },
      pollIntervalMs: this.limits().pollIntervalMs,
    };
    let resolved;
    try {
      resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    } catch (error) {
      if (error instanceof JenkinsError && (error.code === 'JENKINS_TARGET_REQUIRED'
        || error.code === 'JENKINS_NO_TARGETS' || error.code === 'JENKINS_TARGET_NOT_FOUND'
        || error.code === 'JENKINS_TARGET_DETACHED' || error.code === 'JENKINS_TARGET_INVALIDATED')) {
        const targets = await this.#publicTargets();
        return {
          ...emptyBase,
          target: null,
          targets,
          targetRequired: true,
          reason: error.code,
          message: error.message,
          targetDetached: error.code === 'JENKINS_TARGET_DETACHED',
          targetInvalidated: error.code === 'JENKINS_TARGET_INVALIDATED',
        };
      }
      throw error;
    }
    const { document, target: project, connection } = resolved;
    const settingsView = await this.getSettingsView();
    if (settingsView.targets.find((item) => item.id === project.id)?.configured !== true) {
      if (typeof sessionId === 'string' && sessionId !== '' && this.bindings !== null
        && this.bindings.targetFor(sessionId) === project.id) {
        try {
          await this.bindings.markInvalidated(sessionId);
        } catch (error) {
          console.warn(`[dsh-jenkins] 未能记录失效的 Jenkins 项目绑定：${errorMessage(error)}`);
        }
      }
      return {
        ...emptyBase,
        target: null,
        targets: await this.#publicTargets(),
        targetRequired: true,
        reason: 'JENKINS_TARGET_NOT_CONFIGURED',
        message: '当前对话绑定的 Jenkins 项目已不可用，请重新选择项目或修复 Jenkins 配置。',
        targetDetached: false,
        targetInvalidated: true,
      };
    }
    const configuredJobs = [project.buildJob, project.deployJob].filter((value, index, list) => value !== '' && list.indexOf(value) === index);
    const jobs = [...configuredJobs];
    const defaultJob = configuredJobs[0] ?? null;
    let selectedJob = job === undefined || job === null ? defaultJob : normalizeJobName(job);
    if (selectedJob === '') selectedJob = null;
    if (selectedJob !== null && !jobs.includes(selectedJob)) jobs.push(selectedJob);

    const records = selectedJob === null || this.activity === null ? null : this.activity;
    const active = records === null ? [] : records.activeRecords(selectedJob, connection.id).map((record) => ({
      ...presentRecord(record), targetId: project.id,
    }));
    const history = records === null
      ? { records: [], hasMore: false }
      : records.historyFor(selectedJob, pageSize, connection.id);
    const sync = selectedJob === null ? null : this.#activitySync.get(this.#syncKey(connection.id, selectedJob)) ?? null;
    const jobUrl = selectedJob === null ? null : jobPageUrl(connection.baseUrl, selectedJob);
    const configured = await this.#connectionConfigured(connection);
    const activeCount = this.activity === null
      ? 0
      : configuredJobs.reduce((count, name) => count + this.activity.activeRecords(name, connection.id).length, 0);
    return {
      configured,
      target: this.#targetRef(project),
      targetSource: resolved.source,
      targets: await this.#publicTargets(),
      connectionId: connection.id,
      jobs,
      defaultJob,
      job: selectedJob,
      jobUrl,
      active,
      history: history.records.map((record) => ({ ...presentRecord(record), targetId: project.id })),
      hasMore: history.hasMore,
      activeCount,
      revision: this.activity?.revision ?? 0,
      sync,
      limits: {
        default: HISTORY_PAGE_SIZE,
        max: MAX_HISTORY_LIMIT,
        step: HISTORY_PAGE_SIZE,
      },
      pollIntervalMs: this.limits().pollIntervalMs,
    };
  }

  /**
   * Reconcile one Job with Jenkins and return the resulting local snapshot.
   * Network and persistence failures are represented in `sync.error` so the
   * sidebar can keep showing the last known records instead of a blank page.
   */
  async refreshActivity({ job, limit = HISTORY_PAGE_SIZE, signal, sessionId, cwd, targetId } = {}) {
    const pageSize = this.#historyLimit(limit);
    const before = await this.getActivitySnapshot({ job, limit: pageSize, sessionId, cwd, targetId });
    const selectedJob = before.job;
    if (selectedJob === null || before.configured === false || this.activity === null) return before;
    let resolved;
    try {
      resolved = await this.#resolveTarget({ sessionId, cwd, targetId });
    } catch (error) {
      if (error instanceof JenkinsError && (error.code === 'JENKINS_TARGET_REQUIRED'
        || error.code === 'JENKINS_NO_TARGETS' || error.code === 'JENKINS_TARGET_NOT_FOUND'
        || error.code === 'JENKINS_TARGET_DETACHED' || error.code === 'JENKINS_TARGET_INVALIDATED')) return before;
      throw error;
    }
    const connection = resolved.connection;
    const refreshKey = `${this.#syncKey(connection.id, selectedJob)}\u0000${pageSize}`;
    const inFlight = this.#activityRefreshes.get(refreshKey);
    if (inFlight !== undefined) return inFlight;
    const refresh = this.#refreshActivityJob(connection, selectedJob, pageSize, signal, { sessionId, cwd, targetId, job: selectedJob })
      .finally(() => { this.#activityRefreshes.delete(refreshKey); });
    this.#activityRefreshes.set(refreshKey, refresh);
    return refresh;
  }

  async #refreshActivityJob(connection, job, limit, signal, query) {
    let client;
    try {
      client = await this.#client(connection);
      this.#configuredCache.set(connection.id, true);
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_NOT_CONFIGURED') {
        this.#configuredCache.set(connection.id, false);
        return this.getActivitySnapshot({ ...query, limit });
      }
      this.#activityFailure(connection.id, job, error);
      return this.getActivitySnapshot({ ...query, limit });
    }
    try {
      await this.activity.trackJob(job, connection.id);
      await this.#refreshQueued(client, connection.id, job, signal);
      const builds = await client.getJobBuilds(job, { limit, signal });
      await this.activity.syncBuilds(job, builds, connection.id);
      this.#activitySync.set(this.#syncKey(connection.id, job), {
        ok: true,
        attemptedAt: Date.now(),
        lastSuccessAt: Date.now(),
        error: null,
      });
    } catch (error) {
      if (error instanceof JenkinsError && error.code === 'JENKINS_ABORTED') throw error;
      this.#activityFailure(connection.id, job, error);
    }
    return this.getActivitySnapshot({ ...query, limit });
  }

  #syncKey(connectionId, job) {
    return `${connectionId}\u0000${job}`;
  }

  async #refreshQueued(client, connectionId, job, signal) {
    const queued = this.activity.activeRecords(job, connectionId).filter((record) => record.status === 'QUEUED' && record.queueId !== null);
    for (const record of queued) {
      let item;
      try {
        item = await client.getQueueItem(record.queueId, { signal });
      } catch (error) {
        if (error instanceof JenkinsError && error.code === 'JENKINS_QUEUE_NOT_FOUND') {
          await this.activity.forgetQueue(job, record.queueId, connectionId);
          continue;
        }
        throw error;
      }
      if (item.cancelled) {
        await this.activity.forgetQueue(job, record.queueId, connectionId);
        continue;
      }
      if (item.executable !== null) {
        const build = await client.getBuild(job, item.executable.number, { signal });
        await this.activity.recordBuild({ connectionId }, {
          job, queueId: record.queueId, queueUrl: record.queueUrl, build,
        });
      }
    }
  }

  #activityFailure(connectionId, job, error) {
    const key = this.#syncKey(connectionId, job);
    const previous = this.#activitySync.get(key);
    this.#activitySync.set(key, {
      ok: false,
      attemptedAt: Date.now(),
      lastSuccessAt: previous?.lastSuccessAt ?? null,
      error: {
        code: error instanceof JenkinsError ? error.code : 'JENKINS_ACTIVITY_STORE_FAILED',
        message: errorMessage(error),
      },
    });
  }

  #historyLimit(limit) {
    if (limit === undefined || limit === null) return HISTORY_PAGE_SIZE;
    if (!Number.isInteger(limit) || limit < HISTORY_PAGE_SIZE || limit > MAX_HISTORY_LIMIT) {
      throw new JenkinsError(
        'JENKINS_INVALID_ARGUMENT',
        `limit 必须是 ${HISTORY_PAGE_SIZE}–${MAX_HISTORY_LIMIT} 之间的整数。`,
      );
    }
    return limit;
  }

  async #connectionConfigured(connection) {
    if (this.#configuredCache.has(connection.id)) return this.#configuredCache.get(connection.id);
    try {
      const info = await this.#credentialStore().describeRecord(tokenRecordKey(connection.id));
      const configured = connection.baseUrl !== '' && connection.username !== ''
        && info?.configured === true;
      this.#configuredCache.set(connection.id, configured);
      return configured;
    } catch {
      return false;
    }
  }

  async #safeActivity(action) {
    if (this.activity === null) return;
    try {
      await action(this.activity);
    } catch (error) {
      console.warn(`[dsh-jenkins] 未能更新 Jenkins 构建活动记录：${errorMessage(error)}`);
    }
  }

  async #observeToolEvent(context, event) {
    await this.#safeActivity(async (activity) => {
      if (event.type === 'queued') await activity.recordQueued(context, event);
      else if (event.type === 'build') await activity.recordBuild(context, event);
    });
  }

  async #recordToolOutcome(context, result) {
    const tool = context.tool;
    await this.#safeActivity(async (activity) => {
      const stages = tool === 'jenkins_release'
        ? [
            { outcome: result.build, mode: result.mode, role: result.mode === 'single' ? 'single' : 'build' },
            { outcome: result.deploy, mode: 'two-stage', role: 'deploy' },
          ]
        : [{ outcome: result, mode: null, role: 'build' }];
      for (const { outcome, mode, role } of stages) {
        if (outcome === null || outcome === undefined || typeof outcome !== 'object') continue;
        const build = outcome.build;
        const job = typeof outcome.job === 'string' && outcome.job !== '' ? outcome.job : build?.job;
        if (typeof job === 'string' && job !== '' && build !== null && build !== undefined && typeof build === 'object') {
          await activity.recordBuild(context, {
            type: 'build', job, queueId: outcome.queueId, queueUrl: outcome.queueUrl, build, mode, role,
          });
          if (outcome.automationTag !== undefined && Number.isSafeInteger(build.number)) {
            const tag = outcome.automationTag;
            const state = tag?.applied === true
              ? 'written'
              : tag?.code === 'JENKINS_TAG_NOT_ATTEMPTED' ? 'not_attempted' : 'failed';
            await activity.setAutomationTag(job, build.number, state, context.connectionId);
          }
        }
        if (outcome.status === 'CANCELLED' && typeof job === 'string' && Number.isSafeInteger(outcome.queueId)) {
          await activity.forgetQueue(job, outcome.queueId, context.connectionId);
        }
      }
    });
  }
}

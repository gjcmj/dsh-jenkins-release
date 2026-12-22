/**
 * Small local fake of the Jenkins endpoints this plugin uses. It implements
 * Basic auth, optional CSRF crumbs with a session cookie, job/queue/build
 * polling, parameter form posts, console logs, and controllable slow builds.
 */

import http from 'node:http';

function rawJobPath(fullName) {
  return fullName.split('/').map((part) => `job/${encodeURIComponent(part)}`).join('/');
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

function parseJobRequest(pathname) {
  let work = pathname.replace(/\/+$/, '');
  let action = null;
  for (const [suffix, name] of [
    ['/buildWithParameters', 'buildWithParameters'],
    ['/build', 'build'],
    ['/submitDescription', 'description'],
    ['/consoleText', 'console'],
    ['/api/json', 'json'],
  ]) {
    if (work.endsWith(suffix)) {
      work = work.slice(0, -suffix.length);
      action = name;
      break;
    }
  }
  if (action === null) return null;
  let buildNumber = null;
  if (action === 'json' || action === 'console' || action === 'description') {
    const match = /^(.*)\/(\d+)$/.exec(work);
    if (match !== null) {
      work = match[1];
      buildNumber = Number(match[2]);
    }
    if (action === 'console' && buildNumber === null) return null;
  }
  if (!work.startsWith('/job/')) return null;
  const segments = work.split('/').slice(1);
  if (segments.length === 0 || segments.length % 2 !== 0) return null;
  const jobParts = [];
  for (let index = 0; index < segments.length; index += 2) {
    if (segments[index] !== 'job') return null;
    try {
      jobParts.push(decodeURIComponent(segments[index + 1]));
    } catch {
      return null;
    }
  }
  return { action, job: jobParts.join('/'), buildNumber };
}

export class MockJenkins {
  constructor(options = {}) {
    this.username = options.username ?? 'alice';
    this.apiToken = options.apiToken ?? 'test-api-token';
    this.csrfEnabled = options.csrfEnabled ?? true;
    this.redirectWhoAmI = options.redirectWhoAmI ?? false;
    this.descriptionFailureStatus = options.descriptionFailureStatus ?? 0;
    this.crumb = 'mock-crumb';
    this.origin = null;
    this.jobs = new Map();
    this.queueItems = new Map();
    this.nextQueueId = 1;
    this.requests = [];
    this.triggers = [];
    this.#server = http.createServer((request, response) => {
      void this.#handle(request, response).catch((error) => {
        if (!response.headersSent) response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end(`mock failure: ${error instanceof Error ? error.stack : String(error)}`);
      });
    });
  }

  #server;

  addJob(spec) {
    const fullName = spec.fullName ?? spec.name;
    if (!fullName) throw new Error('job name required');
    const job = {
      fullName,
      name: fullName.split('/').at(-1),
      displayName: spec.displayName ?? fullName.split('/').at(-1),
      buildable: spec.buildable ?? true,
      parameters: spec.parameters ?? [],
      outcome: spec.outcome ?? 'SUCCESS',
      color: spec.color ?? 'blue',
      queuePolls: spec.queuePolls ?? 0,
      buildPolls: spec.buildPolls ?? 0,
      neverStart: spec.neverStart ?? false,
      neverFinish: spec.neverFinish ?? false,
      cancelQueued: spec.cancelQueued ?? false,
      cancelReason: spec.cancelReason ?? 'Cancelled by a user',
      consoleText: spec.consoleText ?? `Mock console log for ${fullName}\nBuild complete.\n`,
      causeClass: spec.causeClass ?? 'hudson.model.Cause$UserIdCause',
      causeText: spec.causeText ?? `Started by user ${this.username}`,
      nextBuildNumber: 1,
      lastBuildNumber: null,
      builds: new Map(),
    };
    this.jobs.set(fullName, job);
    return job;
  }

  /** Seed a completed or running build for history/cause tests without triggering it. */
  seedBuild(fullName, spec) {
    const job = this.jobs.get(fullName);
    if (job === undefined) throw new Error(`No such job: ${fullName}`);
    const number = spec.number;
    if (!Number.isSafeInteger(number) || number <= 0) throw new Error('seedBuild requires a positive integer number');
    const state = {
      number,
      building: spec.building === true,
      finished: spec.building !== true,
      outcome: spec.outcome ?? 'SUCCESS',
      pollsRemaining: 0,
      timestamp: spec.timestamp ?? Date.now() - 60_000,
      duration: spec.duration ?? 12_345,
      description: spec.description ?? null,
      causeClass: spec.causeClass ?? (spec.causeText ? 'hudson.model.Cause$UserIdCause' : ''),
      causeText: spec.causeText ?? '',
    };
    job.builds.set(number, state);
    job.lastBuildNumber = Math.max(job.lastBuildNumber ?? 0, number);
    job.nextBuildNumber = Math.max(job.nextBuildNumber, number + 1);
    return state;
  }

  async start(port = 0) {
    await new Promise((resolve, reject) => {
      this.#server.once('error', reject);
      this.#server.listen(port, '127.0.0.1', resolve);
    });
    const address = this.#server.address();
    this.origin = `http://127.0.0.1:${address.port}`;
    return this.origin;
  }

  async close() {
    if (!this.#server.listening) return;
    await new Promise((resolve) => this.#server.close(resolve));
  }

  resetLog() {
    this.requests = [];
    this.triggers = [];
  }

  #expectedAuth() {
    return `Basic ${Buffer.from(`${this.username}:${this.apiToken}`, 'utf8').toString('base64')}`;
  }

  #sendJson(response, status, value, headers = {}) {
    const body = value === undefined ? '' : JSON.stringify(value);
    response.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Jenkins': '2.492.1',
      ...(value === undefined ? {} : { 'Content-Length': Buffer.byteLength(body) }),
      ...headers,
    });
    response.end(body);
  }

  #sendText(response, status, text, headers = {}) {
    response.writeHead(status, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': Buffer.byteLength(text),
      'X-Jenkins': '2.492.1',
      ...headers,
    });
    response.end(text);
  }

  #jobSummary(job) {
    return {
      name: job.name,
      fullName: job.fullName,
      url: `${this.origin}/${rawJobPath(job.fullName)}/`,
      color: job.color,
      _class: 'hudson.model.FreeStyleProject',
    };
  }

  #buildUrl(job, buildNumber) {
    return `${this.origin}/${rawJobPath(job.fullName)}/${buildNumber}/`;
  }

  #buildBody(job, state) {
    return {
      number: state.number,
      url: this.#buildUrl(job, state.number),
      building: state.building,
      result: state.building ? null : state.outcome,
      timestamp: state.timestamp,
      duration: state.duration ?? (state.finished ? 1234 : 500),
      displayName: `#${state.number}`,
      fullDisplayName: `${job.fullName} #${state.number}`,
      description: state.description ?? null,
      actions: state.causeText === '' && (state.causeClass ?? '') === ''
        ? []
        : [{ causes: [{ _class: state.causeClass, shortDescription: state.causeText }] }],
    };
  }

  #touchBuild(job, state) {
    if (state.building && !job.neverFinish) {
      if (state.pollsRemaining > 0) state.pollsRemaining -= 1;
      if (state.pollsRemaining <= 0) {
        state.building = false;
        state.finished = true;
        job.lastBuildNumber = Math.max(job.lastBuildNumber ?? 0, state.number);
      }
    }
  }

  #jobJson(job) {
    const last = job.lastBuildNumber === null ? null : job.builds.get(job.lastBuildNumber);
    return {
      name: job.name,
      fullName: job.fullName,
      displayName: job.displayName,
      url: `${this.origin}/${rawJobPath(job.fullName)}/`,
      color: job.color,
      buildable: job.buildable,
      inQueue: false,
      nextBuildNumber: job.nextBuildNumber,
      lastBuild: last === undefined || last === null ? null : this.#buildBody(job, last),
      property: job.parameters.length === 0 ? [] : [{
        parameterDefinitions: job.parameters.map((name) => ({
          name,
          type: 'StringParameterDefinition',
          defaultParameterValue: { value: '' },
        })),
      }],
    };
  }

  async #handle(request, response) {
    const url = new URL(request.url ?? '/', 'http://mock-jenkins.internal');
    const body = request.method === 'POST' || request.method === 'PUT' ? await readBody(request) : '';
    const authorized = request.headers.authorization === this.#expectedAuth();
    this.requests.push({
      method: request.method,
      path: url.pathname + url.search,
      authorized,
      crumb: typeof request.headers['jenkins-crumb'] === 'string' ? request.headers['jenkins-crumb'] : null,
      cookie: typeof request.headers.cookie === 'string' ? request.headers.cookie : null,
      contentType: typeof request.headers['content-type'] === 'string' ? request.headers['content-type'] : null,
      body,
    });
    if (!authorized) {
      this.#sendJson(response, 401, { error: 'Invalid username or API token' }, {
        'WWW-Authenticate': 'Basic realm="Jenkins"',
      });
      return;
    }

    const pathname = url.pathname;

    if (request.method === 'GET' && pathname === '/whoAmI/api/json') {
      if (this.redirectWhoAmI) {
        response.writeHead(302, { Location: `${this.origin}/redirected-whoami` });
        response.end();
        return;
      }
      this.#sendJson(response, 200, { name: this.username, authenticated: true, authorities: ['authenticated'] });
      return;
    }

    if (request.method === 'GET' && pathname === '/crumbIssuer/api/json') {
      if (!this.csrfEnabled) {
        this.#sendJson(response, 404, { error: 'No crumb issuer' });
        return;
      }
      this.#sendJson(response, 200, { crumb: this.crumb, crumbRequestField: 'Jenkins-Crumb' }, {
        'Set-Cookie': 'JSESSIONID=mock-session; Path=/; HttpOnly',
      });
      return;
    }

    if (request.method === 'GET' && pathname === '/api/json') {
      const jobs = [...this.jobs.values()].filter((job) => !job.fullName.includes('/')).map((job) => this.#jobSummary(job));
      this.#sendJson(response, 200, { jobs });
      return;
    }

    const queueMatch = /^\/queue\/item\/(\d+)\/api\/json$/.exec(pathname);
    if (request.method === 'GET' && queueMatch !== null) {
      const item = this.queueItems.get(Number(queueMatch[1]));
      if (item === undefined) {
        this.#sendJson(response, 404, { error: 'Queue item not found' });
        return;
      }
      if (item.cancelQueued) {
        this.#sendJson(response, 200, { id: item.id, cancelled: true, why: item.cancelReason, executable: null });
        return;
      }
      if (item.neverStart || item.polls < item.queuePolls) {
        item.polls += 1;
        this.#sendJson(response, 200, { id: item.id, cancelled: false, why: 'Waiting for next available executor', executable: null });
        return;
      }
      this.#sendJson(response, 200, {
        id: item.id,
        cancelled: false,
        why: null,
        executable: { number: item.buildNumber, url: this.#buildUrl(item.job, item.buildNumber) },
      });
      return;
    }

    const jobRequest = parseJobRequest(pathname);
    if (jobRequest === null) {
      this.#sendJson(response, 404, { error: 'Not found in mock Jenkins' });
      return;
    }
    const job = this.jobs.get(jobRequest.job);
    if (job === undefined) {
      this.#sendJson(response, 404, { error: `No such job: ${jobRequest.job}` });
      return;
    }

    if (jobRequest.action === 'build' || jobRequest.action === 'buildWithParameters') {
      if (request.method !== 'POST') {
        this.#sendText(response, 405, 'Build requires POST');
        return;
      }
      if (this.csrfEnabled) {
        const cookieOk = (request.headers.cookie ?? '').includes('JSESSIONID=mock-session');
        if (request.headers['jenkins-crumb'] !== this.crumb || !cookieOk) {
          this.#sendJson(response, 403, { error: 'No valid crumb was included in the request' });
          return;
        }
      }
      if (!job.buildable) {
        this.#sendJson(response, 400, { error: 'Job is disabled' });
        return;
      }
      const buildNumber = job.nextBuildNumber;
      job.nextBuildNumber += 1;
      const state = {
        number: buildNumber,
        building: true,
        finished: false,
        outcome: job.outcome,
        pollsRemaining: job.buildPolls,
        timestamp: Date.now(),
        duration: null,
        causeClass: job.causeClass,
        causeText: job.causeText,
      };
      job.builds.set(buildNumber, state);
      const queueId = this.nextQueueId;
      this.nextQueueId += 1;
      const form = new URLSearchParams(body);
      this.queueItems.set(queueId, {
        id: queueId,
        job,
        buildNumber,
        polls: 0,
        queuePolls: job.queuePolls,
        neverStart: job.neverStart,
        cancelQueued: job.cancelQueued,
        cancelReason: job.cancelReason,
      });
      this.triggers.push({
        job: job.fullName,
        action: jobRequest.action,
        queueId,
        buildNumber,
        parameters: Object.fromEntries(form.entries()),
      });
      this.#sendJson(response, 201, undefined, { Location: `/queue/item/${queueId}/` });
      return;
    }

    if (jobRequest.action === 'console') {
      if (request.method !== 'GET') {
        this.#sendText(response, 405, 'Console requires GET');
        return;
      }
      if (!job.builds.has(jobRequest.buildNumber)) {
        this.#sendJson(response, 404, { error: 'No such build' });
        return;
      }
      const text = typeof job.consoleText === 'function' ? job.consoleText(jobRequest.buildNumber) : job.consoleText;
      this.#sendText(response, 200, text);
      return;
    }

    if (jobRequest.action === 'description') {
      if (request.method !== 'POST') {
        this.#sendJson(response, 405, { error: 'Description requires POST' });
        return;
      }
      if (this.csrfEnabled) {
        const cookieOk = (request.headers.cookie ?? '').includes('JSESSIONID=mock-session');
        if (request.headers['jenkins-crumb'] !== this.crumb || !cookieOk) {
          this.#sendJson(response, 403, { error: 'No valid crumb was included in the request' });
          return;
        }
      }
      const state = job.builds.get(jobRequest.buildNumber);
      if (state === undefined) {
        this.#sendJson(response, 404, { error: 'No such build' });
        return;
      }
      if (this.descriptionFailureStatus !== 0) {
        this.#sendJson(response, this.descriptionFailureStatus, { error: 'Description update rejected by mock' });
        return;
      }
      state.description = new URLSearchParams(body).get('description') ?? '';
      response.writeHead(302, { Location: new URL(this.#buildUrl(job, state.number)).pathname });
      response.end();
      return;
    }

    if (jobRequest.action === 'json') {
      if (request.method !== 'GET') {
        this.#sendJson(response, 405, { error: 'GET required' });
        return;
      }
      if (jobRequest.buildNumber !== null) {
        const state = job.builds.get(jobRequest.buildNumber);
        if (state === undefined) {
          this.#sendJson(response, 404, { error: 'No such build' });
          return;
        }
        this.#touchBuild(job, state);
        this.#sendJson(response, 200, this.#buildBody(job, state));
        return;
      }
      const tree = url.searchParams.get('tree') ?? '';
      if (tree.includes('builds[')) {
        const range = /\{0,(\d+)\}/.exec(tree);
        const limit = range === null ? 100 : Number(range[1]);
        const builds = [...job.builds.values()]
          .sort((a, b) => b.number - a.number)
          .slice(0, limit)
          .map((state) => this.#buildBody(job, state));
        this.#sendJson(response, 200, { ...this.#jobJson(job), builds });
        return;
      }
      this.#sendJson(response, 200, this.#jobJson(job));
      return;
    }

    this.#sendJson(response, 404, { error: 'Unhandled mock route' });
  }
}

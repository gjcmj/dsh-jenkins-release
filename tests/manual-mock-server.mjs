/**
 * Manual verification helper: runs a mock Jenkins on MOCK_JENKINS_PORT (or an
 * ephemeral port), prints its origin, and stays alive until SIGTERM/SIGINT.
 */
import { MockJenkins } from './helpers/mock-jenkins.mjs';

const port = process.env.MOCK_JENKINS_PORT ? Number(process.env.MOCK_JENKINS_PORT) : 0;
const server = new MockJenkins();
server.addJob({
  name: 'demo-build',
  parameters: ['branch', 'count'],
  outcome: 'SUCCESS',
  queuePolls: 1,
  buildPolls: 2,
  consoleText: 'demo build console\nStep 1: checkout\nStep 2: test\nFinished: SUCCESS\n',
});
server.addJob({
  name: 'demo-deploy',
  parameters: ['BUILD_NUMBER', 'env'],
  outcome: 'SUCCESS',
  queuePolls: 1,
  buildPolls: 1,
  consoleText: 'demo deploy console\nFinished: SUCCESS\n',
});
server.addJob({
  // A self-deploying multibranch branch job shaped like the user's pipeline.
  fullName: 'AI漫剧工作流-Canvas/main',
  outcome: 'SUCCESS',
  queuePolls: 1,
  buildPolls: 2,
  consoleText: 'self-deploying pipeline console\nStep 1: build\nStep 2: deploy\nFinished: SUCCESS\n',
});
const origin = await server.start(port);
console.log(`MOCK_JENKINS_ORIGIN=${origin}`);
let reportedTriggers = 0;
const triggerTrace = setInterval(() => {
  while (reportedTriggers < server.triggers.length) {
    const trigger = server.triggers[reportedTriggers];
    reportedTriggers += 1;
    console.log(`MOCK_JENKINS_TRIGGER=${trigger.job}|${trigger.action}|queue=${trigger.queueId}|build=${trigger.buildNumber}`);
  }
}, 25);

let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  clearInterval(triggerTrace);
  await server.close();
  process.exit(0);
}
process.on('SIGTERM', () => { void stop(); });
process.on('SIGINT', () => { void stop(); });

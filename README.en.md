[中文](README.md) | **English**

# Jenkins Automation

**A DeepSeek Harness plugin** — trigger Jenkins from your conversation and watch every build in the right sidebar until the release completes.

![Jenkins Automation](assets/banner.png)

## What it does

- **Conversation as release console**: the assistant can inspect project overviews, trigger builds, read failed logs, or run a complete build → deploy pipeline.
- **Projects have boundaries**: connections, jobs, and credentials are configured per project; every conversation explicitly binds its own project through the top bar, and model tools cannot switch projects silently.
- **Live build panel**: the right sidebar shows active and historical builds for the current project, with clear queued, running, successful, failed, and unstable states and direct links to builds.
- **Single-job and two-stage releases**: trigger once when deployment runs inside the pipeline; when deployment is a separate job, continue only after packaging reports `SUCCESS` and pass that successful build number to the deploy job.
- **Traceable automatic markers**: plugin-triggered builds write `[DSH 自动发布]`, `[DSH 自动打包]`, or `[DSH 自动部署]` into the Jenkins build description, so they are identifiable in build history.

> Your Jenkins jobs still execute the actual build, test, and deployment commands. This plugin handles authentication, triggering, waiting, status interpretation, and presentation.

## Interface previews

All previews below use **fictional sample data**: projects and connections use invented names such as Aurora and Nimbus, and domains use the reserved `.example` TLD. They do not correspond to any real environment.

### Publish in conversation, watch progress on the right

![Jenkins build history](docs/design/01-jenkins-history.png)

Build results remain as live cards in the conversation. Click **View in Jenkins panel** to jump directly to the matching build on the right. Running state, elapsed time, and progress update in place.

### Live builds and dark theme

![Jenkins live build — dark](docs/design/03-jenkins-running-dark.png)

Queued and running builds refresh in real time. The top-bar LAP entry shows the active-build count badge for the current project, and the sidebar stays clear in dark theme.

### Each conversation chooses its own project

![Jenkins quick menu](docs/design/08-jenkins-project-picker.png)

Every new conversation explicitly selects its project from the top bar — even when only one project is configured, the plugin never silently binds it. Click the top-bar LAP button to open the unified quick menu: the first row opens the Jenkins build panel directly, and the section below switches the project for this conversation or removes only this conversation's binding without deleting project configuration or affecting other conversations.

On a fresh install, or when both connections and projects are empty, the plugin does not invent placeholder “default connection/project” entries; only fully configured projects can be selected. The empty state puts the action inside the sentence: **No Jenkins project yet. Add a connection and project in [Settings → Jenkins].** Clicking the inline **Settings → Jenkins** button opens that settings section directly. Being unbound or explicitly unlinked is a normal state: the header uses a neutral desaturated LAP without a red exclamation badge or red dashed outline. If a bound project is deleted, loses its connection, or becomes incomplete, its old binding is cleared and the header returns to the neutral unbound icon with a small amber notice dot, prompting you to choose an available project again.

### Build details and traceability

![Jenkins build details](docs/design/02-jenkins-detail.png)

Details include start time, duration, trigger source, automatic marker status, Jenkins build description, and remote links; each list item can also open Jenkins in a new window.

### Per-item connection and project settings

![Jenkins settings](docs/design/05-jenkins-settings-editing.png)

Manage connections (server, username, API token) and projects (build/deploy jobs, workspaces) under **Settings → Jenkins**. Connections and projects are collapsed by default, and saving one item only saves that item's edits.

## Installation

### From npm

The package is published as `dsh-jenkins-release`. DSH uses your configured npm registry; in mainland China that is typically a mirror that syncs from the official npm registry, so if the package is not visible immediately after release, wait for the mirror to sync or use the GitHub install below:

```sh
dsh plugin add dsh-jenkins-release
```

If the Plugins page shows a newer version but the installed version stays older, DSH's pnpm supply-chain policy (`minimumReleaseAge`) is holding back a recent release. Follow the install-result hint: remove the older version, then install an exact version such as `dsh-jenkins-release@0.11.9`.

Upgrading from `v0.8.0`–`v0.11.7`? Read the credential-record repair section in [docs/GUIDE.md](docs/GUIDE.md) first: those versions wrote credential record keys that DSH rejects when loading its store, so saving could succeed while the next restart fails. `v0.11.8` fixes new writes; existing malformed records must be repaired offline with the bundled `dsh-jenkins-repair-credentials` tool or by re-entering the affected connections' API tokens.

### From GitHub

```sh
dsh plugin add github:gjcmj/dsh-jenkins-release
```

You can also open **Plugins** and choose **Add plugin**, then enter `github:gjcmj/dsh-jenkins-release`.

Requires DeepSeek Harness `^0.3.0-rc.4 || ^0.4.0-rc.1` (tested with `0.4.0-rc.1`) and Node.js 22 or newer.

### Interface language

- The plugin UI provides complete **Simplified Chinese** and **English** copy (client dictionaries are checked key by key with no empty values). Plugin manager titles and descriptions are bilingual too.
- The UI **follows the current DeepSeek Harness language**; there is no separate Jenkins language setting. Switching `Settings → General → Language` updates it immediately.
- If no language has been selected manually, DSH matches the system / browser language and falls back to English when nothing matches. The plugin registers `zh` and `en`; other DSH languages fall back to English through the host's locale chain.
- Model-facing tool descriptions are written in English, matching DSH's native tool definitions. In non-Chinese UIs, raw Chinese error details from the host fall back to localized generic messages. The detailed [docs/GUIDE.md](docs/GUIDE.md) is currently Chinese only.

## Quick start

1. Open **Settings → Jenkins**, click `+` next to **Connections**, and enter the Jenkins root URL, username, and API token. Save, then click **Test connection** if you want to verify it.
2. Click `+` next to **Projects**, choose the connection, and enter the build job's full name, for example `aurora-web/main`. A separate deploy job and build-number parameter are optional.
3. Return to the conversation and choose the current project from the Jenkins entry in the top bar.
4. Ask the assistant directly:

   - “Release the current project with Jenkins and tell me when it finishes.”
   - “Packaging failed — show me the end of the last console log.”
   - “List the top-level jobs on Jenkins.”

The API token is stored only in the DSH local credential store; it is never written to plugin configuration, conversations, or tool results.

## Tools and release modes

| Tool | Purpose | Changes Jenkins |
| --- | --- | --- |
| `jenkins_overview` | Inspect the current project, connection, and jobs | No |
| `jenkins_build` | Trigger a specified job or the current project's build job, optionally waiting for the result | Yes |
| `jenkins_release` | Run a single-job or two-stage release using the current project configuration | Yes |
| `jenkins_logs` | Read the tail of a specified or most recent build's console log | No |

- **Single-job self-deploying pipeline**: leave the deploy job blank (or identical to the build job). The plugin triggers once and waits for `SUCCESS`; deployment is handled by that pipeline itself.
- **Two-stage release**: configure a separate deploy job. The deploy job is triggered only after packaging succeeds, using the successful packaging build number; any failed, cancelled, or timed-out stage stops the flow.
- Only `SUCCESS` counts as success; `UNSTABLE` does not trigger a later deployment. A wait timeout only means the plugin stops waiting; it does not cancel a build still running on Jenkins.

## Security and boundaries

- API tokens are stored separately in the DSH credential store; settings pages, tool output, and error messages never return them.
- Uses HTTP Basic plus CSRF Crumb/Cookie and does not follow redirects automatically; URLs, jobs, and parameters are validated before triggering.
- Cross-project job calls are rejected before triggering; for two-stage releases, the deploy job's buildability and build-number parameter are preflighted before packaging starts.
- Only operates on existing Jenkins jobs; never creates, modifies, cancels, or deletes jobs, and never replaces build/deploy logic in your Jenkinsfile.
- Automatic markers are written to the Jenkins build description field and require permission to update descriptions. A failed write does not retry the trigger, avoiding duplicate deployments.
- Console logs may contain sensitive information; they are read only when diagnosis requires it, and oversized logs are protected by length and scan limits.

For fuller field, timeout, and security documentation, see [docs/GUIDE.md](docs/GUIDE.md) (Chinese); for connection or deployment-flow problems, first check Jenkins-side permissions and logs.

---

## License and notices

Licensed under the [MIT License](LICENSE), Copyright © 2026 gjcmj.

The software is provided “as is”, without warranty of any kind; see [LICENSE](LICENSE) for the full terms and disclaimer.

Unofficial community plugin, not affiliated with or endorsed by the Jenkins project. Jenkins is a trademark of its respective owner.

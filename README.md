<div align="center">

**English** · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · [Italiano](README_it.md)

# DSH Host File Explorer

### A DeepSeek Harness plugin that adds a left-sidebar entry for browsing the filesystem of the machine the Harness runs on.

[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![side bar entry](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#features)
[![transport](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#architecture)

</div>

---

Browse the filesystem of the host machine from inside the Harness: directory listings with kinds, sizes, and modification times, text file previews, and folder creation. Every read goes through the Host/Client Remote channel, the same boundary the agent's own filesystem tools use. Files can be downloaded into the browser, and images are previewed inline. Files can be uploaded into the directory that is open. Files can be dropped straight onto the panel, the panel reads a file's first bytes to tell what it really holds, and the open directory can be counted and exported.

![Host files panel](assets/screenshot-1.png)

## Features

| Feature | Description |
| --- | --- |
| File download | Streams the file to the browser through the panel's own authenticated route, under the file's own name and without a byte cap |
| Image preview | Shows a PNG, JPEG, GIF, WebP, AVIF, or SVG image inline, instead of reading it as text |
| Directory listing | Directories first, then files, each with size and modification time; hidden entries are dimmed |
| Path navigation | Jump to an absolute path, go to the parent, or use the shortcuts for HOME, tmp, cwd, and the filesystem root |
| File preview | Reads the first 256 KiB of a text file and renders it; binary files report themselves instead of printing noise |
| Folder creation | Creates a single-segment subdirectory inside the current directory |
| Multilingual UI | Every visible string goes through `ctx.locale`; the panel ships twelve languages and follows the interface language |
| File upload | Sends a file from the browser to the directory that is open, as one Remote call carrying the bytes |
| Drop to upload | Takes the files and folders dropped on the panel and writes them into the directory that is open |
| Content sniffing | Reads the first bytes of a file, so a picture that was renamed is still a picture and a text file without an extension is still text |
| Safe uploads | The same bytes are never written twice: an upload that repeats what is there is left alone, and bytes that differ are written beside it under the first free name |
| Directory insights | Counts the files, folders, and bytes of the open directory and shows which file types take up the space |
| Listing export | Writes the open listing to a CSV or a JSON file the browser downloads |
| Wrap long lines | A toggle in the preview pane that wraps long lines; the browser remembers the choice |
| File creation | Creates an empty file inside the directory that is open; a name that is taken is never overwritten |
| Name search | Looks through the open tree for the files whose name holds what was typed |
| Repository status | Shows the branch and the changed files of the repository the open directory belongs to |
| Command console | Runs a command in the directory that is open and prints what it answered |

## Install

### With the plugin manager (recommended)

Clone this repository, then install it from the Harness plugin manager:

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

The matching tool call is `plugin_manager { action: 'install_bundle', target: '<local path>' }`.

### From the plugin market

The plugin is listed in the [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) list, so the marketplace can install it straight from GitHub:

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### As a profile dependency

```jsonc An uploaded file takes the Remote channel like every other command: its bytes travel inside that command, not over the browser file route.
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

After installation a **folder icon** appears in the sidebar, after Plugins and Schedules. Click it to open the panel.

> **Note**: if your profile has a dependency that ships agent skills (for example `dsh-answer-me-with-html`), pnpm 10.11+ and 12.x refuse to install until the skills directory is declared, and fail with `ERR_PNPM_NO_AGENT_SKILLS_DIR`. Turn off pnpm's own skill linking with one stanza in the profile's `pnpm-workspace.yaml`:
>
> ```yaml
> skills:
>   dirs: []
> ```

## Architecture

The plugin is a standard DSH bundle with a Host half and a Client half:

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

The **Host half** provides a `ctx.hostFiles` service and marks its verbs for the Remote transport with the prototype marker `@deepseek-ai/dsh-typert-protocol/remote-methods`, so the gateway can discover it in SRC mode:

| Method | Parameters | Returns |
| --- | --- | --- |
| `roots()` | — | Well-known locations (HOME, tmp, cwd, filesystem root) |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`, `name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | The largest file one upload may carry |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` has to be the last parameter: the gateway parses the method signature with `Function.prototype.toString()` to derive the wire parameters, and a broken signature makes the call fail.

### How files reach the browser

The page never carries file bytes over the Remote channel. For a preview it asks the Host for the file's address on the Harness's own authenticated file route — the same route the shipped document preview uses for the images inside a Markdown document — and the browser fetches it with the session the page already holds, so the preview gets the file's own content type and a PNG renders as a PNG.

That route buffers one response under the Harness's attachment byte limit (20 MiB by default), which would cut a larger download short. A download therefore uses a route the Host half registers itself, inside the same authentication fence: it streams the file from disk with a flat memory cost, sends the file's own name and content type, and has no byte cap, so a file larger than the attachment limit downloads in full.

The **Client half** hand-writes a Typert Remote contribution, mounts it with `ctx.remote.$mount(...)`, and then registers two slots:

- `sidebar.panellist`: id `host-files`, order `30`, with its own folder icon;
- `main`: key `host-files`, the panel the sidebar button opens.

### Two traps worth knowing

1. **The namespace cannot be declared as the plugin's own inject.** The mounted `remote.hostFiles` is a service in its own right, and it only appears after this plugin's mount has run — a fiber that waits for it would never wake up, so the plugin would never start. Read it with `ctx.get('remote.hostFiles')` instead, the Cordis mixin entry point that reads a service straight from the shared store:

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   Shipped plugins can write `inject: ['remote.agentPresets']` only because another package mounts those namespaces, which leaves a consumer free to declare the dependency.

2. **The client half reaches for two Harness client services.** The panel reads the session list (`@deepseek-ai/dsh-api-session-controller`) to open in the directory the session works in, and tells `@deepseek-ai/dsh-client-ui-layout` that it is on screen, so the right sidebar steps aside while the panel is open. Everything else stays on `react` and `zod`.

## Permissions and boundaries

- The plugin reads the host filesystem with the **privileges of the Harness process itself**: it can read everything the account running it can read. That is inherent to what a host file explorer is, so only enable it on machines and accounts you trust.
- The plugin is **read-only, apart from what the page itself writes**: it creates a file or a folder and uploads a file. It cannot modify, delete, or rename a file that is already there: an upload never replaces one, it is written beside it under a free name.
- The plugin can **run a command** in the directory that is open, and read the branch and the changes of the repository around it. The command is the one the person typed; the Harness bounds it at 20 seconds and 64 KiB of output.
- One listing returns at most 2000 entries, and one preview reads at most 256 KiB.
- A download streams from disk with no byte cap, so a file larger than the Harness's attachment byte limit still arrives in full.

## Development

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

During local development the profile points at the working directory with `link:`, so an edit is live after a browser refresh (the client module is versioned by content hash).

## License

MIT, see [LICENSE](LICENSE).

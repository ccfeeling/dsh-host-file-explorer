<div align="center">

[English](README.md) · **简体中文** · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · [ไทย](README_th.md) · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · [Italiano](README_it.md)

# DSH 宿主机文件资源管理器

### 一个 DeepSeek Harness plugin，在左侧边栏添加一个条目，用于浏览 Harness 所在机器的文件系统。

[![MIT 许可证](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](#功能特性)
[![侧边栏条目](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#功能特性)
[![传输方式](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#架构)

</div>

---

在 Harness 内浏览宿主机器的文件系统：查看带类型、大小和修改时间的目录列表、预览文本文件，以及新建文件夹。每次读取都经过 Host/Client Remote 通道，与 agent 自带的文件系统工具使用的是同一条边界。文件可以直接下载到浏览器，图片则能内联预览。 文件也可以上传到当前打开的目录。 现在还可以把文件直接拖到面板上，面板会读取文件开头的字节来判断它真正是什么，并统计、导出当前目录。

![宿主机文件面板](assets/screenshot-1.png)

## 功能特性

| 功能 | 说明 |
| --- | --- |
| 文件下载 | 通过本插件自己的鉴权路由把文件流式交给浏览器，保留文件原名，不限制文件大小 |
| 图片预览 | 内联显示 PNG、JPEG、GIF、WebP、AVIF、SVG 等图片，不再当作文本读取 |
| 目录列表 | 先列目录，后列文件，各自带大小和修改时间；隐藏条目以暗色显示 |
| 路径导航 | 跳转到绝对路径、返回上级目录，或使用 HOME、tmp、cwd 与文件系统根目录的快捷入口 |
| 文件预览 | 读取文本文件的前 256 KiB 并渲染出来；二进制文件会自行说明情况，而不是打印无意义的内容 |
| 新建文件夹 | 在当前目录下创建一个单层子目录 |
| 多语言界面 | 所有可见文本都经过 `ctx.locale` 处理，面板自带十二种语言，并跟随界面语言 |
| 文件上传 | 把浏览器里的文件发到当前打开的目录，作为一次携带字节的 Remote 调用 |
| 拖拽上传 | 接收拖到面板上的文件与文件夹，并写入当前打开的目录 |
| 内容嗅探 | 读取文件开头的字节，因此被改名的图片仍是图片，没有扩展名的文本文件仍是文本 |
| 安全上传 | 相同的字节不会被写两次：内容相同就保持原样，内容不同则写在旁边，采用第一个空闲的名称 |
| 目录概览 | 统计当前目录的文件数、目录数与字节数，并显示占空间最多的文件类型 |
| 列表导出 | 把当前列表导出为 CSV 或 JSON 文件，由浏览器下载 |
| 长行折行 | 预览区的折行开关，浏览器会记住这个选择 |
| 新建文件 | 在当前目录中新建一个空文件；同名文件不会被覆盖 |
| 按名称搜索 | 在当前目录树中查找文件名包含所输入内容的文件 |
| 源代码状态 | 显示当前目录所属仓库的分支与变更文件 |
| 命令控制台 | 在当前目录中执行命令，并打印命令的输出 |

## 安装

### 使用 plugin 管理器（推荐）

克隆本仓库，然后从 Harness 的 plugin 管理器中安装：

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

对应的工具调用是 `plugin_manager { action: 'install_bundle', target: '<local path>' }`。

### 从插件市场安装

本插件已收录于 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 列表，市场可以直接从 GitHub 安装：

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### 作为 profile 依赖

```jsonc 上传的文件和其他命令一样走 Remote 通道：字节就在这次调用里面，而不是走浏览器的文件路由。
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

安装完成后，侧边栏中会在 Plugins 和 Schedules 之后出现一个**文件夹图标**。点击它即可打开面板。

> **注意**：如果你的 profile 中有附带 agent skills 的依赖（例如 `dsh-answer-me-with-html`），pnpm 10.11+ 和 12.x 在声明 skills 目录之前会拒绝安装，并以 `ERR_PNPM_NO_AGENT_SKILLS_DIR` 失败。可以在 profile 的 `pnpm-workspace.yaml` 中加上一段配置，关掉 pnpm 自带的 skill 链接：
>
> ```yaml
> skills:
>   dirs: []
> ```

## 架构

本 plugin 是一个标准的 DSH bundle，由 Host 端和 Client 端两部分组成：

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

**Host 端**提供一个 `ctx.hostFiles` 服务，并用原型标记 `@deepseek-ai/dsh-typert-protocol/remote-methods` 标记它的各个动词以适配 Remote 传输，从而让网关能在 SRC 模式下发现它：

| 方法 | 参数 | 返回值 |
| --- | --- | --- |
| `roots()` | — | 常用位置（HOME、tmp、cwd、文件系统根目录） |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`、`name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | 单次上传可携带的最大文件大小 |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` 必须是最后一个参数：网关使用 `Function.prototype.toString()` 解析方法签名以推导出线上参数，一旦签名出错，调用就会失败。

### 文件如何到达浏览器

页面不会把文件字节塞进 Remote 通道。预览时，它向 Host 询问该文件在 Harness 自带的鉴权文件路由上的地址——官方文档预览渲染 Markdown 内嵌图片时用的正是这条路由——浏览器再用页面已有的会话去取，所以预览拿到文件自己的内容类型，PNG 就是按 PNG 渲染的。

这条路由会把整份响应读进内存，并受 Harness 附件字节上限（默认 20 MiB）约束，大文件下载会被截断。因此下载改走 Host 端自己注册、挂在同一道鉴权栅栏里的路由：它从磁盘流式读取，内存占用恒定，带上文件原名与内容类型，且没有字节上限，所以超过附件上限的文件也能完整下载。

**Client 端**手写了一份 Typert Remote 贡献，用 `ctx.remote.$mount(...)` 将其挂载，然后注册两个插槽：

- `sidebar.panellist`：id 为 `host-files`，order 为 `30`，并带有自己的文件夹图标；
- `main`：key 为 `host-files`，即侧边栏按钮所打开的面板。

### 两个值得注意的坑

1. **命名空间不能声明为 plugin 自身的 inject。** 被挂载的 `remote.hostFiles` 本身就是一项服务，而且只有在本 plugin 的 mount 执行之后才会出现——等待它的 fiber 永远不会唤醒，于是 plugin 永远不会启动。请改用 `ctx.get('remote.hostFiles')` 读取它，这是 Cordis mixin 的入口点，可以直接从共享存储中读取服务：

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   随附发布的 plugin 之所以能写 `inject: ['remote.agentPresets']`，是因为另一个 package 挂载了这些命名空间，从而让使用方可以自由声明该依赖。

2. **浏览器端依赖两个 Harness 客户端服务。** 面板通过 `@deepseek-ai/dsh-api-session-controller` 读取会话列表，从而在会话的工作目录中打开；通过 `@deepseek-ai/dsh-client-ui-layout` 告知自身正在显示，面板打开时右侧边栏让位。其余部分仍然只依赖 `react` 与 `zod`。

## 权限与边界

- 本 plugin 读取宿主文件系统时使用的是 **Harness 进程自身的权限**：它能读到运行它的账号所能读取的一切。这是 host 文件浏览器固有的特性，因此请只在你信任的机器和账号上启用它。
- 插件**以只读方式读取文件，除页面自身的写入之外**：新建文件、新建目录与上传文件。它不会修改、删除或重命名已有文件：上传不会覆盖同名文件，而是在旁边以空闲名称写入。
- 插件可以在当前目录中**执行命令**，并读取该目录所属仓库的分支与变更。命令由使用者输入，Harness 对它设有限制：20 秒、64 KiB 输出。
- 单次列表最多返回 2000 个条目，单次预览最多读取 256 KiB。
- 下载从磁盘流式传输，不设字节上限；超过 Harness 附件字节上限（默认 20 MiB）的文件也能完整下载。

## 开发

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

本地开发期间，profile 通过 `link:` 指向工作目录，因此改动后刷新浏览器即可生效（client 模块按内容哈希进行版本管理）。

## 许可证

MIT，参见 [LICENSE](LICENSE)。

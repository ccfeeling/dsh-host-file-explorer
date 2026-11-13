/**
 * Host half of the host file-explorer bundle.
 *
 * The service this file registers, `ctx.hostFiles`, answers the five questions
 * the browser page asks of the machine it runs on: which places are worth a
 * one-click jump, what one directory holds, what one file contains, what one
 * new directory was called, and where one uploaded file landed. Every method
 * crosses the same Host/Client Remote boundary the rest of the application
 * uses, so the page reads and writes the host exactly the way the agent's own
 * filesystem tools do.
 *
 * The Gateway learns which of these methods are remotely callable from the
 * marker the protocol package keeps on the service prototype. This file writes
 * that marker itself instead of importing the package, so the bundle installs
 * with no dependency of its own and the marker shape stays pinned to the
 * protocol version this Harness runs.
 */
import { createHash } from 'node:crypto';
import { execFile as runFile } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdir as makeDirectory, open, readdir, rename as renamePath, rm, stat as statPath, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, isAbsolute, join, parse, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { promisify } from 'node:util';

/**
 * The slot `@deepseek-ai/dsh-typert-protocol` keeps the Remote markers on.
 * The Gateway reads this exact descriptor to learn that a Service method may
 * be called by a remote client; the descriptor's version is the protocol's.
 */
const REMOTE_METHODS = '@deepseek-ai/dsh-typert-protocol/remote-methods';

/** The Cordis service key, and the Remote namespace the Gateway exposes it under. */
const NAMESPACE = 'hostFiles';

/** The one child-process call this service makes, in its promised form. */
const execFile = promisify(runFile);

/** The largest directory level one listing materializes. */
const MAX_ENTRIES = 2000;

/** The largest file prefix one preview reads. */
const MAX_PREVIEW_BYTES = 256 * 1024;

/**
 * The deepest level one name search walks.
 *
 * A search is a look for a name, not a crawl of the whole disk: the walk stops
 * at this depth so a search under a large tree still answers in a moment.
 */
const MAX_SEARCH_DEPTH = 8;

/** The largest number of entries one name search reports. */
const MAX_SEARCH_RESULTS = 500;

/** The largest output one command may print. */
const MAX_COMMAND_OUTPUT = 64 * 1024;

/** The longest one command may run. */
const COMMAND_TIMEOUT_MS = 20_000;

/**
 * The bytes one content probe reads.
 *
 * Every container this sniffer knows is recognised by its first bytes, so a
 * short head is enough; a kilobyte would only slow the probe down.
 */
const SNIFF_BYTES = 512;

/**
 * The kinds a content probe reports.
 *
 * The page needs three answers, not one: a picture is shown as a picture, a
 * text file is shown as text, and everything else says so instead of
 * printing noise.
 */
const KIND_IMAGE = 'image';
const KIND_TEXT = 'text';
const KIND_BINARY = 'binary';

/**
 * How many free names one upload may try before it gives up.
 *
 * A name is only taken when another file already holds it, so the walk ends
 * at the first free name; the bound only keeps a pathological directory from
 * turning one upload into an endless search.
 */
const MAX_NAME_ATTEMPTS = 1000;

/**
 * The byte limit one upload may carry, when no attachment service states one.
 *
 * An upload travels as one Remote call, so it is bounded by the attachment
 * image limit. The page learns the real number from {@link HostFiles.limits}
 * so it can refuse an oversized upload before reading its bytes. Downloads do
 * not go through that limit: they stream from disk over the route below.
 */
const DEFAULT_MAX_BYTES = 20 * 1024 * 1024;

/**
 * The path the page downloads a host file from.
 *
 * The Harness's own file route buffers one response under the attachment
 * image limit, so it cannot hand over a larger file. This route streams the
 * same absolute host path from disk instead, with flat memory cost, and it is
 * registered inside the Connection's authentication fence, so only the page's
 * own peer reaches it.
 */
const DOWNLOAD_PATH = '/api/host-files/download';

/**
 * The content types the page tells images apart by.
 *
 * The browser's file route decides the served type by extension, so the page
 * reads the same table to know in advance which files can be shown as an
 * image. Anything unknown is served as a plain byte stream.
 */
const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
  '.heic': 'image/heic',
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.json': 'application/json',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.ts': 'text/plain',
  '.css': 'text/css',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.xml': 'application/xml',
  '.yaml': 'text/yaml',
  '.yml': 'text/yaml',
  '.toml': 'text/plain',
  '.csv': 'text/csv',
  '.log': 'text/plain',
  '.sh': 'text/x-shellscript',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.gz': 'application/gzip',
  '.tar': 'application/x-tar',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/** The file kind a directory entry carries over the wire. */
const KIND_FILE = 'file';
const KIND_DIRECTORY = 'directory';
const KIND_OTHER = 'other';

/**
 * The content type one file name implies.
 *
 * @param name - the file name or path.
 * @returns the content type, or undefined when the extension is unknown.
 */
function mimeFor(name) {
  const extension = parse(String(name)).ext.toLowerCase();
  return MIME_TYPES[extension];
}

/**
 * The container signatures the sniffer knows.
 *
 * Each entry lists the bytes that start the file and the content type they
 * imply. The order is the order of the checks: the more specific containers
 * come first, so a ZIP that is really an Office document is still a ZIP.
 */
const SIGNATURES = [
  { bytes: [0x89, 0x50, 0x4e, 0x47], kind: KIND_IMAGE, mime: 'image/png' },
  { bytes: [0xff, 0xd8, 0xff], kind: KIND_IMAGE, mime: 'image/jpeg' },
  { bytes: [0x47, 0x49, 0x46, 0x38], kind: KIND_IMAGE, mime: 'image/gif' },
  { bytes: [0x42, 0x4d], kind: KIND_IMAGE, mime: 'image/bmp' },
  { bytes: [0x00, 0x00, 0x01, 0x00], kind: KIND_IMAGE, mime: 'image/x-icon' },
  { bytes: [0x49, 0x49, 0x2a, 0x00], kind: KIND_IMAGE, mime: 'image/tiff' },
  { bytes: [0x4d, 0x4d, 0x00, 0x2a], kind: KIND_IMAGE, mime: 'image/tiff' },
  { bytes: [0x25, 0x50, 0x44, 0x46], kind: KIND_BINARY, mime: 'application/pdf' },
  { bytes: [0x50, 0x4b, 0x03, 0x04], kind: KIND_BINARY, mime: 'application/zip' },
  { bytes: [0x1f, 0x8b], kind: KIND_BINARY, mime: 'application/gzip' },
  { bytes: [0x49, 0x44, 0x33], kind: KIND_BINARY, mime: 'audio/mpeg' },
  { bytes: [0x4f, 0x67, 0x67, 0x53], kind: KIND_BINARY, mime: 'audio/ogg' },
];

/**
 * Whether one head starts with the given bytes.
 *
 * @param head - the file's leading bytes.
 * @param bytes - the signature to look for.
 * @param offset - where the signature starts in the head.
 * @returns true when the head carries the signature.
 */
function startsWith(head, bytes, offset = 0) {
  if (head.length < offset + bytes.length) return false;
  for (let index = 0; index < bytes.length; index += 1) {
    if (head[offset + index] !== bytes[index]) return false;
  }
  return true;
}

/**
 * The content type one file's leading bytes imply.
 *
 * The bytes decide, never the name: a picture that was renamed to `.txt` is
 * still a picture, and a text file with no extension at all is still text.
 * Content that matches no signature is text when it decodes as UTF-8 without
 * a NUL byte, and binary otherwise.
 *
 * @param head - the file's leading bytes.
 * @returns the content type and the kind of content the file holds.
 */
function sniff(head) {
  for (const signature of SIGNATURES) {
    if (startsWith(head, signature.bytes)) return { kind: signature.kind, mime: signature.mime };
  }
  if (startsWith(head, [0x52, 0x49, 0x46, 0x46])) {
    if (startsWith(head, [0x57, 0x45, 0x42, 0x50], 8)) return { kind: KIND_IMAGE, mime: 'image/webp' };
    if (startsWith(head, [0x57, 0x41, 0x56, 0x45], 8)) return { kind: KIND_BINARY, mime: 'audio/wav' };
  }
  if (startsWith(head, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brand = head.subarray(8, 12).toString('latin1');
    if (brand === 'avif' || brand === 'avis') return { kind: KIND_IMAGE, mime: 'image/avif' };
    if (brand === 'heic' || brand === 'heix' || brand === 'mif1') return { kind: KIND_IMAGE, mime: 'image/heic' };
    return { kind: KIND_BINARY, mime: 'video/mp4' };
  }
  const text = head.toString('utf8');
  if (text.startsWith('<svg') || (text.startsWith('<?xml') && text.includes('<svg'))) {
    return { kind: KIND_IMAGE, mime: 'image/svg+xml' };
  }
  if (head.includes(0)) return { kind: KIND_BINARY, mime: undefined };
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(head);
    return { kind: KIND_TEXT, mime: 'text/plain' };
  } catch {
    // The head may have been cut in the middle of a character; a shorter head
    // that decodes is still text.
  }
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(head.subarray(0, Math.max(0, head.length - 3)));
    return { kind: KIND_TEXT, mime: 'text/plain' };
  } catch {
    return { kind: KIND_BINARY, mime: undefined };
  }
}

/**
 * The fingerprint of one file's bytes.
 *
 * Two files with the same fingerprint hold the same content, which is what
 * lets an upload recognise the file that is already there.
 *
 * @param bytes - the file's bytes.
 * @returns the fingerprint, as hexadecimal.
 */
function fingerprint(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * One file name, free of path syntax.
 *
 * The name has to stay a single path segment, which keeps the target inside
 * the directory the page is showing. Control characters are stripped, so a
 * name that a file system would refuse never reaches the write.
 *
 * @param name - the name the caller gave.
 * @returns the name to write under.
 */
function safeSegment(name) {
  if (typeof name !== 'string') throw new Error('the upload carries no name');
  const cleaned = name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (cleaned === '' || cleaned === '.' || cleaned === '..' || /[/\\]/.test(cleaned)) {
    throw new Error(`"${String(name)}" is not a single path segment`);
  }
  if (cleaned.length > 200) throw new Error(`"${String(name)}" is too long a file name`);
  return cleaned;
}

/**
 * The host filesystem service.
 *
 * Every method keeps the plain signature the Gateway reads from the source:
 * business parameters first, an optional `signal` last.
 */
class HostFiles {
  constructor(ctx) {
    this.ctx = ctx;
  }

  /**
   * The places the page offers as one-click jumps.
   *
   * The directory the Harness itself runs in comes first: it is the project
   * the session works in, and it is where the page opens when it has no
   * directory of its own yet.
   *
   * @returns the absolute paths worth jumping to.
   */
  async roots() {
    const seen = new Set();
    const paths = [];
    const add = (value) => {
      if (typeof value !== 'string' || value.length === 0) return;
      const absolute = resolve(value);
      if (seen.has(absolute)) return;
      seen.add(absolute);
      paths.push(absolute);
    };
    add(process.cwd());
    add(homedir());
    add(tmpdir());
    add(parse(process.cwd()).root);
    return paths;
  }

  /**
   * The direct children of one directory, with the metadata the page lists.
   *
   * @param path - the directory to list; absent or empty lists the directory
   *               the Harness itself runs in.
   * @param signal - caller lifetime.
   * @returns the directory's children, its parent, and whether the level was cut.
   */
  async list(path, signal) {
    const target = await this.resolveDirectory(path);
    const dirents = await readdir(target, { withFileTypes: true });
    const entries = [];
    let truncated = false;
    for (const dirent of dirents) {
      if (signal?.aborted === true) throw new Error('the listing was cancelled');
      if (entries.length >= MAX_ENTRIES) {
        truncated = true;
        break;
      }
      const child = join(target, dirent.name);
      let kind = KIND_OTHER;
      let size;
      let modified;
      try {
        const info = await statPath(child);
        kind = info.isDirectory() ? KIND_DIRECTORY : info.isFile() ? KIND_FILE : KIND_OTHER;
        size = info.size;
        modified = info.mtimeMs;
      } catch {
        kind = KIND_OTHER;
      }
      entries.push({
        name: dirent.name,
        path: child,
        kind,
        size,
        modified,
        mime: kind === KIND_FILE ? mimeFor(dirent.name) : undefined,
        hidden: dirent.name.startsWith('.'),
      });
    }
    entries.sort((left, right) => {
      if (left.kind !== right.kind) return left.kind === KIND_DIRECTORY ? -1 : 1;
      return left.name.localeCompare(right.name);
    });
    const parent = dirname(target);
    return {
      path: target,
      parent: parent === target ? null : parent,
      home: homedir(),
      entries,
      truncated,
    };
  }

  /**
   * The metadata of one path, without its contents.
   *
   * @param path - the file or directory to describe.
   * @param signal - caller lifetime.
   * @returns the path's kind, size, and modification time.
   */
  async stat(path, signal) {
    const target = this.resolve(path);
    if (signal?.aborted === true) throw new Error('the probe was cancelled');
    const info = await statPath(target);
    const kind = info.isDirectory() ? KIND_DIRECTORY : info.isFile() ? KIND_FILE : KIND_OTHER;
    return {
      path: target,
      kind,
      size: info.size,
      modified: info.mtimeMs,
      mime: kind === KIND_FILE ? mimeFor(parse(target).base) : undefined,
    };
  }

  /**
   * The limits the page has to respect when it hands a file to the browser.
   *
   * The browser downloads through the Harness's own file route, and that route
   * bounds one response. The attachment service owns the number; the page
   * reads it here so it can refuse an oversized file instead of starting a
   * download that would fail halfway.
   *
   * @returns the largest file one download may carry.
   */
  async limits() {
    const attachments = this.ctx.get('attachments');
    const stated = attachments?.imageLimits?.maxImageBytes;
    return { maxBytes: typeof stated === 'number' && stated > 0 ? stated : DEFAULT_MAX_BYTES };
  }

  /**
   * The leading bytes of one text file, decoded for the preview pane.
   *
   * @param path - the file to preview.
   * @param signal - caller lifetime.
   * @returns the decoded prefix, whether the file is binary, and whether it was cut.
   */
  async read(path, signal) {
    const target = this.resolve(path);
    const info = await statPath(target);
    if (!info.isFile()) throw new Error(`"${target}" is not a regular file`);
    if (signal?.aborted === true) throw new Error('the preview was cancelled');
    const handle = await open(target, 'r');
    try {
      const buffer = Buffer.alloc(MAX_PREVIEW_BYTES);
      const { bytesRead } = await handle.read(buffer, 0, MAX_PREVIEW_BYTES, 0);
      const prefix = buffer.subarray(0, bytesRead);
      const binary = prefix.includes(0);
      return {
        path: target,
        size: info.size,
        modified: info.mtimeMs,
        binary,
        truncated: info.size > bytesRead,
        text: binary ? '' : new TextDecoder('utf-8').decode(prefix),
      };
    } finally {
      await handle.close();
    }
  }

  /**
   * What one file holds, judged by its bytes.
   *
   * The name of a file says what its owner meant it to be; the bytes say
   * what it is. The page asks this before it previews a file, so a picture
   * that was renamed is still shown as a picture, and a text file without an
   * extension is still shown as text.
   *
   * @param path - the file to probe.
   * @param signal - caller lifetime.
   * @returns the file's kind, content type, size, and modification time.
   */
  async inspect(path, signal) {
    const target = this.resolve(path);
    const info = await statPath(target);
    if (!info.isFile()) throw new Error(`"${target}" is not a regular file`);
    if (signal?.aborted === true) throw new Error('the probe was cancelled');
    const handle = await open(target, 'r');
    try {
      const buffer = Buffer.alloc(SNIFF_BYTES);
      const { bytesRead } = await handle.read(buffer, 0, SNIFF_BYTES, 0);
      const { kind, mime } = sniff(buffer.subarray(0, bytesRead));
      return { path: target, kind, mime, size: info.size, modified: info.mtimeMs };
    } finally {
      await handle.close();
    }
  }

  /**
   * Create one directory inside another.
   *
   * @param path - the parent directory.
   * @param name - the new directory's single path segment.
   * @param signal - caller lifetime.
   * @returns the created directory's absolute path.
   */
  async mkdir(path, name, signal) {
    const parent = await this.resolveDirectory(path);
    if (typeof name !== 'string' || name.trim() === '' || name === '.' || name === '..' || /[/\\]/.test(name)) {
      throw new Error(`"${String(name)}" is not a single path segment`);
    }
    if (signal?.aborted === true) throw new Error('the creation was cancelled');
    const target = join(parent, name);
    await makeDirectory(target);
    return { path: target };
  }

  /**
   * Create one empty file inside a directory.
   *
   * The name has to be a single path segment, which keeps the target inside
   * the directory the page is showing, and a name that is already taken is
   * never replaced: the write fails instead of emptying a file that is there.
   *
   * @param path - the parent directory.
   * @param name - the new file's single path segment.
   * @param signal - caller lifetime.
   * @returns the written file's absolute path and its size.
   */
  async createFile(path, name, signal) {
    const parent = await this.resolveDirectory(path);
    const segment = safeSegment(name);
    if (signal?.aborted === true) throw new Error('the creation was cancelled');
    const target = join(parent, segment);
    await writeFile(target, '', { flag: 'wx' });
    return { path: target, name: segment, size: 0 };
  }

  /**
   * Rename one entry inside the directory that holds it.
   *
   * The new name is a single path segment, so the entry stays where it is; a
   * name that is already taken is refused instead of replaced, and a name
   * equal to the current one is answered without touching the disk.
   *
   * @param path - the file or directory to rename.
   * @param name - the new single-segment name.
   * @param signal - caller lifetime.
   * @returns the entry's new absolute path and name.
   */
  async rename(path, name, signal) {
    const source = this.resolve(path);
    const segment = safeSegment(name);
    if (signal?.aborted === true) throw new Error('the rename was cancelled');
    const target = join(dirname(source), segment);
    if (target === source) return { path: source, name: segment };
    let exists = false;
    try {
      await statPath(target);
      exists = true;
    } catch (cause) {
      if (cause?.code !== 'ENOENT') throw cause;
    }
    if (exists) throw new Error(`"${segment}" already exists`);
    await renamePath(source, target);
    return { path: target, name: segment };
  }

  /**
   * Delete one file or one directory and everything under it.
   *
   * The root of the filesystem is never a target: the page may delete the
   * folder it is showing, but not the whole machine.
   *
   * @param path - the file or directory to delete.
   * @param signal - caller lifetime.
   * @returns the absolute path that was removed.
   */
  async deleteEntry(path, signal) {
    const target = this.resolve(path);
    if (target === parse(target).root) {
      throw new Error('the filesystem root cannot be removed');
    }
    if (signal?.aborted === true) throw new Error('the deletion was cancelled');
    await rm(target, { recursive: true, force: false });
    return { path: target };
  }

  /**
   * Find the entries whose name holds a string.
   *
   * The walk starts at one directory and goes down, bounded by the depth and
   * by the number of results, so a search answers in a moment and never walks
   * a whole disk. A symbolic link is never followed, so the walk cannot loop.
   *
   * @param path - the directory to search under.
   * @param query - the text the name has to hold.
   * @param signal - caller lifetime.
   * @returns the matching entries and whether the walk was cut short.
   */
  async search(path, query, signal) {
    const root = await this.resolveDirectory(path);
    const needle = String(query ?? '').trim().toLowerCase();
    if (needle === '') return { path: root, entries: [], truncated: false };
    const entries = [];
    let truncated = false;
    const walk = async (directory, depth) => {
      let dirents;
      try {
        dirents = await readdir(directory, { withFileTypes: true });
      } catch {
        return;
      }
      for (const dirent of dirents) {
        if (signal?.aborted === true) throw new Error('the search was cancelled');
        if (entries.length >= MAX_SEARCH_RESULTS) {
          truncated = true;
          return;
        }
        const child = join(directory, dirent.name);
        if (dirent.name.toLowerCase().includes(needle)) {
          let kind = KIND_OTHER;
          let size;
          let modified;
          try {
            const info = await statPath(child);
            kind = info.isDirectory() ? KIND_DIRECTORY : info.isFile() ? KIND_FILE : KIND_OTHER;
            size = info.size;
            modified = info.mtimeMs;
          } catch {
            kind = KIND_OTHER;
          }
          entries.push({
            name: dirent.name,
            path: child,
            kind,
            size,
            modified,
            mime: kind === KIND_FILE ? mimeFor(dirent.name) : undefined,
            hidden: dirent.name.startsWith('.'),
          });
        }
        if (dirent.isDirectory() && depth < MAX_SEARCH_DEPTH) await walk(child, depth + 1);
      }
    };
    await walk(root, 0);
    entries.sort((left, right) => {
      if (left.kind !== right.kind) return left.kind === KIND_DIRECTORY ? -1 : 1;
      return left.name.localeCompare(right.name);
    });
    return { path: root, entries, truncated };
  }

  /**
   * What the repository around one directory has changed.
   *
   * Git is asked, not guessed: the command reads the status of the working
   * tree and prints one line per change, with the branch in the first line.
   *
   * @param path - the directory inside the repository.
   * @param signal - caller lifetime.
   * @returns the branch, the changes, and the directory that was read.
   */
  async git(path, signal) {
    const directory = await this.resolveDirectory(path);
    if (signal?.aborted === true) throw new Error('the probe was cancelled');
    let root;
    try {
      const result = await execFile('git', ['rev-parse', '--show-toplevel'], {
        cwd: directory,
        timeout: COMMAND_TIMEOUT_MS,
        maxBuffer: MAX_COMMAND_OUTPUT,
        windowsHide: true,
      });
      root = result.stdout.trim();
    } catch (cause) {
      if (cause?.code === 'ENOENT') throw new Error('git is not installed on this machine');
      throw new Error('this directory is not inside a Git repository');
    }
    let stdout;
    try {
      const result = await execFile('git', ['status', '--porcelain=v1', '--branch'], {
        cwd: directory,
        timeout: COMMAND_TIMEOUT_MS,
        maxBuffer: MAX_COMMAND_OUTPUT,
        windowsHide: true,
      });
      stdout = result.stdout;
    } catch (cause) {
      const stderr = String(cause?.stderr ?? '');
      throw new Error(stderr.trim() === '' ? 'git could not be read' : stderr.trim());
    }
    const changes = [];
    let branch = '';
    for (const line of stdout.split('\n')) {
      if (line === '') continue;
      if (line.startsWith('##')) {
        branch = line.slice(2).split('...')[0].trim();
        continue;
      }
      changes.push({ status: line.slice(0, 2).trim(), path: line.slice(3).trim() });
    }
    return { path: directory, root, branch, changes };
  }

  /**
   * Run one command in a directory and report what it printed.
   *
   * The command is the one the person at the keyboard wrote, so it runs in a
   * shell of its own. The run is bounded in time and in output, and it starts
   * in the directory the page is showing.
   *
   * @param path - the directory to run in.
   * @param command - the command line to run.
   * @param signal - caller lifetime.
   * @returns the command, its exit code, and what it printed.
   */
  async exec(path, command, signal) {
    const directory = await this.resolveDirectory(path);
    const line = String(command ?? '').trim();
    if (line === '') throw new Error('the command is empty');
    if (signal?.aborted === true) throw new Error('the command was cancelled');
    try {
      const result = await execFile(line, {
        cwd: directory,
        shell: true,
        timeout: COMMAND_TIMEOUT_MS,
        maxBuffer: MAX_COMMAND_OUTPUT,
        windowsHide: true,
      });
      return { command: line, code: 0, stdout: result.stdout, stderr: result.stderr };
    } catch (cause) {
      if (cause?.killed === true || cause?.signal === 'SIGTERM') {
        return {
          command: line,
          code: 124,
          stdout: String(cause?.stdout ?? ''),
          stderr: 'the command ran too long and was stopped',
        };
      }
      return {
        command: line,
        code: typeof cause?.code === 'number' ? cause.code : 1,
        stdout: String(cause?.stdout ?? ''),
        stderr: String(cause?.stderr ?? '') || String(cause?.message ?? '').replace(/^Command failed:[^\n]*\n?/, ''),
      };
    }
  }

  /**
   * Create one directory inside another, with the directories above it.
   *
   * A dropped folder arrives as a path of segments, and the tree it holds has
   * to exist before its files can be written into it. The segments are read
   * as names, never as a path: a segment that tries to climb out of the
   * directory is dropped.
   *
   * @param path - the parent directory.
   * @param relative - the segments of the directory to create.
   * @param signal - caller lifetime.
   * @returns the created directory's absolute path.
   */
  async mkdirp(path, relative, signal) {
    const parent = await this.resolveDirectory(path);
    const segments = String(relative ?? '')
      .split('/')
      .filter((segment) => segment !== '' && segment !== '.' && segment !== '..');
    if (segments.length === 0) return { path: parent };
    if (signal?.aborted === true) throw new Error('the creation was cancelled');
    const target = join(parent, ...segments);
    await makeDirectory(target, { recursive: true });
    return { path: target };
  }

  /**
   * Write one file the browser handed over into a directory.
   *
   * The bytes travel as canonical base64 — the wire form the Harness's own
   * attachment endpoints admit — so one upload is one Remote call. The name
   * has to be a single path segment, which keeps the target inside the
   * directory the page is showing, and a file that is already there is never
   * replaced:
   *
   * - the very same bytes under that name are left alone, and the upload
   *   answers that the file was already there;
   * - other bytes under that name are written beside it, under the first
   *   free name, so an upload never fails over a name another file holds.
   *
   * @param path - the parent directory.
   * @param name - the new file's single path segment.
   * @param data - the file's bytes, canonical base64.
   * @param signal - caller lifetime.
   * @returns the written file's absolute path, its name, and its size.
   */
  async upload(path, name, data, signal) {
    const parent = await this.resolveDirectory(path);
    const segment = safeSegment(name);
    if (typeof data !== 'string') throw new Error('the upload carries no data');
    const bytes = Buffer.from(data, 'base64');
    if (bytes.toString('base64') !== data) throw new Error('the upload is not canonical base64');
    const { maxBytes } = await this.limits();
    if (bytes.length > maxBytes) throw new Error(`the upload is larger than ${maxBytes} bytes`);
    if (signal?.aborted === true) throw new Error('the upload was cancelled');
    const written = await this.writeUnique(join(parent, segment), bytes);
    return {
      path: written.path,
      name: parse(written.path).base,
      size: bytes.length,
      deduplicated: written.deduplicated,
    };
  }

  /**
   * Write one file under a name that is free, or recognise the file that is
   * already there.
   *
   * The bytes are compared with what is on disk, so an upload that repeats
   * what is already there never writes a second copy: the file that holds the
   * same bytes is named back, whether it answers to the requested name or to
   * one of the free names beside it. Bytes that are not on disk are written
   * under the first free name, so an upload never fails over a name another
   * file happens to hold.
   *
   * @param target - the absolute path the caller named.
   * @param bytes - the file's bytes.
   * @returns the path the bytes were written to, and whether they were
   *          already there under that name.
   */
  async writeUnique(target, bytes) {
    const digest = fingerprint(bytes);
    const state = await this.fileState(target, bytes, digest);
    if (state === 'same') return { path: target, deduplicated: true };
    if (state === 'missing') {
      try {
        await writeFile(target, bytes, { flag: 'wx' });
        return { path: target, deduplicated: false };
      } catch (cause) {
        if (cause?.code !== 'EEXIST') throw cause;
      }
    }
    const parsed = parse(target);
    for (let index = 1; index <= MAX_NAME_ATTEMPTS; index += 1) {
      const candidate = join(parsed.dir, `${parsed.name} (${index})${parsed.ext}`);
      const candidateState = await this.fileState(candidate, bytes, digest);
      if (candidateState === 'same') {
        return { path: candidate, deduplicated: true };
      }
      if (candidateState === 'missing') {
        try {
          await writeFile(candidate, bytes, { flag: 'wx' });
          return { path: candidate, deduplicated: false };
        } catch (cause) {
          if (cause?.code !== 'EEXIST') throw cause;
          continue;
        }
      }
    }
    throw new Error(`the directory holds too many files named "${parsed.base}"`);
  }

  /**
   * How one file on disk stands against the bytes an upload carries.
   *
   * The size is compared first, so the bytes are only read when the two
   * could be the same at all.
   *
   * @param target - the absolute path to look at.
   * @param bytes - the bytes to look for.
   * @param digest - the fingerprint of those bytes.
   * @returns `missing` when there is no file, `same` when the file holds
   *          exactly those bytes, `different` when it holds something else.
   */
  async fileState(target, bytes, digest) {
    const info = await statPath(target).catch((cause) => {
      if (cause?.code === 'ENOENT' || cause?.code === 'EISDIR') return undefined;
      throw cause;
    });
    if (info === undefined) return 'missing';
    if (!info.isFile() || info.size !== bytes.length) return 'different';
    const handle = await open(target, 'r');
    try {
      const current = Buffer.alloc(bytes.length);
      await handle.read(current, 0, bytes.length, 0);
      return fingerprint(current) === digest ? 'same' : 'different';
    } finally {
      await handle.close();
    }
  }

  /**
   * One absolute path: a relative one resolves against the process's directory.
   *
   * @param path - the path the caller named.
   * @returns the absolute path.
   */
  resolve(path) {
    if (typeof path !== 'string' || path.trim() === '') return resolve(process.cwd());
    return resolve(path);
  }

  /**
   * One absolute directory path; a file is not a directory to list.
   *
   * @param path - the directory the caller named.
   * @returns the absolute directory path.
   */
  async resolveDirectory(path) {
    const target = this.resolve(path);
    const info = await statPath(target);
    if (!info.isDirectory()) throw new Error(`"${target}" is not a directory`);
    return target;
  }
}

/**
 * One download name, phrased for a Content-Disposition header.
 *
 * A filename is not a header value: quotes, backslashes, control characters
 * and non-ASCII bytes all need a form the header grammar admits. The ASCII
 * fallback is quoted for old clients, and the RFC 5987 form carries the real
 * name to everything current.
 *
 * @param name - the file's own name.
 * @returns the Content-Disposition header value.
 */
function contentDisposition(name) {
  const fallback = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_') || 'download';
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/**
 * Answer one download request by streaming a host file to the browser.
 *
 * A download hands over the whole file, so it runs on its own route instead
 * of the Harness's file route, which buffers a response under the attachment
 * image limit. The file is streamed from disk with a flat memory cost, and
 * the Connection's authentication fence keeps the route to the page's own
 * peer. The browser saves the response under the file's own name.
 *
 * @param request - the authenticated GET or HEAD request.
 * @returns the file's stream, or the response that says why there is none.
 */
async function serveDownload(request) {
  const fail = (status, text) => new Response(request.method === 'HEAD' ? null : text, {
    status,
    headers: {
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
    },
  });
  const path = new URL(request.url).searchParams.get('path');
  if (path === null || path.length === 0) return fail(400, 'missing path');
  if (path.includes('\0') || !isAbsolute(path)) return fail(400, 'absolute path required');
  let info;
  try {
    info = await statPath(path);
  } catch (cause) {
    if (cause?.code === 'ENOENT' || cause?.code === 'ENOTDIR') return fail(404, 'not found');
    if (cause?.code === 'EACCES' || cause?.code === 'EPERM') return fail(403, 'permission denied');
    throw cause;
  }
  if (!info.isFile()) return fail(403, 'not a regular file');
  const name = parse(path).base;
  const headers = {
    // `no-transform` keeps the Web server's gzip middleware off a response
    // that is already a file's own bytes, so Content-Length survives and a
    // large binary is not re-compressed on the way out.
    'cache-control': 'private, no-store, no-transform',
    'content-type': mimeFor(name) ?? 'application/octet-stream',
    'content-length': String(info.size),
    'content-disposition': contentDisposition(name),
    'x-content-type-options': 'nosniff',
    'content-security-policy': "sandbox; default-src 'none'",
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const stream = createReadStream(path);
  const abort = () => stream.destroy();
  request.signal.addEventListener('abort', abort, { once: true });
  stream.once('close', () => request.signal.removeEventListener('abort', abort));
  return new Response(Readable.toWeb(stream), { headers });
}

/**
 * Mark the service's methods as remotely callable.
 *
 * The descriptor is the one the protocol package writes for its own `@Remote`
 * decorator: the method names, and the fact that each is a direct invocation.
 */
Object.defineProperty(HostFiles.prototype, REMOTE_METHODS, {
  configurable: true,
  value: Object.freeze({
    version: 1,
    methods: Object.freeze(
      ['roots', 'list', 'stat', 'read', 'inspect', 'mkdir', 'mkdirp', 'createFile', 'rename', 'deleteEntry', 'upload', 'search', 'git', 'exec', 'limits'].map((method) =>
        Object.freeze({ method, invocation: Object.freeze({ kind: 'direct' }) }),
      ),
    ),
  }),
});

/**
 * Register the host filesystem service and its Remote binding.
 *
 * @param ctx - the plugin's Host context.
 */
export function apply(ctx) {
  const service = new HostFiles(ctx);
  service.typertRemote = Object.freeze({ service, serviceKey: NAMESPACE, namespace: NAMESPACE });
  ctx.provide(NAMESPACE, service);
  ctx.inject(['connection'], (scope) => {
    scope.effect(() => scope.connection.fetch.register({
      path: DOWNLOAD_PATH,
      methods: ['GET', 'HEAD'],
      requestBody: 'buffered',
      fetch: (request) => serveDownload(request),
    }), 'host-file-explorer: download route');
  });
}

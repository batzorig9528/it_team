import { openSync, readSync, closeSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, resolve, sep } from "node:path";

function tool(name) {
  if (/^(Edit|Write|MultiEdit|NotebookEdit|apply_patch)$/i.test(name))
    return "edit";
  if (/^(Bash|exec|exec_command|shell|shell_command)$/i.test(name))
    return "command";
  if (/^(Read|Grep|Glob|view_image)$/i.test(name)) return "read";
  if (/^(Task|Agent|spawn_agent)$/i.test(name)) return "delegate";
  return "tool";
}

// Never return free-form text, tool arguments, file names or session IDs.
export function activity(source, row) {
  const at = Date.parse(row?.timestamp);
  if (!Number.isFinite(at)) return;
  let type;
  if (source === "codex") {
    const p = row.payload;
    if (row.type === "event_msg")
      type = new Map([
        ["task_started", "start"],
        ["task_complete", "end"],
        ["turn_aborted", "stop"],
      ]).get(p?.type);
    if (
      row.type === "response_item" &&
      ["function_call", "custom_tool_call"].includes(p?.type)
    )
      type = tool(p.name);
  } else {
    const parts = row.message?.content;
    if (
      row.type === "user" &&
      !row.isMeta &&
      (typeof parts === "string" ||
        (Array.isArray(parts) && parts.some((p) => p.type === "text")))
    )
      type = "start";
    if (row.type === "assistant") {
      const call =
        Array.isArray(parts) && parts.find((p) => p.type === "tool_use");
      if (call) type = tool(call.name);
      else if (row.message?.stop_reason === "end_turn") type = "end";
      else type = "reply";
    }
    if (row.type === "system" && row.subtype === "turn_duration") type = "end";
  }
  if (type) return { source, at, type };
}

function entries(path) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

function files(dir) {
  return entries(dir)
    .filter((e) => e.isFile() && e.name.endsWith(".jsonl"))
    .map((e) => join(dir, e.name));
}

function days(now) {
  const dirs = new Set();
  for (let i = 0; i < 7; i++) {
    const date = new Date(now - i * 86400000);
    dirs.add(date.toISOString().slice(0, 10).replaceAll("-", "/"));
    dirs.add(
      [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("/"),
    );
  }
  return dirs;
}

function chunk(fd, start, length) {
  const buffer = Buffer.alloc(length);
  return buffer
    .subarray(0, readSync(fd, buffer, 0, length, start))
    .toString("utf8");
}

export function monitor(
  project,
  {
    claude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"),
    codex = process.env.CODEX_HOME || join(homedir(), ".codex"),
  } = {},
) {
  const base = resolve(project);
  const slug = base.replace(/[^a-zA-Z0-9]/g, "-");
  const cache = new Map();
  function scan(file, source) {
    const { size, ino } = statSync(file);
    let state = cache.get(file);
    if (!state || state.ino !== ino || state.size > size) {
      state = { ino, size: 0, events: [], matches: null, offset: 0 };
      cache.set(file, state);
    }
    if (state.size === size || state.matches === false) return state.events;
    const fd = openSync(file, "r");
    try {
      if (state.matches === null) {
        // Require structured metadata, never a cwd nested in a prompt or tool call.
        const header = chunk(fd, 0, Math.min(size, 256 * 1024));
        for (const line of header.split("\n").slice(0, -1)) {
          let row;
          try {
            row = JSON.parse(line);
          } catch {
            continue;
          }
          const meta =
            source === "codex"
              ? row?.type === "session_meta" && row.payload
              : row;
          if (typeof meta?.cwd !== "string" || !isAbsolute(meta.cwd)) continue;
          const path = resolve(meta.cwd);
          state.matches =
            (path === base || path.startsWith(base + sep)) &&
            meta.source?.subagent?.other !== "guardian";
          break;
        }
        if (state.matches === null) {
          state.size = size;
          return [];
        }
        if (!state.matches) return [];
      }
      const start = Math.max(state.offset, size - 512 * 1024);
      const data = chunk(fd, start, size - start);
      const last = data.lastIndexOf("\n");
      state.size = size;
      if (last < 0) return state.events;
      state.offset = size - Buffer.byteLength(data.slice(last + 1));
      for (const line of data.slice(0, last).split("\n")) {
        try {
          const event = activity(source, JSON.parse(line));
          if (event) state.events.push(event);
        } catch {
          /* Skip malformed or truncated rows. */
        }
      }
      state.events = state.events.slice(-50);
      return state.events;
    } finally {
      closeSync(fd);
    }
  }
  return function snapshot(now = Date.now()) {
    const events = [],
      errors = [],
      seen = new Set(),
      latest = { claude: null, codex: null };
    for (const source of ["claude", "codex"]) {
      try {
        const projects = join(claude, "projects");
        const paths =
          source === "codex"
            ? [...days(now)].flatMap((day) =>
                files(join(codex, "sessions", day)),
              )
            : entries(projects)
                .filter(
                  (e) =>
                    e.isDirectory() &&
                    (e.name === slug || e.name.startsWith(slug + "-")),
                )
                .flatMap((e) => files(join(projects, e.name)));
        for (const path of paths) {
          seen.add(path);
          try {
            const recent = scan(path, source).filter(
              (e) => e.at >= now - 86400000 && e.at <= now + 5000,
            );
            events.push(...recent);
            const last = recent.at(-1);
            const active = (e) =>
              e && now - e.at < 120000 && !["end", "stop"].includes(e.type);
            const previous = latest[source];
            if (
              last &&
              (!previous ||
                (active(last) && !active(previous)) ||
                (active(last) === active(previous) && last.at > previous.at))
            )
              latest[source] = last;
          } catch (err) {
            if (err.code !== "ENOENT") errors.push(source);
          }
        }
      } catch {
        errors.push(source);
      }
    }
    for (const file of cache.keys()) if (!seen.has(file)) cache.delete(file);
    return {
      latest,
      events: events.sort((a, b) => b.at - a.at),
      errors: [...new Set(errors)],
    };
  };
}

import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
const store = join(root, ".agent-office", "runs");
const stages = ["brief", "dev", "qa", "review", "po", "done"];
const idPattern = /^[0-9a-f]{8}$/;
// On-demand specialists live in the side room; they have no pipeline stage.
export const specialists = ["architect", "devops", "security", "designer", "dba"];
const specState = { start: "working", pass: "done", fail: "failed", block: "blocked" };

export function advance(run, stage, result) {
  if (stage !== run.stage || stage === "done")
    throw Error("Expected stage: " + run.stage);
  verdict(run.blocked, stage, result);
  return {
    ...run,
    stage:
      result === "pass"
        ? stages[stages.indexOf(stage) + 1]
        : result === "fail"
          ? "dev"
          : stage,
    blocked: result === "block",
    round: run.round + Number(result === "fail"),
  };
}

function plan(specs) {
  if (!Array.isArray(specs) || !specs.length || specs.length > 50)
    throw Error("Supply 1–50 short task titles");
  return specs.map((spec, i) => {
    if (typeof spec !== "string") throw Error("Invalid task title");
    const [prefix, name, extra] = spec.split(":");
    const title = (name ?? prefix).trim();
    const depends = name === undefined ? [] : prefix.split(",");
    if (
      extra !== undefined ||
      !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ()+.,–—-]{0,59}$/u.test(title)
    )
      throw Error(
        "Use a short public task title (1–60 characters, no paths, URLs or secrets)",
      );
    if (
      depends.some(
        (ref) => !/^T[1-9]\d*$/.test(ref) || Number(ref.slice(1)) > i,
      )
    )
      throw Error(
        "Dependencies must reference earlier tasks, e.g. T1,T2:Integration",
      );
    return {
      id: "T" + (i + 1),
      title,
      depends,
      round: 1,
      stage: "queued",
      blocked: false,
      qa: "pending",
      review: "pending",
    };
  });
}

function schedule(run) {
  const tasks = run.tasks;
  if (tasks.every((t) => t.stage === "done")) {
    run.stage = "po";
    return;
  }
  run.stage = "dev";
  if (tasks.some((t) => t.stage === "dev" && !t.blocked)) return;
  const ready = tasks.find(
    (t) =>
      t.stage === "queued" &&
      t.depends.every(
        (ref) => tasks[Number(ref.slice(1)) - 1].stage === "done",
      ),
  );
  if (ready) ready.stage = "dev";
}

// Dependents have higher IDs, so one ordered pass invalidates the entire affected chain.
function reopen(run, id) {
  const affected = new Set([id]);
  for (const task of run.tasks) {
    if (task.id !== id && !task.depends.some((ref) => affected.has(ref)))
      continue;
    affected.add(task.id);
    if (task.stage !== "queued")
      Object.assign(task, {
        stage: "queued",
        round: task.round + 1,
        blocked: false,
        qa: "pending",
        review: "pending",
      });
  }
  run.round++;
  schedule(run);
}

function verdict(blocked, stage, result) {
  if (
    blocked ? result !== "resume" : !["pass", "fail", "block"].includes(result)
  )
    throw Error(
      blocked ? "Resume the blocked stage first" : "Use pass, fail or block",
    );
  if (result === "fail" && !["qa", "review", "po"].includes(stage))
    throw Error("Use block if the brief or implementation cannot be finished");
}

function applyEvent(run, { stage, result, task, round }) {
  if (!run.tasks) {
    if (task !== undefined || round !== undefined)
      throw Error("This is a single-stage run");
    return advance(run, stage, result);
  }
  if (run.stage === "brief" || run.stage === "po") {
    if (stage !== run.stage || round !== undefined)
      throw Error("Expected stage: " + run.stage);
    verdict(run.blocked, stage, result);
    if (result === "fail") {
      if (!run.tasks.some((t) => t.id === task))
        throw Error("Select the failed task: ID po fail T1");
      reopen(run, task);
    } else {
      if (task !== undefined) throw Error("Unexpected task ID");
      run.blocked = result === "block";
      if (result === "pass") {
        if (stage === "brief") schedule(run);
        else run.stage = "done";
      }
    }
    return run;
  }
  if (run.stage === "done") throw Error("Run is complete");
  const item = run.tasks.find((t) => t.id === task);
  if (!item || round !== item.round)
    throw Error("Unknown task or stale round. Check ID status");
  const check = stage === "qa" || stage === "review";
  if (
    check
      ? item.stage !== "checks" || item[stage] === "pass"
      : !["dev", "po"].includes(stage) || item.stage !== stage
  )
    throw Error("Invalid stage or duplicate verdict for " + task);
  verdict(check ? item[stage] === "blocked" : item.blocked, stage, result);
  if (result === "fail") {
    reopen(run, item.id);
    return run;
  }
  if (check) {
    item[stage] =
      result === "block" ? "blocked" : result === "pass" ? "pass" : "pending";
    item.blocked = item.qa === "blocked" || item.review === "blocked";
    if (item.qa === "pass" && item.review === "pass") item.stage = "po";
  } else {
    item.blocked = result === "block";
    // Resuming makes the task eligible again, without preempting another writer.
    if (stage === "dev" && result === "resume") item.stage = "queued";
    if (result === "pass") item.stage = stage === "dev" ? "checks" : "done";
  }
  schedule(run);
  return run;
}

function readRun(dir, id) {
  if (!idPattern.test(id)) throw Error("Invalid run ID");
  const path = join(dir, id);
  let run;
  const events = [];
  for (const file of readdirSync(path)
    .filter((f) => /^\d{6}\.json$/.test(f))
    .sort()) {
    const { source, at, stage, result, task, round, titles, role } = JSON.parse(
      readFileSync(join(path, file), "utf8"),
    );
    if (!Number.isSafeInteger(at)) throw Error("Invalid time");
    if (!run) {
      if (
        !["claude", "codex"].includes(source) ||
        result !== "start" ||
        stage !== "brief"
      )
        throw Error("Invalid run");
      run = { id, source, stage, blocked: false, round: 1 };
      if (titles !== undefined) run.tasks = plan(titles);
    } else if (stage === "spec") {
      if (!specialists.includes(role) || !specState[result])
        throw Error("Invalid specialist event");
      run = { ...run, specs: { ...run.specs, [role]: specState[result] } };
    } else run = applyEvent(run, { stage, result, task, round });
    events.push({
      at,
      source: run.source,
      stage,
      result,
      id,
      ...(task ? { task } : {}),
      ...(round ? { round } : {}),
      ...(stage === "spec" ? { role } : {}),
    });
    run.at = at;
  }
  if (!run) throw Error("Missing run");
  return { ...run, events };
}

export function listRuns(dir = store) {
  try {
    return readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && idPattern.test(entry.name))
      .flatMap((entry) => {
        try {
          return [readRun(dir, entry.name)];
        } catch {
          return [];
        } // A writer may still be creating the last event.
      })
      .sort((a, b) => b.at - a.at)
      .slice(0, 25);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

export function record([id, ...args], dir = store) {
  let index = 0;
  const event = { at: Date.now() };
  if (id === "start") {
    const [source, ...titles] = args;
    if (!["claude", "codex"].includes(source))
      throw Error("Use start claude or start codex");
    if (titles.length) {
      plan(titles);
      event.titles = titles;
    }
    id = randomBytes(4).toString("hex");
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    mkdirSync(join(dir, id), { mode: 0o700 });
    Object.assign(event, { source, stage: "brief", result: "start" });
  } else {
    const run = readRun(dir, id);
    if (args.length === 1 && args[0] === "status") return run;
    if (args.length === 3 && args[0] === "spec") {
      const [, role, result] = args;
      if (!specialists.includes(role) || !specState[result])
        throw Error("Use ID spec ROLE start|pass|fail|block, ROLE: " + specialists.join("|"));
      if (run.stage === "done") throw Error("Run is complete");
      Object.assign(event, { stage: "spec", role, result });
    } else if (args.length === 4) {
      const [task, round, stage, result] = args;
      Object.assign(event, { task, round: Number(round), stage, result });
    } else if (
      args.length === 2 ||
      (args.length === 3 && args[0] === "po" && args[1] === "fail")
    ) {
      const [stage, result, task] = args;
      Object.assign(event, { stage, result, task });
    } else throw Error("Use ID STAGE RESULT or ID TASK ROUND STAGE RESULT");
    if (event.stage !== "spec") applyEvent(run, event);
    index = run.events.length;
  }
  // Exclusive creation prevents two handoffs from overwriting one another.
  writeFileSync(
    join(dir, id, String(index).padStart(6, "0") + ".json"),
    JSON.stringify(event),
    { flag: "wx", mode: 0o600 },
  );
  return readRun(dir, id);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const { events, ...status } = record(process.argv.slice(2));
    console.log(JSON.stringify(status));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}

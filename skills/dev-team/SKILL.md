---
name: dev-team
description: Split features or fixes into tasks and run developer, independent QA, senior review and PO acceptance in parallel across tasks. Use for team delivery, багийн хөгжүүлэлт, ажлыг даалгаварт хуваах, зэрэгцээ QA, кодын хяналт or PO acceptance.
---

# Deliver a change as a team

Coordinate from the main session. The request is **$ARGUMENTS**. Include relevant earlier instructions, attachments and corrections. If the requested change is missing, ask for it before dispatching. Use the user's language in the report. Do not publish, commit, push, deploy or message people without authorization.

## Plan independently testable tasks

1. Record the original request in working context, starting git status and existing changes. Preserve user edits. Give each acceptance criterion an ID and an observable result. For UI work inspect the reference and capture the starting screen and interaction at the target viewports with safe data.
2. Split the request into small tasks, T1, T2, … in delivery order. For each list its criteria, scope, files or interfaces, dependencies and tests. Prefer independent slices so development can continue while checks run. Tasks sharing mutable files or requiring an unfinished interface must wait for those dependencies. Keep a genuinely indivisible fix as one task.
3. Start a run with one short, non-sensitive title per task. Prefix dependent titles with earlier task IDs, separated by commas and followed by a colon. The example below starts T1 and lets T2 proceed during T1's checks. T3 waits for both to be accepted. Replace the example with the actual plan.

```sh
node ~/.claude/dev-team/tools/agent-office/team.mjs start claude 'Хайлтын шүүлтүүр' 'Гар утасны цэс' 'T1,T2:Нэгдсэн дэлгэц'
```

Use `codex` in place of `claude` when coordinating from Codex. Retain the returned run ID. Only the coordinator writes tracker events, in order. Do not put prompts, paths, user data, secrets or findings in titles. Use generic labels if necessary. Running the tracker only records state. You must actually dispatch the workers below.

## Schedule work as results arrive

Use the Agent tool with the project agent names as subagent_type. If unavailable, give independent general-purpose workers the instructions in the corresponding `.claude/agents/*.md`. Pass the original request, criteria, relevant baseline evidence, constraints, task ID, round, paths and previous findings. For each verdict require its task ID, round, revision, findings and reproducible evidence.

- **Developer** — Dispatch `team-developer` only for the unblocked task marked `dev`. Keep one implementation writer. Record `dev block` only after the writer has stopped and any partial changes are isolated. This frees the writer for independent tasks. After `dev resume`, check status and wait if the resumed task is queued behind another writer. Require scoped implementation, tests, changed paths including new files, commands and results. Once ready, preserve a stable snapshot of that task's actual changes, with its starting point and revision ID. A local temporary copy with the exact diff and new files is sufficient. Avoid copying credentials, private databases or unrelated changes. Use separate test data, build outputs and ports where needed.
- **Parallel handoff** — On developer pass, **in one dispatch batch** start `team-qa` and `team-reviewer` against that same snapshot and `team-developer` on the newly eligible independent task. Use background agents when supported. Do not wait for QA to finish before starting senior review or the next independent work. QA runs the relevant checks and captures UI evidence. Senior reviews the full task diff against its baseline. Keep their verdicts separate. If isolation is unavailable, QA and review can still run together. Defer writing any overlapping files until their evidence is stable.
- **Task PO** — As soon as both checks pass for one task, dispatch `team-po` for its criteria and actual behavior. Supply before/after screenshots at the same viewports for UI changes. Continue processing other tasks concurrently. Check the returned state after every handoff and launch eligible work as capacity permits. Track dispatched task, round and role to avoid duplicate agents.
- **Rework** — On a correctable failure, give the developer the findings and reproduction steps. A new round invalidates prior verdicts for that task. Cancel or disregard outdated checks, collect additional findings as evidence only, and repeat QA, review and PO on the corrected snapshot. Never interrupt another task's active writer. Block a persistent issue after two unsuccessful repair attempts or when required evidence is unavailable. Continue independent work where safe.
- **Integrated acceptance** — Once every task is done, verify all changes coexist in the final working tree. Run integration/regression QA and senior review of the complete diff in parallel, then have PO compare the final behavior to all original criteria and UI references. If any fail, reopen the affected task, repeat the affected checks and re-run integrated acceptance. Refresh the plan for scope changes. A task pass alone never completes the run.

If delegation is unavailable, disclose it, label self-checks and leave independent approval pending. If a required reference or check is missing, report the concrete blocker. Never invent a screenshot, worker or pass.

## On-demand specialists

These agents are not part of the default developer → QA → review → PO flow and have no tracker stage. Dispatch one only when its area is touched, or when the user asks. Treat its output as part of a task: give it the task ID, scope and constraints, and have QA and senior review check any code it changes. Skip them for ordinary changes.

When you dispatch one, record it so the side room on the dashboard shows it. ROLE is architect, devops, security, designer or dba, and the result is `start` when dispatched, then `pass`, `fail` or `block` from its verdict (the first `start` can be sent again later for a new round):

`node ~/.claude/dev-team/tools/agent-office/team.mjs ID spec ROLE start`
`node ~/.claude/dev-team/tools/agent-office/team.mjs ID spec ROLE pass`

These events never change task stages or approvals.

- `team-architect` (read-only): large, cross-cutting or unclear work. Run before development to produce the design and task split.
- `team-devops`: CI/CD, build, Docker or infrastructure files, environment configuration, deployment steps, release readiness. It never deploys, pushes or touches production or secrets; such steps are handed to the user as a command or checklist.
- `team-security` (read-only): authentication, permissions, user input, queries, secrets, cookies, uploads, external calls. Run alongside senior review.
- `team-designer` (read-only): new or changed screens, wording, states, accessibility, responsive behavior. Run before development and when reviewing UI.
- `team-dba` (read-only): schema, migrations, indexes, query performance, data fixes. Never runs writes or migrations.

## Record actual outcomes

Run tracker commands with the absolute path shown (global install, works from any repo). Replace ID, task and round with returned values. These commands illustrate transitions and are not a script to run blindly.

| Event | Command |
| --- | --- |
| Plan and baseline ready | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID brief pass` |
| T1 round 1 ready for QA and review | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID T1 1 dev pass` |
| QA verdict | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID T1 1 qa pass` |
| Independent senior verdict, either order | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID T1 1 review pass` |
| Task-level PO verdict | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID T1 1 po pass` |
| Current task IDs, rounds and eligible work | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID status` |
| Integrated finding attributed to T1 | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID po fail T1` |
| All final checks and integrated PO passed | `node ~/.claude/dev-team/tools/agent-office/team.mjs ID po pass` |

Replace task-level `pass` with `fail` for correctable QA, review or PO findings. Use `block` for missing access or evidence and `resume` on the same stage once resolved. Never relabel a late verdict with a newer round. If tracking fails, check status before retrying, continue work safely and disclose any gaps.

Report run ID, task outcomes, test evidence, review findings, PO verdict by criterion and any unverified items. Only call the change accepted after the final integrated checks pass.

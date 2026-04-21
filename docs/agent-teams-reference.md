# Agent Teams Master Reference Guide

> Source: https://code.claude.com/docs/en/agent-teams
> Last updated: 2026-04-14
> Requires: Claude Code v2.1.32+

---

## Table of Contents

1. [What Are Agent Teams](#1-what-are-agent-teams)
2. [When to Use Agent Teams vs. Alternatives](#2-when-to-use-agent-teams-vs-alternatives)
3. [Enabling Agent Teams](#3-enabling-agent-teams)
4. [Architecture](#4-architecture)
5. [Starting a Team](#5-starting-a-team)
6. [Display Modes](#6-display-modes)
7. [Controlling the Team](#7-controlling-the-team)
8. [Task Management](#8-task-management)
9. [Communication Between Agents](#9-communication-between-agents)
10. [Permissions Model](#10-permissions-model)
11. [Hooks for Quality Gates](#11-hooks-for-quality-gates)
12. [Subagent Definitions as Teammates](#12-subagent-definitions-as-teammates)
13. [Token Cost Considerations](#13-token-cost-considerations)
14. [Best Practices](#14-best-practices)
15. [Use Case Examples](#15-use-case-examples)
16. [Troubleshooting](#16-troubleshooting)
17. [Known Limitations](#17-known-limitations)
18. [Quick Reference Cheatsheet](#18-quick-reference-cheatsheet)

---

## 1. What Are Agent Teams

Agent teams coordinate multiple Claude Code instances working together. One session is the **team lead** — it creates the team, spawns teammates, assigns tasks, and synthesizes results. Each **teammate** runs in its own independent context window.

Unlike subagents, teammates:
- Can communicate **directly with each other** (not just back to the lead)
- Share a **common task list** and self-coordinate
- Can be messaged by the user **directly**, bypassing the lead

---

## 2. When to Use Agent Teams vs. Alternatives

### Use Agent Teams When:
- **Research & review**: Multiple angles investigated simultaneously
- **New modules/features**: Each teammate owns a separate piece with no file overlap
- **Competing hypotheses debugging**: Teammates test different theories in parallel
- **Cross-layer changes**: Frontend, backend, and tests each owned by a different agent

### Avoid Agent Teams When:
- Tasks are sequential and dependent on each other
- Multiple agents would edit the same files (causes overwrites)
- The coordination overhead would exceed the benefit
- Routine, simple tasks — a single session is more cost-effective

### Agent Teams vs. Subagents

| | Subagents | Agent Teams |
|---|---|---|
| **Context** | Own window; results return to caller | Own window; fully independent |
| **Communication** | Report back to main agent only | Teammates message each other directly |
| **Coordination** | Main agent manages all work | Shared task list with self-coordination |
| **Best for** | Focused tasks where only the result matters | Complex work requiring discussion and collaboration |
| **Token cost** | Lower — results summarized back | Higher — each teammate is a separate Claude instance |

**Rule of thumb**: Use subagents when you only need results. Use agent teams when teammates need to share findings, challenge each other, and coordinate on their own.

### Agent Teams vs. Git Worktrees (Manual Parallel Sessions)

| | Agent Teams | Git Worktrees |
|---|---|---|
| **Automation** | Automated spawning and coordination | Manual — you run each session yourself |
| **Communication** | Built-in inter-agent messaging | None — you synthesize manually |
| **Control** | Lead manages delegation | You control every session |
| **Best for** | Autonomous parallel work | Hands-on parallel exploration |

---

## 3. Enabling Agent Teams

Agent teams are **disabled by default** and experimental.

**Via settings.json:**
```json
{
  "env": {
    "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1"
  }
}
```

**Via shell environment:**
```bash
export CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1
```

---

## 4. Architecture

| Component | Role |
|---|---|
| **Team lead** | Main Claude Code session. Creates the team, spawns teammates, coordinates work, synthesizes results. |
| **Teammates** | Separate Claude Code instances. Each works on assigned tasks independently. |
| **Task list** | Shared list of work items. Teammates claim and complete tasks. |
| **Mailbox** | Messaging system for direct agent-to-agent communication. |

### Storage Locations (Local)

| Resource | Path |
|---|---|
| Team config | `~/.claude/teams/{team-name}/config.json` |
| Task list | `~/.claude/tasks/{team-name}/` |

> **Important**: Do NOT hand-edit `config.json`. It holds runtime state (session IDs, tmux pane IDs) and is overwritten on each state update. For reusable roles, use subagent definitions instead.

The `config.json` contains a `members` array — teammates can read this to discover each other by name, agent ID, and agent type.

---

## 5. Starting a Team

Ask Claude in natural language. Claude creates the team, spawns teammates, and coordinates work based on your prompt.

**Example prompt:**
```
I'm designing a CLI tool that helps developers track TODO comments across
their codebase. Create an agent team to explore this from different angles: one
teammate on UX, one on technical architecture, one playing devil's advocate.
```

**What Claude does automatically:**
1. Creates a shared task list
2. Spawns teammates for each role
3. Has teammates explore the problem
4. Synthesizes findings
5. Cleans up the team when finished

Claude will also **propose** a team on its own if it determines your task benefits from parallel work. It won't create one without your approval.

---

## 6. Display Modes

### In-Process Mode (Default fallback)
- All teammates run inside your main terminal
- Use `Shift+Down` to cycle through teammates
- Type to send a message to the active teammate
- Press `Enter` to view a teammate's session; `Escape` to interrupt their turn
- Press `Ctrl+T` to toggle the task list
- Works in any terminal — no extra setup

### Split-Pane Mode
- Each teammate gets its own pane
- See all output simultaneously
- Click into a pane to interact directly
- Requires **tmux** or **iTerm2**

### Auto Mode (Default)
Uses split panes if already inside a tmux session; falls back to in-process otherwise.

### Configuration

**Global config** (`~/.claude.json`):
```json
{
  "teammateMode": "in-process"
}
```

Options: `"in-process"`, `"tmux"`, `"auto"`

**Per-session flag:**
```bash
claude --teammate-mode in-process
```

### Installing Split-Pane Dependencies

**tmux:**
```bash
# macOS
brew install tmux

# Use with iTerm2 for best experience:
tmux -CC
```

**iTerm2:**
1. Install the [`it2` CLI](https://github.com/mkusaka/it2)
2. Enable Python API: iTerm2 → Settings → General → Magic → Enable Python API

> Split-pane mode is **not supported** in VS Code integrated terminal, Windows Terminal, or Ghostty.

---

## 7. Controlling the Team

All control happens via natural language directed at the **team lead**.

### Specify Teammates and Models
```
Create a team with 4 teammates to refactor these modules in parallel.
Use Sonnet for each teammate.
```

### Require Plan Approval Before Implementation
```
Spawn an architect teammate to refactor the authentication module.
Require plan approval before they make any changes.
```
**Flow:**
1. Teammate works in read-only plan mode
2. Submits plan approval request to lead
3. Lead approves (work begins) or rejects with feedback
4. If rejected, teammate revises and resubmits
5. Lead makes approval decisions autonomously — influence by giving it criteria in your prompt:
   - `"Only approve plans that include test coverage"`
   - `"Reject plans that modify the database schema"`

### Message a Teammate Directly
- **In-process**: `Shift+Down` to cycle, then type
- **Split-pane**: Click into the teammate's pane

### Shut Down a Specific Teammate
```
Ask the researcher teammate to shut down
```
The lead sends a shutdown request. The teammate can approve (graceful exit) or reject with explanation.

### Clean Up the Entire Team
```
Clean up the team
```
- Removes all shared team resources
- Fails if any teammates are still running — shut them down first
- **Always clean up through the lead** — teammates should not run cleanup (their team context may not resolve correctly)

---

## 8. Task Management

### Task States
| State | Description |
|---|---|
| Pending | Not yet claimed |
| In Progress | Claimed and being worked on |
| Completed | Finished |

### Task Dependencies
- A pending task with unresolved dependencies cannot be claimed
- When a dependency is completed, blocked tasks unblock automatically — no manual intervention needed

### Claiming Tasks
- **Lead assigns**: Tell the lead which task to give which teammate
- **Self-claim**: After finishing, a teammate picks up the next unassigned, unblocked task automatically

### Race Condition Prevention
Task claiming uses **file locking** to prevent two teammates from claiming the same task simultaneously.

### Sizing Tasks Correctly
| Size | Problem |
|---|---|
| Too small | Coordination overhead exceeds the benefit |
| Too large | Teammates work too long without check-ins; risk of wasted effort |
| Just right | Self-contained unit with a clear deliverable (a function, a test file, a review) |

**Target ratio**: 5–6 tasks per teammate keeps everyone productive without excessive context switching.

---

## 9. Communication Between Agents

### How Teammates Share Information

| Mechanism | Description |
|---|---|
| **Automatic message delivery** | Messages sent between agents are delivered automatically — the lead does not poll |
| **Idle notifications** | When a teammate finishes and stops, it automatically notifies the lead |
| **Shared task list** | All agents see task status and can claim available work |

### Messaging Types

| Type | Use |
|---|---|
| `message` | Send to one specific teammate |
| `broadcast` | Send to all teammates simultaneously |

> Use `broadcast` sparingly — costs scale with team size.

### Teammate Names
The lead assigns every teammate a name when it spawns them. Any teammate can message any other by name.

**Pro tip**: To get predictable, referenceable names, tell the lead what to call each teammate in your spawn instruction:
```
Spawn a teammate named "security-reviewer" to audit the auth module.
```

### Context Inheritance
Teammates **do NOT** inherit the lead's conversation history. Each teammate starts fresh with:
- Project context (CLAUDE.md, MCP servers, skills)
- The spawn prompt from the lead

Include all task-specific context in the spawn prompt.

---

## 10. Permissions Model

- Teammates **start with the lead's permission settings**
- If the lead runs with `--dangerously-skip-permissions`, all teammates do too
- You can change individual teammate modes **after spawning**
- You **cannot** set per-teammate modes at spawn time
- Teammate permission requests bubble up to the lead — pre-approve common operations before spawning to reduce interruptions

---

## 11. Hooks for Quality Gates

Use hooks to enforce rules on teammate behavior. Configure in `settings.json`.

| Hook | Trigger | Exit Code 2 Effect |
|---|---|---|
| `TeammateIdle` | Teammate is about to go idle | Send feedback and keep the teammate working |
| `TaskCreated` | A task is being created | Prevent creation and send feedback |
| `TaskCompleted` | A task is being marked complete | Prevent completion and send feedback |

**Example use cases:**
- Require all completed tasks to include tests (`TaskCompleted`)
- Enforce task naming conventions (`TaskCreated`)
- Keep teammates working until they meet a quality bar (`TeammateIdle`)

---

## 12. Subagent Definitions as Teammates

You can reuse a [subagent definition](https://code.claude.com/docs/en/sub-agents) as a teammate. This lets you define a role once (e.g., `security-reviewer`, `test-runner`) and use it both as a delegated subagent and as an agent team teammate.

**How to invoke:**
```
Spawn a teammate using the security-reviewer agent type to audit the auth module.
```

**What applies from the subagent definition:**
- `tools` allowlist
- `model`
- Definition body (appended to teammate's system prompt — does NOT replace it)

**What does NOT apply when running as a teammate:**
- `skills` frontmatter field
- `mcpServers` frontmatter field (teammates load these from project/user settings instead)

> Team coordination tools (`SendMessage`, task management) are always available to a teammate even when `tools` restricts other tools.

**Subagent scopes that work:** project, user, plugin, or CLI-defined.

---

## 13. Token Cost Considerations

- **Each teammate = its own context window = independent token consumption**
- Token usage scales **linearly** with the number of active teammates
- Agent teams cost significantly more than a single session

**When the extra tokens are worthwhile:**
- Research, review, and new feature work with genuine parallelism

**When to stay with a single session:**
- Routine tasks
- Sequential work
- Tasks with heavy interdependencies

---

## 14. Best Practices

### Give Teammates Enough Context in the Spawn Prompt
```
Spawn a security reviewer teammate with the prompt: "Review the authentication
module at src/auth/ for security vulnerabilities. Focus on token handling,
session management, and input validation. The app uses JWT tokens stored in
httpOnly cookies. Report any issues with severity ratings."
```

### Choose the Right Team Size
- **Start with 3–5 teammates** for most workflows
- More teammates = more coordination overhead + more tokens + diminishing returns
- Target: 5–6 tasks per teammate
- Only scale up when the work genuinely benefits from simultaneous parallel effort

### Avoid File Conflicts
Two teammates editing the same file leads to overwrites. Structure work so each teammate owns a **different set of files**.

### Wait for Teammates to Finish
If the lead starts implementing tasks itself instead of waiting:
```
Wait for your teammates to complete their tasks before proceeding
```

### Start With Research and Review
If new to agent teams: begin with tasks that have clear boundaries and don't require writing code — reviewing a PR, researching a library, investigating a bug. These demonstrate parallel value without coordination challenges.

### Monitor and Steer
- Check in on teammate progress regularly
- Redirect approaches that aren't working
- Synthesize findings as they come in
- Don't let a team run unattended for too long — increases risk of wasted effort

### Use CLAUDE.md for Shared Guidance
`CLAUDE.md` works normally for all teammates — they read it from their working directory. Use it to provide project-specific guidance that applies to the whole team.

### Use Plan Approval for Risky Work
For complex or irreversible tasks, require plan approval before teammates begin implementation to catch misaligned approaches early.

### Make Teammates Adversarial for Debugging
When root cause is unclear, have teammates explicitly challenge each other's theories. The theory that survives is more likely to be the actual root cause.

---

## 15. Use Case Examples

### Parallel Code Review
```
Create an agent team to review PR #142. Spawn three reviewers:
- One focused on security implications
- One checking performance impact
- One validating test coverage
Have them each review and report findings.
```

### Competing Hypotheses Debugging
```
Users report the app exits after one message instead of staying connected.
Spawn 5 agent teammates to investigate different hypotheses. Have them talk to
each other to try to disprove each other's theories, like a scientific
debate. Update the findings doc with whatever consensus emerges.
```

### Multi-Angle Design Exploration
```
I'm designing a CLI tool that helps developers track TODO comments across
their codebase. Create an agent team to explore this from different angles: one
teammate on UX, one on technical architecture, one playing devil's advocate.
```

### Cross-Layer Feature Implementation
```
Create a team with 3 teammates to implement the new user notification feature.
- Teammate 1: API endpoints and database schema (backend)
- Teammate 2: React components and state management (frontend)
- Teammate 3: Integration tests and E2E tests
Require plan approval from each before they start implementing.
```

---

## 16. Troubleshooting

### Teammates Not Appearing
1. In in-process mode, press `Shift+Down` — they may already be running but not visible
2. Verify the task was complex enough to warrant a team
3. If split panes requested, check tmux is installed: `which tmux`
4. For iTerm2: verify `it2` CLI is installed and Python API is enabled

### Too Many Permission Prompts
Pre-approve common operations in permission settings before spawning teammates.

### Teammates Stopping on Errors
- Use `Shift+Down` (in-process) or click the pane (split) to check output
- Give them additional instructions directly, or spawn a replacement teammate

### Lead Shuts Down Before Work is Done
Tell it to keep going. You can also tell it to wait for teammates before proceeding.

### Orphaned tmux Sessions
```bash
tmux ls
tmux kill-session -t <session-name>
```

### Task Status Lagging
If a task appears stuck but the work is actually done, manually update the task status or tell the lead to nudge the teammate.

---

## 17. Known Limitations

| Limitation | Detail |
|---|---|
| **No session resumption with in-process teammates** | `/resume` and `/rewind` don't restore in-process teammates. Tell lead to spawn new ones after resuming. |
| **Task status can lag** | Teammates sometimes fail to mark tasks complete. Blocks dependent tasks. |
| **Slow shutdown** | Teammates finish their current request/tool call before shutting down. |
| **One team per session** | A lead can only manage one team at a time. Clean up before starting another. |
| **No nested teams** | Teammates cannot spawn their own teams. Only the lead can manage the team. |
| **Fixed lead** | The session that creates the team is the lead for its lifetime. No leadership transfer. |
| **Permissions set at spawn** | All teammates start with lead's permission mode. Cannot set per-teammate modes at spawn time. |
| **Split panes require tmux or iTerm2** | Not supported in VS Code integrated terminal, Windows Terminal, or Ghostty. |

---

## 18. Quick Reference Cheatsheet

### Enable Agent Teams
```json
{ "env": { "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS": "1" } }
```

### Key Keyboard Shortcuts (In-Process Mode)
| Shortcut | Action |
|---|---|
| `Shift+Down` | Cycle through teammates |
| `Enter` | View teammate's session |
| `Escape` | Interrupt teammate's current turn |
| `Ctrl+T` | Toggle task list |

### Essential Prompts
| Goal | Prompt |
|---|---|
| Create team | `"Create an agent team with [N] teammates to [task]. One focused on [X], one on [Y]..."` |
| Require plan approval | `"Spawn [role] teammate... Require plan approval before any changes."` |
| Wait for teammates | `"Wait for your teammates to complete their tasks before proceeding."` |
| Shut down teammate | `"Ask the [name] teammate to shut down."` |
| Clean up team | `"Clean up the team."` |
| Force specific model | `"Use Sonnet for each teammate."` |

### Configuration Locations
| Config | Path |
|---|---|
| Global settings | `~/.claude.json` |
| Project settings | `.claude/settings.json` |
| Team config (runtime) | `~/.claude/teams/{team-name}/config.json` |
| Task list (runtime) | `~/.claude/tasks/{team-name}/` |

### Decision Tree: What to Use?

```
Is the work parallel and independent?
├── No → Single session
└── Yes
    ├── Do workers need to communicate with each other?
    │   ├── No → Subagents
    │   └── Yes
    │       ├── Do you want manual control of each session?
    │       │   ├── Yes → Git worktrees (manual)
    │       │   └── No → Agent Teams
```

---

*Guide compiled from official Claude Code documentation. Agent teams are experimental — check release notes for updates to capabilities and limitations.*

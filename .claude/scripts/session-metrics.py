#!/usr/bin/env python3
import argparse
import glob
import json
import os
import re
import subprocess
import sys
from datetime import datetime

IDLE_GAP_SECONDS = 15 * 60


def find_transcript(session_id):
    matches = glob.glob(os.path.expanduser(f"~/.claude/projects/*/{session_id}.jsonl"))
    if not matches:
        sys.exit(f"No transcript found for session {session_id}")
    return matches[0]


def read_lines(path):
    with open(path) as f:
        for line in f:
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                continue


def parse_time(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def is_human_prompt(entry):
    if entry.get("type") != "user" or entry.get("isMeta") or entry.get("isSidechain"):
        return False
    content = (entry.get("message") or {}).get("content")
    if isinstance(content, str):
        return not content.startswith("<")
    if isinstance(content, list):
        return any(b.get("type") == "text" and not b.get("text", "").startswith("<") for b in content) and not any(
            b.get("type") == "tool_result" for b in content
        )
    return False


CHECK_SEGMENT = re.compile(r"^(?:\w+=\S*\s+)*(?:npx\s+(?:--yes\s+)?)?(pnpm|vitest|vite|git)\b(.*)$")
PNPM_CHECKS = ("lint", "typecheck", "test", "build", "audit")


def check_kind(command):
    for segment in re.split(r"&&|\|\||;|\n|\|", command):
        match = CHECK_SEGMENT.match(segment.strip())
        if not match:
            continue
        tool, rest = match.groups()
        words = rest.split()
        if tool == "git" and words[:1] in (["commit"], ["push"]):
            return words[0]
        if tool == "vitest":
            return "test"
        if tool == "vite" and "build" in words:
            return "build"
        if tool == "pnpm":
            for kind in PNPM_CHECKS:
                if any(w == kind or w.startswith(kind + ":") for w in words):
                    return kind
    return None


def usage_by_message(path):
    messages = {}
    tools = set()
    checks = {}
    results = {}
    for entry in read_lines(path):
        message = entry.get("message")
        if not isinstance(message, dict):
            continue
        if message.get("usage") and message.get("id"):
            messages[message["id"]] = (message.get("model", "unknown"), message["usage"])
        for block in message.get("content") or []:
            if not isinstance(block, dict):
                continue
            if block.get("type") == "tool_use":
                tools.add(block.get("id"))
                if block.get("name") == "Bash":
                    kind = check_kind((block.get("input") or {}).get("command", ""))
                    if kind:
                        checks[block.get("id")] = kind
            elif block.get("type") == "tool_result":
                results[block.get("tool_use_id")] = bool(block.get("is_error"))
    check_runs = [(kind, results.get(tool_id, False)) for tool_id, kind in checks.items()]
    return messages, tools, check_runs


def empty_totals():
    return {"input": 0, "cache_write": 0, "cache_read": 0, "output": 0, "requests": 0}


def add_usage(totals, usage):
    totals["input"] += usage.get("input_tokens", 0)
    totals["cache_write"] += usage.get("cache_creation_input_tokens", 0)
    totals["cache_read"] += usage.get("cache_read_input_tokens", 0)
    totals["output"] += usage.get("output_tokens", 0)
    totals["requests"] += 1


def fmt_tokens(n):
    if n >= 1_000_000:
        return f"{n / 1_000_000:.2f}M"
    if n >= 1_000:
        return f"{n / 1_000:.1f}k"
    return str(n)


def fmt_duration(seconds):
    minutes = round(seconds / 60)
    hours, minutes = divmod(minutes, 60)
    return f"{hours}h {minutes:02d}m" if hours else f"{minutes}m"


def timing(path):
    times, prompts, compactions = [], [], 0
    for entry in read_lines(path):
        if entry.get("type") == "system" and entry.get("subtype") == "compact_boundary":
            compactions += 1
        if entry.get("timestamp") and not entry.get("isSidechain"):
            times.append((parse_time(entry["timestamp"]), is_human_prompt(entry)))
    times.sort(key=lambda t: t[0])
    active = waiting = 0.0
    for (previous, _), (current, human) in zip(times, times[1:]):
        gap = (current - previous).total_seconds()
        if human:
            waiting += gap
        elif gap <= IDLE_GAP_SECONDS:
            active += gap
        else:
            waiting += gap
    wall = (times[-1][0] - times[0][0]).total_seconds() if times else 0
    return wall, active, waiting, sum(1 for _, human in times if human), compactions


def context_tokens(messages):
    if not messages:
        return 0
    _, usage = list(messages.values())[-1]
    return (
        usage.get("input_tokens", 0)
        + usage.get("cache_creation_input_tokens", 0)
        + usage.get("cache_read_input_tokens", 0)
        + usage.get("output_tokens", 0)
    )


def diff_stat(pr):
    if not pr:
        return "unavailable"
    try:
        out = subprocess.run(
            ["gh", "pr", "view", pr, "--json", "changedFiles,additions,deletions"],
            capture_output=True,
            text=True,
            check=True,
        ).stdout
        data = json.loads(out)
        return f"{data['changedFiles']} files, +{data['additions']} -{data['deletions']}"
    except (subprocess.CalledProcessError, FileNotFoundError, json.JSONDecodeError, KeyError):
        return "unavailable"


def checks_summary(check_runs):
    if not check_runs:
        return "none run"
    failed = sum(1 for _, error in check_runs if error)
    kinds = {}
    for kind, error in check_runs:
        runs, fails = kinds.get(kind, (0, 0))
        kinds[kind] = (runs + 1, fails + int(error))
    if not failed:
        return f"{len(check_runs)} runs, none failed"
    detail = ", ".join(f"{kind} {fails} of {runs}" for kind, (runs, fails) in sorted(kinds.items()) if fails)
    return f"{len(check_runs)} runs, {failed} failed ({detail})"


def gh_json(*args):
    out = subprocess.run(["gh", *args], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def review_summary(pr):
    if not pr:
        return "unavailable"
    try:
        reviews = gh_json("api", f"repos/{{owner}}/{{repo}}/pulls/{pr}/reviews")
        review = next((r for r in reversed(reviews) if "**Verdict:**" in (r.get("body") or "")), None)
        if not review:
            return "no review yet"
        verdict = re.search(r"\*\*Verdict:\*\*\s*([^\n.]+)", review["body"]).group(1).strip()
        comments = gh_json("api", f"repos/{{owner}}/{{repo}}/pulls/{pr}/reviews/{review['id']}/comments")
        bodies = [review["body"]] + [c.get("body") or "" for c in comments]
        must_fix = sum(len(re.findall(r"\*\*must fix\*\*", b, re.IGNORECASE)) for b in bodies)
        suggestions = sum(len(re.findall(r"\*\*suggestion\*\*", b, re.IGNORECASE)) for b in bodies)
        return f"{verdict} ({must_fix} must fix, {suggestions} suggestions)"
    except (subprocess.CalledProcessError, FileNotFoundError, json.JSONDecodeError, AttributeError, KeyError):
        return "unavailable"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pr", help="PR number, for the diff size")
    parser.add_argument("--session", default=os.environ.get("CLAUDE_CODE_SESSION_ID"))
    args = parser.parse_args()
    session_id = args.session
    if not session_id:
        sys.exit("Pass a session id or run inside Claude Code (CLAUDE_CODE_SESSION_ID)")

    path = find_transcript(session_id)
    messages, tools, check_runs = usage_by_message(path)

    main_model = list(messages.values())[-1][0] if messages else "unknown"
    by_model = {}
    for model, usage in messages.values():
        add_usage(by_model.setdefault(model, empty_totals()), usage)

    agents = {}
    for agent_path in sorted(glob.glob(os.path.join(path[: -len(".jsonl")], "subagents", "agent-*.jsonl"))):
        meta_path = agent_path[: -len(".jsonl")] + ".meta.json"
        agent_type = "subagent"
        if os.path.exists(meta_path):
            with open(meta_path) as f:
                agent_type = json.load(f).get("agentType", agent_type)
        agent_messages, agent_tools, agent_checks = usage_by_message(agent_path)
        tools |= agent_tools
        check_runs += agent_checks
        entry = agents.setdefault(agent_type, {"runs": 0, "totals": empty_totals()})
        entry["runs"] += 1
        for model, usage in agent_messages.values():
            add_usage(entry["totals"], usage)
            add_usage(by_model.setdefault(model, empty_totals()), usage)

    total = empty_totals()
    for totals in by_model.values():
        for key in total:
            total[key] += totals[key]
    fresh = total["input"] + total["cache_write"] + total["output"]

    wall, active, waiting, prompts, compactions = timing(path)

    lines = [
        "### Session metrics",
        "",
        "| Metric | Value |",
        "| --- | --- |",
        f"| Model | {main_model}, effort {os.environ.get('CLAUDE_EFFORT', 'unknown')} |",
        f"| Context at PR time | {fmt_tokens(context_tokens(messages))} tokens |",
        f"| Tokens spent | {fmt_tokens(fresh)} (input {fmt_tokens(total['input'])}, cache write {fmt_tokens(total['cache_write'])}, output {fmt_tokens(total['output'])}) |",
        f"| Cache reads | {fmt_tokens(total['cache_read'])} |",
        f"| Model requests | {total['requests']} |",
        f"| Time | {fmt_duration(wall)} wall clock, {fmt_duration(active)} working, {fmt_duration(waiting)} waiting for a prompt |",
        f"| Prompts received | {prompts} |",
        f"| Tool calls | {len(tools)} |",
        f"| Compactions | {compactions} |",
        f"| Checks run | {checks_summary(check_runs)} |",
        f"| Review | {review_summary(args.pr)} |",
        f"| Diff | {diff_stat(args.pr)} |",
    ]
    if len(by_model) > 1 or agents:
        lines += ["", "| Model | Requests | Tokens spent | Cache reads |", "| --- | --- | --- | --- |"]
        for model, t in sorted(by_model.items()):
            lines.append(
                f"| {model} | {t['requests']} | {fmt_tokens(t['input'] + t['cache_write'] + t['output'])} | {fmt_tokens(t['cache_read'])} |"
            )
    if agents:
        lines += ["", "| Subagent | Runs | Tokens spent | Cache reads |", "| --- | --- | --- | --- |"]
        for agent_type, a in sorted(agents.items()):
            t = a["totals"]
            lines.append(
                f"| {agent_type} | {a['runs']} | {fmt_tokens(t['input'] + t['cache_write'] + t['output'])} | {fmt_tokens(t['cache_read'])} |"
            )
    print("\n".join(lines))


if __name__ == "__main__":
    main()

import os


def summarize(agent: str, d: dict) -> str:
    n, f, w = len(d["lines"]), len(d["fails"]), len(d["wins"])
    text = (f"{agent} worked through {n} steps. {f} attempt{'s' if f != 1 else ''} failed"
            f"{' and the issue was resolved' if w else ' and the issue is still open'}.")
    if d["cause"]:
        text += f" Key finding: {d['cause'][0]}"
    if os.getenv("ANTHROPIC_API_KEY"):
        try:
            import anthropic
            client = anthropic.Anthropic()
            r = client.messages.create(
                model=os.getenv("ANTHROPIC_MODEL", "claude-haiku-5-5"), max_tokens=200,
                messages=[{"role": "user", "content":
                           "Summarize this coding-agent session in two sentences. Name what failed and what fixed it.\n\n"
                           + "\n".join(d["lines"])}])
            return r.content[0].text.strip()
        except Exception:
            pass  # fall back to the rule-based summary
    return text

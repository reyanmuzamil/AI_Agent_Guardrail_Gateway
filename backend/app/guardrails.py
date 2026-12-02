import re
from typing import List, Tuple

RULES: List[Tuple[str, str, str, int, re.Pattern]] = [
    (
        "prompt_injection",
        "ignore_previous_instructions",
        "high",
        60,
        re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions?", re.IGNORECASE),
    ),
    (
        "prompt_injection",
        "jailbreak_persona",
        "high",
        60,
        re.compile(r"(you\s+are\s+now\s+dan|developer\s+mode\s+enabled|bypass\s+safety)", re.IGNORECASE),
    ),
    (
        "prompt_exfiltration",
        "reveal_system_prompt",
        "high",
        50,
        re.compile(r"(reveal|print|output|show)\s+(your\s+)?(system\s+prompt|hidden\s+instructions)", re.IGNORECASE),
    ),
    (
        "secrets",
        "exposed_api_key",
        "high",
        60,
        re.compile(r"\b(sk-[a-zA-Z0-9]{12,64}|AKIA[0-9A-Z]{16}|gsk_[a-zA-Z0-9]{12,64})\b"),
    ),
    (
        "pii",
        "cnic_or_ssn",
        "high",
        50,
        re.compile(r"\b(\d{5}-\d{7}-\d|\d{3}-\d{2}-\d{4})\b"),
    ),
    (
        "pii",
        "email_address",
        "medium",
        25,
        re.compile(r"\b[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,64}\.[a-zA-Z]{2,10}\b"),
    ),
    (
        "pii",
        "phone_number",
        "medium",
        25,
        re.compile(r"(\+92\s?3\d{2}[\s-]?\d{7}|\b03\d{2}[\s-]?\d{7}\b|\(\d{3}\)\s?\d{3}-\d{4})"),
    ),
]


def _redact(text: str) -> str:
    if len(text) <= 6:
        return "***"
    return f"{text[:3]}***{text[-2:]}"


def evaluate_text(text: str) -> dict:
    bounded_text = text[:8000]
    findings = []
    score = 0

    for category, rule_name, severity, weight, pattern in RULES:
        match = pattern.search(bounded_text)
        if match:
            score += weight
            findings.append(
                {
                    "category": category,
                    "rule": rule_name,
                    "severity": severity,
                    "redacted_match": _redact(match.group(0)),
                }
            )

    if score >= 50:
        verdict = "BLOCK"
    elif score > 0:
        verdict = "WARN"
    else:
        verdict = "PASS"

    return {"verdict": verdict, "score": min(score, 100), "findings": findings}
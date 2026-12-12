"""Shared lightweight text normalization, tokenization, and greeting filters."""

import re

STOP_WORDS: frozenset[str] = frozenset(
    {
        "a", "about", "above", "actually", "after", "again", "against", "all", "almost",
        "already", "also", "always", "am", "an", "and", "another", "any", "anyone",
        "anything", "are", "aren", "around", "as", "at", "back", "basically", "be",
        "because", "been", "before", "being", "below", "between", "both", "but", "by",
        "can", "cannot", "cant", "could", "couldn", "did", "didn", "do", "does",
        "doesn", "doing", "don", "done", "down", "during", "each", "either", "else",
        "enough", "etc", "even", "every", "everyone", "everything", "few", "first",
        "for", "from", "further", "get", "gets", "getting", "give", "go", "going",
        "good", "got", "great", "had", "has", "have", "having", "he", "hello", "help",
        "here", "hey", "hi", "him", "his", "how", "however", "i", "if", "in", "into",
        "is", "isn", "it", "its", "just", "keep", "kind", "know", "last", "let",
        "lets", "like", "likely", "little", "ll", "look", "looking", "lot", "made",
        "make", "makes", "making", "many", "may", "maybe", "me", "mean", "meeting",
        "might", "more", "morning", "most", "much", "must", "my", "myself", "need",
        "needs", "never", "new", "next", "nice", "no", "non", "none", "nor", "not",
        "now", "of", "off", "often", "oh", "ok", "okay", "on", "once", "one", "only",
        "or", "other", "our", "ours", "out", "over", "own", "part", "per", "perhaps",
        "please", "point", "put", "quite", "rather", "re", "really", "right", "said",
        "same", "say", "says", "see", "seems", "several", "shall", "she", "should",
        "shouldn", "since", "so", "some", "someone", "something", "soon", "sounds",
        "speaker", "still", "such", "sure", "take", "taking", "talk", "talking",
        "team", "tell", "than", "thank", "thanks", "that", "the", "their", "them",
        "then", "there", "these", "they", "thing", "things", "think", "this", "those",
        "though", "three", "through", "time", "to", "today", "together", "tomorrow",
        "too", "two", "under", "unknown", "until", "up", "us", "use", "used", "using",
        "ve", "very", "want", "wants", "was", "wasn", "way", "we", "welcome", "well",
        "were", "weren", "what", "when", "where", "whether", "which", "while", "who",
        "whom", "why", "will", "with", "within", "without", "won", "wont", "work",
        "working", "would", "wouldn", "yeah", "yes", "yesterday", "yet", "you",
        "your", "yours",
    }
)

_GREETING_ONLY_RE = re.compile(
    r"^(?:hi|hello|hey|good morning|good afternoon|good evening|morning|welcome|"
    r"thanks|thank you|bye|goodbye|see you|sounds good|got it|makes sense|okay|ok|yes|yeah|sure)"
    r"(?:\s+(?:everyone|everybody|team|all|folks|guys|[A-Z][a-z]+))*\s*[.!?]*$",
    re.IGNORECASE,
)

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")
_WORD_RE = re.compile(r"[A-Za-z0-9][A-Za-z0-9'_-]*")

ACRONYM_MAP: dict[str, str] = {
    "api": "API",
    "apis": "APIs",
    "ui": "UI",
    "ux": "UX",
    "ui/ux": "UI/UX",
    "sql": "SQL",
    "sqlite": "SQLite",
    "orm": "ORM",
    "okr": "OKR",
    "okrs": "OKRs",
    "kpi": "KPI",
    "kpis": "KPIs",
    "qa": "QA",
    "pr": "PR",
    "prs": "PRs",
    "ci": "CI",
    "cd": "CD",
    "sla": "SLA",
    "arr": "ARR",
    "cac": "CAC",
    "q1": "Q1",
    "q2": "Q2",
    "q3": "Q3",
    "q4": "Q4",
    "vtt": "VTT",
    "txt": "TXT",
    "http": "HTTP",
    "rest": "REST",
    "cors": "CORS",
    "utc": "UTC",
    "sso": "SSO",
    "oauth": "OAuth",
}


def split_sentences(text: str) -> list[str]:
    """Split text into trimmed non-empty sentences."""
    parts = _SENTENCE_SPLIT_RE.split(text.strip())
    return [" ".join(part.split()) for part in parts if part.strip()]


def is_greeting_or_filler(sentence: str) -> bool:
    """Return True when a sentence is purely a greeting, sign-off, or acknowledgement."""
    cleaned = " ".join(sentence.strip().split())
    if not cleaned:
        return True
    return bool(_GREETING_ONLY_RE.match(cleaned))


def build_speaker_token_set(speaker_names: list[str] | tuple[str, ...]) -> set[str]:
    """Return lowercase word tokens appearing in participant names."""
    tokens: set[str] = set()
    for name in speaker_names:
        for word in _WORD_RE.findall(name):
            tokens.add(word.lower())
    return tokens


def extract_content_tokens(
    text: str, *, excluded_tokens: set[str] | None = None
) -> list[str]:
    """Extract normalized lowercase non-stopword content tokens from text."""
    excluded = excluded_tokens or set()
    result: list[str] = []
    for raw in _WORD_RE.findall(text):
        token = raw.lower().strip("'-_")
        if len(token) < 2:
            continue
        if token.isdigit():
            continue
        if token in STOP_WORDS or token in excluded:
            continue
        result.append(token)
    return result


def format_topic_label(phrase: str) -> str:
    """Format a topic phrase cleanly while preserving common technical acronyms."""
    words = phrase.split()
    formatted: list[str] = []
    for word in words:
        lower = word.lower()
        if lower in ACRONYM_MAP:
            formatted.append(ACRONYM_MAP[lower])
        elif len(word) > 1 and word.isupper():
            formatted.append(word)
        else:
            formatted.append(word.capitalize())
    return " ".join(formatted)

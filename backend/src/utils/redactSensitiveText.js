const REDACTED = '[REDACTED]';

function redactSensitiveText(text) {
    return text
        .replace(
            /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi,
            '[REDACTED PRIVATE KEY]'
        )
        .replace(
            /\b(authorization\s*[:=]\s*(?:bearer|basic|token)\s+)[^\s,;]+/gi,
            `$1${REDACTED}`
        )
        .replace(
            /\b(api[_\s-]?key|client[_\s-]?secret|secret[_\s-]?key|access[_\s-]?token|refresh[_\s-]?token|auth[_\s-]?token|password|passwd|token|secret|credential)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
            `$1$2${REDACTED}`
        )
        .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, `Bearer ${REDACTED}`)
        .replace(
            /\b(?:gsk_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|sk-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
            '[REDACTED TOKEN]'
        )
        .replace(
            /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
            '[REDACTED JWT]'
        );
}

module.exports = redactSensitiveText;

// Reads the YAML frontmatter of a SKILL.md file.
//
// pstack's frontmatter only uses top-level `key: value` pairs, quoted strings,
// and block scalars (`>`, `>-`, `|`, `|-`), so this handles exactly those and
// keeps the plugin free of runtime dependencies. Any other value is kept as its
// raw text.

const TRUE = new Set(['true', 'yes', 'on', '1'])
const FALSE = new Set(['false', 'no', 'off', '0'])

export interface Frontmatter {
  readonly fields: Readonly<Record<string, string>>
  readonly body: string
}

/** Returns `undefined` when the file has no frontmatter block. */
export function splitFrontmatter(text: string): Frontmatter | undefined {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  if (lines[0]?.trim() !== '---') return undefined
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---')
  if (end < 0) return undefined

  const fields: Record<string, string> = {}
  for (let i = 1; i < end; i++) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(lines[i]!)
    if (!match) continue
    const key = match[1]!
    const rest = match[2]!.trim()
    const block = /^([>|])[+-]?$/.exec(rest)
    if (!block) {
      fields[key] = unquote(rest)
      continue
    }
    const parts: string[] = []
    while (i + 1 < end && (lines[i + 1]!.trim() === '' || /^\s/.test(lines[i + 1]!))) {
      parts.push(lines[++i]!.trim())
    }
    fields[key] = parts.join(block[1] === '>' ? ' ' : '\n').trim()
  }

  return { fields, body: lines.slice(end + 1).join('\n').replace(/^\n+/, '') }
}

/** Returns `undefined` when the value is absent or not a boolean spelling. */
export function parseBoolean(value: string | undefined): boolean | undefined {
  if (value === undefined) return undefined
  const lower = value.toLowerCase()
  if (TRUE.has(lower)) return true
  if (FALSE.has(lower)) return false
  return undefined
}

function unquote(value: string): string {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      return String(JSON.parse(value))
    } catch {
      return value.slice(1, -1)
    }
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'")
  }
  return value
}

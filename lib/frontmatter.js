// Reads the YAML frontmatter of a SKILL.md file.
//
// pstack's frontmatter only uses top-level `key: value` pairs, quoted strings,
// and block scalars (`>`, `>-`, `|`, `|-`), so this handles exactly those and
// keeps the plugin free of dependencies. Any other value is kept as its raw text.

const TRUE = new Set(['true', 'yes', 'on', '1'])
const FALSE = new Set(['false', 'no', 'off', '0'])

/**
 * @param {string} text - full file contents
 * @returns {{ fields: Record<string, string>, body: string } | undefined}
 *   `undefined` when the file has no frontmatter block.
 */
export function splitFrontmatter(text) {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/)
  if (lines[0]?.trim() !== '---') return undefined
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---')
  if (end < 0) return undefined

  /** @type {Record<string, string>} */
  const fields = {}
  for (let i = 1; i < end; i++) {
    const match = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(lines[i])
    if (!match) continue
    const [, key, rest] = match
    const block = /^([>|])[+-]?$/.exec(rest.trim())
    if (!block) {
      fields[key] = unquote(rest.trim())
      continue
    }
    const parts = []
    while (i + 1 < end && (lines[i + 1].trim() === '' || /^\s/.test(lines[i + 1]))) {
      parts.push(lines[++i].trim())
    }
    fields[key] = parts.join(block[1] === '>' ? ' ' : '\n').trim()
  }

  return { fields, body: lines.slice(end + 1).join('\n').replace(/^\n+/, '') }
}

/**
 * @param {string | undefined} value
 * @returns {boolean | undefined} `undefined` when absent or not a boolean spelling.
 */
export function parseBoolean(value) {
  if (value === undefined) return undefined
  const lower = value.toLowerCase()
  if (TRUE.has(lower)) return true
  if (FALSE.has(lower)) return false
  return undefined
}

function unquote(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value)
    } catch {
      return value.slice(1, -1)
    }
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'")
  }
  return value
}

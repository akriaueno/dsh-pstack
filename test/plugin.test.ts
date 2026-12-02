import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { parseBoolean, splitFrontmatter } from '../src/frontmatter.ts'
import type { SkillCandidate, SkillProvider } from '@deepseek-ai/dsh-skill'
import { createSkillProvider, PACKAGE_ROOT } from '../src/skills.ts'

async function list(provider: SkillProvider): Promise<readonly SkillCandidate[]> {
  const result = await provider.list({})
  return 'candidates' in result ? result.candidates : result
}

test('frontmatter: plain, quoted and block values', () => {
  const parsed = splitFrontmatter([
    '---',
    'name: demo',
    'description: >-',
    '  first line',
    '  second line',
    'title: "a: b"',
    'disable-model-invocation: true',
    '---',
    '',
    '# Body',
  ].join('\n'))
  assert.deepEqual(parsed?.fields, {
    name: 'demo',
    description: 'first line second line',
    title: 'a: b',
    'disable-model-invocation': 'true',
  })
  assert.equal(parsed?.body, '# Body')
})

test('frontmatter: a file without one is rejected', () => {
  assert.equal(splitFrontmatter('# Just markdown'), undefined)
})

test('parseBoolean accepts the spellings DSH accepts', () => {
  assert.equal(parseBoolean('Yes'), true)
  assert.equal(parseBoolean('off'), false)
  assert.equal(parseBoolean('maybe'), undefined)
  assert.equal(parseBoolean(undefined), undefined)
})

test('every bundled skill directory is listed', async () => {
  const dirs = (await readdir(join(PACKAGE_ROOT, 'skills'), { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
  const listed = await list(createSkillProvider())
  assert.deepEqual(listed.map(skill => skill.name).sort(), dirs.sort())
  for (const skill of listed) assert.ok(skill.description.length > 0, skill.name)
})

test('poteto-mode is for users only and loads with the harness note', async () => {
  const provider = createSkillProvider()
  const candidate = (await list(provider)).find(skill => skill.name === 'poteto-mode')
  assert.ok(candidate)
  assert.deepEqual(candidate.invocation, { modelInvocable: false, userInvocable: true })
  const loaded = await provider.get(candidate, {})
  assert.ok(loaded)
  assert.match(loaded.content, /^> \*\*pstack on DeepSeek Harness/)
  assert.ok(loaded.content.includes(join(PACKAGE_ROOT, 'harness', 'dsh.md')))
  assert.ok(loaded.content.includes('# Poteto mode'))
})

test('loading and using the built plugin writes nothing to stdout', async () => {
  const script = `
    const plugin = await import(${JSON.stringify(join(PACKAGE_ROOT, 'lib', 'index.js'))})
    let provider
    plugin.apply({ skills: { registerProvider(create) { provider = create({}) } } })
    const skills = await provider.list({})
    for (const skill of skills) await provider.get(skill, {})
    process.stderr.write(String(skills.length))
  `
  const { stdout, stderr } = await promisify(execFile)(process.execPath, ['--input-type=module', '-e', script])
  assert.equal(stdout, '')
  assert.ok(Number(stderr) > 0)
})

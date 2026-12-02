// The skill provider that serves pstack's skills to DSH.
//
// The skill files are official pstack, copied unmodified, so they use Cursor
// tool names. Each loaded skill therefore starts with a short note that points
// at harness/dsh.md, which maps those names to DSH tools.
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBoolean, splitFrontmatter } from "./frontmatter.js";
export const PROVIDER_NAME = 'dsh-pstack';
/** DSH's rank for skills that ship inside a package; project and user skills outrank it. */
const BUNDLED_SKILL_RANK = 600;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** The package root. This file is `src/skills.ts` in the repo and `lib/skills.js` when built. */
export const PACKAGE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export function harnessNote(root) {
    return [
        '> **pstack on DeepSeek Harness.** This skill is official pstack and uses Cursor tool names.',
        `> Before you act on it, read \`${join(root, 'harness', 'dsh.md')}\` once per session and translate`,
        `> every Cursor name with it. \`<pstack>\` is \`${root}\`.`,
    ].join('\n');
}
/** @param root - package root holding `skills/` and `harness/` */
export function createSkillProvider(root = PACKAGE_ROOT) {
    const skillsRoot = join(root, 'skills');
    async function readSkill(dir) {
        const path = join(dir, 'SKILL.md');
        let text;
        try {
            text = await readFile(path, 'utf8');
        }
        catch {
            return undefined;
        }
        const parsed = splitFrontmatter(text);
        if (!parsed)
            return undefined;
        const { name, description } = parsed.fields;
        if (!name || !SKILL_NAME.test(name) || !description)
            return undefined;
        return {
            summary: {
                name,
                description,
                invocation: {
                    modelInvocable: parseBoolean(parsed.fields['disable-model-invocation']) !== true,
                    userInvocable: parseBoolean(parsed.fields['user-invocable']) !== false,
                },
                source: 'bundled',
                provider: PROVIDER_NAME,
                resourceBase: { kind: 'directory', path: dir },
                path,
            },
            body: parsed.body,
        };
    }
    return {
        name: PROVIDER_NAME,
        async list() {
            const entries = await readdir(skillsRoot, { withFileTypes: true });
            const candidates = [];
            for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
                if (!entry.isDirectory())
                    continue;
                const dir = join(skillsRoot, entry.name);
                const skill = await readSkill(dir);
                if (skill)
                    candidates.push({ ...skill.summary, rank: BUNDLED_SKILL_RANK, locator: dir });
            }
            return candidates;
        },
        async get(candidate) {
            if (typeof candidate.locator !== 'string')
                return undefined;
            const skill = await readSkill(candidate.locator);
            if (!skill || skill.summary.name !== candidate.name)
                return undefined;
            return { ...skill.summary, content: `${harnessNote(root)}\n\n${skill.body}` };
        },
    };
}

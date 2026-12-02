// dsh-pstack: official pstack skills for DeepSeek Harness.
//
// This plugin only registers a skill provider. Subagents, questions and todos
// go through DSH's own tools (see harness/dsh.md), so it adds no tools, no web
// routes and no client code.
//
// It must never write to stdout: in DSH's `acp` profile stdout carries the
// JSON-RPC stream to the ACP client, and one stray line breaks the session.

import { createSkillProvider, PROVIDER_NAME } from './lib/skills.js'

export const name = PROVIDER_NAME
export const inject = ['skills']

export function apply(ctx) {
  ctx.skills.registerProvider(() => createSkillProvider())
}

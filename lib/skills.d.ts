import type { SkillProvider } from '@deepseek-ai/dsh-skill';
export declare const PROVIDER_NAME = "dsh-pstack";
/** The package root. This file is `src/skills.ts` in the repo and `lib/skills.js` when built. */
export declare const PACKAGE_ROOT: string;
export declare function harnessNote(root: string): string;
/** @param root - package root holding `skills/` and `harness/` */
export declare function createSkillProvider(root?: string): SkillProvider;

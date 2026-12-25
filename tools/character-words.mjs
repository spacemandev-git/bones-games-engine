#!/usr/bin/env node
// tools/character-words.mjs [check]: writes docs/CHARACTER_WORDS.md from the tables of engine/figure. check only says whether it is up to date.
import { execFileSync } from 'node:child_process'; import { existsSync, readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'
const root = join(import.meta.dirname, '..'), out = join(root, 'docs/CHARACTER_WORDS.md'), page = execFileSync('tools/bones', ['character', 'words', 'all'], { cwd: root, encoding: 'utf8' }).trim() + '\n'
if (process.argv[2] !== 'check') writeFileSync(out, page)
else if (!existsSync(out) || readFileSync(out, 'utf8') !== page) { console.error('docs/CHARACTER_WORDS.md is not up to date: node tools/character-words.mjs'); process.exit(1) }

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const LINTED = /\.(ts|tsx|js|mjs|cjs)$/;
const SKIPPED = /[\\/](node_modules|dist|coverage)[\\/]/;

let input = '';
for await (const chunk of process.stdin) input += chunk;

let filePath;
try {
  filePath = JSON.parse(input).tool_input?.file_path;
} catch {
  process.exit(0);
}

if (!filePath || !LINTED.test(filePath) || SKIPPED.test(filePath)) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const relative = path.relative(root, path.resolve(root, filePath));
if (relative.startsWith('..') || path.isAbsolute(relative) || !existsSync(path.join(root, relative)))
  process.exit(0);

const eslint = path.join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
if (!existsSync(eslint)) process.exit(0);

const result = spawnSync(process.execPath, [eslint, '--fix', '--no-warn-ignored', relative], {
  cwd: root,
  encoding: 'utf8',
});

if (result.status !== 0) {
  process.stderr.write(`ESLint found problems in ${relative}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}

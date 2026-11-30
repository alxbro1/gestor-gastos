import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = new URL('..', import.meta.url).pathname;
const SOURCE_DIRS = ['apps/api/src', 'apps/api/test', 'apps/web/src', 'packages/shared/src'];
const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.js', '.mjs'];
const ALLOWED_DIRECTIVES = [/^\/\/\s*eslint-disable/, /^\/\*\s*eslint-disable/, /^\/\/\s*@ts-expect-error/, /^\/\/\/\s*<reference/];

function listSourceFiles(directory) {
  let entries;
  try {
    entries = readdirSync(directory);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return listSourceFiles(path);
    return SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension)) ? [path] : [];
  });
}

function findComments(filePath) {
  const text = readFileSync(filePath, 'utf8');
  const variant = filePath.endsWith('x') ? ts.LanguageVariant.JSX : ts.LanguageVariant.Standard;
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, variant, text);
  const violations = [];

  for (let token = scanner.scan(); token !== ts.SyntaxKind.EndOfFileToken; token = scanner.scan()) {
    const isComment =
      token === ts.SyntaxKind.SingleLineCommentTrivia || token === ts.SyntaxKind.MultiLineCommentTrivia;
    if (!isComment) continue;
    const comment = scanner.getTokenText();
    if (ALLOWED_DIRECTIVES.some((directive) => directive.test(comment))) continue;
    const line = text.slice(0, scanner.getTokenPos()).split('\n').length;
    violations.push({ line, comment: comment.split('\n')[0] });
  }
  return violations;
}

const files = SOURCE_DIRS.flatMap((directory) => listSourceFiles(join(ROOT, directory)));
const report = files.flatMap((file) =>
  findComments(file).map(({ line, comment }) => `${relative(ROOT, file)}:${line}  ${comment}`),
);

if (report.length > 0) {
  console.error(`Found ${report.length} comment(s). Code must be self-explanatory:\n`);
  console.error(report.join('\n'));
  process.exit(1);
}

console.log(`No comments found in ${files.length} source files.`);

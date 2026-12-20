import { execSync } from 'node:child_process'
import fs from 'node:fs'
const files = execSync('git ls-tree -r --name-only main src', { encoding: 'utf8' }).trim().split('\n').filter((f) => /\.(tsx?|ts)$/.test(f))
const norm = (s) => s.replace(/\s+/g, ' ').trim()
// Коментарите в кода не са текст на сайта — махат се и от оригинала, и от текущите файлове.
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const fragments = new Set()
for (const f of files) {
  const src = stripComments(execSync(`git show main:${f}`, { encoding: 'utf8' }))
  // Текстове в кавички и текстови възли в JSX, съдържащи кирилица
  for (const m of src.matchAll(/'([^'\n]*[\u0400-\u04FF][^'\n]*)'|"([^"\n]*[\u0400-\u04FF][^"\n]*)"|>([^<>{}]*[\u0400-\u04FF][^<>{}]*)</g)) {
    const t = norm(m[1] ?? m[2] ?? m[3])
    if (t) fragments.add(t)
  }
}
// Текущото съдържание: всички .ts/.tsx файлове в src (и нови файлове — текст може да е преместен в тях).
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : [`${dir}/${d.name}`]))
const current = walk('src').filter((f) => /\.(tsx?|ts)$/.test(f))
const now = norm(current.map((f) => stripComments(fs.readFileSync(f, 'utf8'))).join('\n'))
const missing = [...fragments].filter((t) => !now.includes(t))
console.log('Проверени фрагменти:', fragments.size, '| Липсващи:', missing.length)
missing.forEach((t) => console.log(' -', t))
// Снимки
const imgs = execSync('git ls-tree -r --name-only main public', { encoding: 'utf8' }).trim().split('\n')
const changed = execSync('git diff --name-only main -- public', { encoding: 'utf8' }).trim()
console.log('Файлове в public:', imgs.length, '| Променени:', changed || 'няма')

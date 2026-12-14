// Publish smoke test: pack the package, install the tarball into a throwaway
// project, then check it can be required, imported and that every file named
// in package.json exists. Plain Node, no dependencies.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const tmp = mkdtempSync(join(tmpdir(), 'ayo-cursor-check-'))
const failures = []

function fail(message) {
  failures.push(message)
}

function run(command, args, cwd) {
  return execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], shell: process.platform === 'win32' })
}

function leaves(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (value && typeof value === 'object') Object.values(value).forEach(v => leaves(v, out))
  return out
}

try {
  const packDir = join(tmp, 'pack')
  mkdirSync(packDir)
  const packOut = run(npm, ['pack', '--json', '--pack-destination', packDir, '--ignore-scripts'], root)
  const tarballName = JSON.parse(packOut)[0].filename
  const tarball = join(packDir, tarballName)

  const project = join(tmp, 'project')
  mkdirSync(project)
  writeFileSync(join(project, 'package.json'), JSON.stringify({ name: 'check-project', version: '0.0.0', private: true }))
  run(npm, ['install', tarball, '--no-audit', '--no-fund', '--ignore-scripts'], project)

  const installed = join(project, 'node_modules', '@ayo0la', 'cursor')
  const pkg = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))

  const paths = new Set()
  for (const field of ['main', 'module', 'types']) {
    if (typeof pkg[field] === 'string') paths.add(pkg[field])
  }
  if (pkg.exports) leaves(pkg.exports).forEach(p => paths.add(p))
  for (const p of paths) {
    if (!p.startsWith('./')) continue
    if (!existsSync(join(installed, p))) fail(`package.json names ${p} but it is not in the installed package`)
  }

  const cjs = `const m = require('@ayo0la/cursor'); if (typeof m.createCursor !== 'function') { console.error('createCursor is ' + typeof m.createCursor); process.exit(1) }`
  const esm = `const m = await import('@ayo0la/cursor'); if (typeof m.createCursor !== 'function') { console.error('createCursor is ' + typeof m.createCursor); process.exit(1) }`
  writeFileSync(join(project, 'check.cjs'), cjs)
  writeFileSync(join(project, 'check.mjs'), esm)
  for (const [label, file] of [['require', 'check.cjs'], ['import', 'check.mjs']]) {
    try {
      run(process.execPath, [file], project)
    } catch (err) {
      fail(`${label}('@ayo0la/cursor') failed: ${String(err.stderr || err.message).trim()}`)
    }
  }
} catch (err) {
  fail(`could not run the smoke test: ${String(err.stderr || err.message).trim()}`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}

if (failures.length) {
  console.error('check-package FAILED')
  failures.forEach(f => console.error(`  - ${f}`))
  process.exit(1)
}
console.log('check-package OK: require, import and all package.json file paths verified')

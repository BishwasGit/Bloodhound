import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [folder, entry, out] = process.argv.slice(2)
if (!out?.endsWith('.wasm') || !/^[a-zA-Z_]\w*(\.\w+)+$/.test(entry))
  throw Error('Usage: node build.mjs package-dir namespace.function output.wasm')
if (!existsSync(join(folder, 'package.blood'))) throw Error('Missing package.blood')
const output = resolve(out)
if (existsSync(output)) throw Error('Choose a new output path to protect previous builds.')
const exe = process.env.BLOOD_BIN || 'blood'
const version = spawnSync(exe, ['--version'], {encoding:'utf8'})
if (version.error) throw version.error
if (version.status !== 0) throw Error('Cannot determine Blood version')
console.error(version.stdout.trim())
const result = spawnSync(exe, ['build', entry, '--target', 'wasm32-unknown',
  '--release', '--emit', 'cdylib', '-o', output], {cwd: folder, stdio: 'inherit', timeout: 180000})
if (result.error) throw result.error
if (result.status !== 0) throw Error('Blood build failed')
const mod = new WebAssembly.Module(readFileSync(output))
if (WebAssembly.Module.imports(mod).length) throw Error('Unexpected host imports')
console.log(WebAssembly.Module.exports(mod).filter(x => x.kind === 'function').map(x => x.name))

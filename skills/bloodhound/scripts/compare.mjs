// Compare two deterministic Node entry points, including startup and file reads.
import { spawnSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'

const args = process.argv.slice(2)
const split = args.indexOf('--')
if (split < 1 || split === args.length-1) throw Error('Usage: node compare.mjs before.mjs [args] -- after.mjs [args]')
const commands = [args.slice(0, split), args.slice(split + 1)]
if (commands.some(a => a[0].startsWith('-'))) throw Error('Pass entry points without Node flags.')
const results = [[], []]
let expected
for (let i = 0; i < 10; i++) {
  for (const k of [i % 2, 1 - i % 2]) {
    const start = performance.now()
    const child = spawnSync(process.execPath, commands[k], { timeout: 30000, maxBuffer: 1024 * 1024 })
    const ms = performance.now() - start
    if (child.error) throw child.error
    if (child.status !== 0 || !child.stdout.length) throw Error('Expected success with deterministic stdout, command ' + k)
    if (!expected) expected = child.stdout
    if (!isDeepStrictEqual(expected, child.stdout)) throw Error('Output mismatch. Keep the original.')
    results[k].push(ms)
  }
}
const [before, after] = results
const median = a => {
  const sorted = [...a].sort((x,y) => x-y)
  return (sorted[4] + sorted[5]) / 2
}
const wins = after.filter((v,i) => v < before[i]).length
const speedup = median(before) / median(after)
const pass = wins >= 8 && speedup >= 1.10
console.log(JSON.stringify({decision: pass ? 'candidate' : 'keep-original', beforeMs: median(before),
  afterMs: median(after), speedup, wins, before, after}, null, 2))
if (!pass) process.exitCode = 2

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [fixture, binary] = process.argv.slice(2)
if (!binary) throw Error('Usage: node verify.mjs cases.mjs kernel.wasm')
const { original, symbol, cases, workload } = await import(pathToFileURL(resolve(fixture)))
const int = n => Number.isInteger(n) && (n | 0) === n && !Object.is(n, -0)
if (typeof original !== 'function' || typeof symbol !== 'string' ||
    !Array.isArray(cases) || new Set(cases).size < 10 || !Array.isArray(workload) || !workload.length)
  throw Error('Supply original, symbol, 10+ distinct cases and a nonempty workload.')
const bytes = readFileSync(binary)
const started = performance.now()
const mod = new WebAssembly.Module(bytes)
if (WebAssembly.Module.imports(mod).length) throw Error('Only self-contained Wasm is supported.')
const candidate = new WebAssembly.Instance(mod).exports[symbol]
const startupMs = performance.now() - started
if (typeof candidate !== 'function') throw Error('Missing Wasm export ' + symbol)
const inputs = Array.from(new Set([...cases, ...workload]))
for (const [i, n] of inputs.entries()) {
  if (!int(n)) throw Error('Expected signed i32 input at case ' + i)
  const expected = original(n)
  if (!int(expected) || candidate(n) !== expected || original(n) !== expected || candidate(n) !== expected)
    throw Error('Parity failed at case ' + i + '. Retain the original.')
}

let sink = 0
function time(fn, loops) {
  let sum = 0
  const before = performance.now()
  for (let i = 0; i < loops; i++)
    for (const n of workload) sum = (sum + fn(n)) | 0
  const duration = performance.now() - before
  sink ^= sum
  return duration
}
let loops = 1
while (loops < 1048576 && Math.min(time(original, loops), time(candidate, loops)) < 20) loops *= 2
const js = [], wasm = []
for (let i = 0; i < 10; i++) {
  if (i % 2) {
    wasm.push(time(candidate, loops))
    js.push(time(original, loops))
  } else {
    js.push(time(original, loops))
    wasm.push(time(candidate, loops))
  }
}
const median = a => {
  const sorted = [...a].sort((x,y) => x-y)
  return (sorted[4] + sorted[5]) / 2
}
const ratio = median(js) / median(wasm)
const wins = wasm.filter((v, i) => v < js[i]).length
const pass = ratio >= 1.10 && wins >= 8 && Math.min(median(js), median(wasm)) >= 10 && sink === 0
console.log(JSON.stringify({decision: pass ? 'candidate' : 'keep-original', cases: inputs.length,
  bytes: bytes.length, startupMs, callsPerRound: loops * workload.length,
  jsMedianMs: median(js), wasmMedianMs: median(wasm), speedup: ratio, wins, js, wasm}, null, 2))
if (!pass) process.exitCode = 2

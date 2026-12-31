import { readFileSync } from 'node:fs'
import { original, symbol, workload } from './bits.mjs'

let fn = original
if (process.argv[2]) {
  const mod = new WebAssembly.Module(readFileSync(process.argv[2]))
  fn = new WebAssembly.Instance(mod).exports[symbol]
}
let total = 0
for (let i = 0; i < 40; i++) {
  for (const n of workload) total += fn(n)
}
console.log('Workload checksum', total)

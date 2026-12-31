import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
if (!args.length || args[0].startsWith('-')) throw Error('Usage: node profile.mjs entry.mjs [args...]')
const dir = mkdtempSync(join(tmpdir(), 'bloodhound-'))
try {
  const start = performance.now()
  const child = spawnSync(process.execPath, ['--cpu-prof', '--cpu-prof-dir=' + dir, ...args],
    { stdio: ['inherit', 2, 2], timeout: 120000, shell: false })
  if (child.error) throw child.error
  if (child.status !== 0) throw Error('Workload failed: ' + (child.signal || child.status))
  const elapsedMs = Math.round(performance.now() - start)
  const rows = new Map()
  let samples = 0
  let idle = 0
  for (const file of readdirSync(dir).filter(f => f.endsWith('.cpuprofile'))) {
    const profile = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    const frames = new Map(profile.nodes.map(n => [n.id, n.callFrame]))
    for (const id of profile.samples ?? []) {
      const f = frames.get(id)
      if (f?.functionName === '(idle)') { idle++; continue }
      samples++
      if (!f?.url.startsWith('file:')) continue
      const path = relative(process.cwd(), fileURLToPath(f.url))
      if (isAbsolute(path) || path.startsWith('..') || path.split(/[\\/]/).includes('node_modules')) continue
      const key = JSON.stringify(f)
      if (!rows.has(key)) rows.set(key, { file: path, line: f.lineNumber + 1, column: f.columnNumber + 1,
        name: f.functionName || '(anonymous)', selfSamples: 0 })
      rows.get(key).selfSamples++
    }
  }
  if (!samples) throw Error('No active V8 samples. Use a longer Node.js workload.')
  const hotspots = [...rows.values()].sort((a,b) => b.selfSamples - a.selfSamples).slice(0, 12)
    .map(row => ({...row, activePercent: +(100 * row.selfSamples / samples).toFixed(2)}))
  console.log(JSON.stringify({ elapsedMs, samples, idle, hotspots,
    weakSignal: !hotspots.length || hotspots[0].selfSamples < 30 || idle > samples }, null, 2))
} finally { rmSync(dir, { recursive: true, force: true }) }

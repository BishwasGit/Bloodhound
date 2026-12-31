import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const run = (script, ...args) => spawnSync(process.execPath, ['skills/bloodhound/scripts/' + script + '.mjs', ...args], {encoding:'utf8', timeout:30000})
test('finds the bit-count kernel', () => {
  const result = run('profile','demo/workload.mjs')
  assert.equal(result.status,0,result.stderr)
  assert.match(JSON.parse(result.stdout).hotspots[0].file,/bits\.mjs$/)
})
test('propagates an entry point failure', () => {
  assert.notEqual(run('profile','missing.mjs').status,0)
})
test('rejects semantic drift even with a valid module', t => {
  const dir = mkdtempSync(join(tmpdir(),'bloodhound-test-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  const wasm = join(dir,'identity.wasm')
  // A self-contained i32 identity function named f.
  writeFileSync(wasm,Buffer.from('0061736d0100000001060160017f017f03020100070501016600000a0601040020000b','hex'))
  const fixture = join(dir,'wrong.mjs')
  writeFileSync(fixture,'export const original=n=>n+1,symbol="f",cases=[0,1,2,3,4,5,6,7,8,9],workload=[1]')
  const result = run('verify',fixture,wasm)
  assert.equal(result.status,1)
  assert.match(result.stderr,/Parity failed/)
})
test('rejects mismatched end-to-end results', t => {
  const dir = mkdtempSync(join(tmpdir(),'bloodhound-output-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  const entry = join(dir,'echo.mjs')
  writeFileSync(entry,'console.log(process.argv[2])')
  const result = run('compare',entry,'a','--',entry,'b')
  assert.equal(result.status,1)
  assert.match(result.stderr,/Output mismatch/)
})

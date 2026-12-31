# Bloodhound

**Find the expensive function. Try it in [Blood](https://github.com/anomalyco/blood). Keep the faster version.**

A portable AI coding skill for Node.js. Bloodhound measures V8 CPU samples, guides your agent through a small WebAssembly port, and checks both correctness and speed. The scripts use Node’s standard library. No npm install, telemetry, or hosted profiling service.

> Experimental · Node 22+ · Blood 0.0.28 · MIT

## Try the skill

From the repository root, copy `skills/bloodhound` into your agent's skills directory. For Codex on macOS or Linux, run

```sh
mkdir -p ~/.codex/skills
cp -R skills/bloodhound ~/.codex/skills/
```

On Windows PowerShell, run

```powershell
New-Item -ItemType Directory -Force "$HOME/.codex/skills" | Out-Null
Copy-Item -Recurse skills/bloodhound "$HOME/.codex/skills/"
```

Open a new agent session in the project you want to optimize and try this prompt.

> Use $bloodhound to profile bench.mjs. Try a Blood port of the hottest eligible function. Show the timings and keep JavaScript if the full workload doesn't improve.

The agent writes and integrates the candidate. The CLI measures it. Profiling alone needs only Node. Builds need the [Blood compiler](https://github.com/anomalyco/blood/releases/tag/v0.0.28), a wasm32-capable Clang and wasm-ld on PATH. Blood's Windows support is experimental. Use [Blood's target guide](https://github.com/anomalyco/blood/blob/v0.0.28/docs/targets.md) for toolchain overrides.

## Reproduce a real decision

Run from this repository's root. Choose a fresh output filename for each build.

```sh
node skills/bloodhound/scripts/profile.mjs demo/workload.mjs
node skills/bloodhound/scripts/build.mjs demo demo.bit_total demo/kernel.wasm
node skills/bloodhound/scripts/verify.mjs demo/bits.mjs demo/kernel.wasm
node skills/bloodhound/scripts/compare.mjs demo/workload.mjs -- demo/workload.mjs demo/kernel.wasm
```

The [bit counter](demo/bits.mjs) and [prime counter](demo/cases.mjs) use the same algorithms as their [Blood counterparts](demo/main.blood). One local run on Windows x64 with Node 24.21.0, Blood 0.0.28 and Zig 0.15.2 wrappers for Clang and wasm-ld produced these medians.

| Trial | JavaScript | Blood via Wasm | Wins | Decision |
| --- | ---: | ---: | ---: | --- |
| Bit counter, 105 cases checked | 32.94 ms | 23.30 ms | 10/10 | Candidate |
| Full bit-count workload, including startup | 886.85 ms | 557.82 ms | 10/10 | **1.59×** |
| Prime counter, 103 cases checked | 23.71 ms | 24.29 ms | 2/10 | Keep JS |

These are synthetic workloads. Your runtime, input distribution and hardware can change the outcome. Try the prime counter with the same binary.

```sh
node skills/bloodhound/scripts/verify.mjs demo/cases.mjs demo/kernel.wasm
```

## How it decides

1. **Profile.** Rank local functions by active V8 self samples. Idle samples are separate. Check the workload twice and investigate I/O if the signal is weak.
2. **Build.** Compile a self-contained Wasm module from a Blood package. The build helper refuses to overwrite an existing artifact.
3. **Verify.** Supply a fixture exporting `original`, `symbol`, `cases` and `workload` as shown in [bits.mjs](demo/bits.mjs). Check repeated calls against the original, warm up, then alternate execution order across ten rounds. The verifier measures instantiation separately.
4. **Compare.** Run both entry points in fresh processes with startup costs and compare deterministic stdout byte for byte. Print a result checksum. Each gate requires a median speedup of at least 1.10× and eight wins in ten rounds.

Exit code **0** passes the current gate, **1** signals a failure or mismatch, and **2** means keep the original. Run project tests before and after any change.

## Boundaries

The first release targets pure, synchronous functions with a single signed 32-bit integer argument and result. The profiler can still identify other work. The skill leaves databases, network latency and unsupported functions alone. Sample checks cannot prove correctness for unseen inputs.

Only run trusted workloads and modules on disposable data. Commands inherit local permissions. Do not run live transactions, email jobs or destructive scripts. Blood is pre-alpha. Keep a JavaScript fallback and pin your build toolchain.

## Development

Run `node --test tests/smoke.test.mjs` for the Node-only checks. CI runs them on Windows and Linux with Node 22 and 24. The Blood demos require a local compiler.

Inspired by [Fast Anything](https://github.com/EL4CTEO/fast-anything). Independent project, unaffiliated with Anomaly or the BloodHound security project. [MIT license](LICENSE).

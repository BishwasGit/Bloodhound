---
name: bloodhound
description: Profile Node.js CPU hotspots and evaluate a Blood language WebAssembly port of a pure integer function. Use for measured performance work, including scan-only requests. Requires a trusted runnable workload.
---

# Bloodhound

Resolve S below to the absolute scripts directory beside this file. Run from the target project root. Node 22+ is enough to profile. Building requires Blood (tested 0.0.28), Clang with wasm32 support and wasm-ld.

## Measure

- Identify a deterministic, representative Node entry point with disposable local inputs. Inspect the command first. All helpers run real code with the current user's privileges and environment. Never repeat production writes, live mail, billing or other side effects. Do not publish profile data.
- Run `node S/profile.mjs entry.mjs [args...]` twice. Read the reported file and function. Percentages describe non-idle V8 self samples, not wall time. If weakSignal is true, extend the workload or investigate waits. If the top function changes between runs or I/O dominates, report the evidence and stop.
- Stop here for diagnosis-only requests. For optimization, run existing tests before changing anything. Prefer a simple algorithmic improvement in the original language when applicable and measure against that stronger baseline.

## Port one bounded function

Use a scratch directory. Preserve the original and unrelated edits. Only port deterministic, synchronous, pure, single signed i32 input → signed i32 output functions. Verify the actual domain, intermediate overflow, termination, division, rounding, negative zero and exception behavior. Skip unsupported semantics and data-dependent external state.

Write a cases.mjs adapter exporting the original function as `original`, the Wasm export name as `symbol`, an array of distinct valid `cases` and a representative `workload` array. Use boundary cases, known answers and many seeded values. Include real inputs stripped of sensitive data. Do not benchmark a guessed substitute.

Create a minimal Blood package using `blood new kernel` in scratch. For 0.0.28 use this package.blood shape and matching main.blood namespace. Replace the example function with the measured logic.

```blood
Package {
    name: "kernel"
    version: "0.1.0"
    ffi: Ffi { symbols: ["compute"] }
}
```

```blood
namespace kernel
@export("compute")
pub fn compute(n: i32) -> i32 { n }
```

Run `node S/build.mjs kernel kernel.compute trial.wasm` with a fresh output filename. Use BLOOD_BIN to point at a specific compiler. Inspect compiler errors and the installed Blood guide. If the toolchain is missing, report prerequisites and stop before integration.

## Decide

1. Run `node S/verify.mjs cases.mjs trial.wasm`. Exit 1 is a failure. Exit 2 rejects noisy or insufficient gains. Never relax checks to force a win. Exit 0 only qualifies the port for a whole-workload trial.
2. For an authorized optimization, stage a reversible adapter. Instantiate once, guard the exact proven input range with Number.isInteger and reject negative zero. Keep JavaScript for unsupported inputs, missing binaries and loader failures. Preserve exceptions and test fallback paths. Include reproducible source and build instructions. Do not make production depend on a local binary.
3. Run `node S/compare.mjs before.mjs [args] -- after.mjs [args]` using the same realistic work and deterministic, nonempty stdout containing a result checksum. Include adapter and startup costs. Both gates require 1.10× median speedup and at least eight paired wins out of ten. Run project tests again. If either gate or tests fail, remove only your own trial changes.
4. Report baseline, timings, input coverage, tool versions, test failures and what was retained. A sample comparison is not a proof of equivalence. Publishing or deploying requires separate authorization.

// Same set-bit loop in both languages, domain 0..1000000.
export function original(limit) {
  let total = 0
  for (let n = 0; n < limit; n++) {
    let x = n
    while (x > 0) {
      x = x & (x - 1)
      total++
    }
  }
  return total
}
export const symbol = 'bit_total'
export const cases = [0, 1, 2, 3, 4, 7, 8, 15, 16, 31, 32, 1000000,
  ...Array.from({length: 90}, (_, i) => (i * 7919) % 100001)]
export const workload = [230000, 450000, 650000, 850000]

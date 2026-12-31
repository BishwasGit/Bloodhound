// Count primes up to and including the limit. Production domain: integers 0..100000.
export function original(limit) {
  let count = 0
  for (let n = 2; n <= limit; n++) {
    let d = 2
    while (d * d <= n && n % d !== 0) d++
    if (d * d > n) count++
  }
  return count
}

export const symbol = 'count_primes'
export const cases = [0, 1, 2, 3, 4, 9, 25, 49, 97, 100000,
  ...Array.from({length: 90}, (_, i) => (i * 7919) % 100001)]
export const workload = [30000, 65000, 82000, 96000]

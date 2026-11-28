/** Kuota TokenFlow yang terpotong = (input + output) × multiplier model. */
export function billedTokens(input: number, output: number, multiplier: number): number {
  return Math.round((input + output) * multiplier);
}

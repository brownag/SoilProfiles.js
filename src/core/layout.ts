/**
 * Utility to stack labels vertically with a minimum spacing constraint.
 * Uses a greedy top-to-bottom placement algorithm.
 * 
 * @param yPositions Original Y positions of labels
 * @param minSpacing Minimum vertical distance between labels
 * @param maxY Optional lowest allowed position: an overflowing stack is shifted up to end at maxY.
 *             If the labels cannot all fit, spacing wins and the stack extends above its first position.
 * @returns Adjusted Y positions
 */
export function stackLabels(yPositions: number[], minSpacing: number, maxY?: number): number[] {
  const order = yPositions.map((_, i) => i).sort((a, b) => yPositions[a] - yPositions[b]);
  const result = new Array<number>(yPositions.length);
  let prev = -Infinity;
  for (const i of order) {
    prev = Math.max(yPositions[i], prev + minSpacing);
    result[i] = prev;
  }
  if (maxY !== undefined) {
    let next = maxY + minSpacing;
    for (const i of [...order].reverse()) {
      next = Math.min(result[i], next - minSpacing);
      result[i] = next;
    }
  }
  return result;
}

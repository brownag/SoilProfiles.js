/**
 * Utility to stack labels vertically with a minimum spacing constraint.
 * Uses a greedy top-to-bottom placement algorithm.
 * 
 * @param yPositions Original Y positions of labels
 * @param minSpacing Minimum vertical distance between labels
 * @returns Adjusted Y positions
 */
export function stackLabels(yPositions: number[], minSpacing: number): number[] {
  const order = yPositions.map((_, i) => i).sort((a, b) => yPositions[a] - yPositions[b]);
  const result = new Array<number>(yPositions.length);
  let prev = -Infinity;
  for (const i of order) {
    prev = Math.max(yPositions[i], prev + minSpacing);
    result[i] = prev;
  }
  return result;
}

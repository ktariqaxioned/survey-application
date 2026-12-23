export type MapScore = { influence: number; advocacy: number }
export type MapResult = {
  totals?: Partial<MapScore>
  maxima?: Partial<MapScore>
  action?: string
  archetypes?: Record<string, { qualifies?: boolean; score?: number }>
  flaggedForReview?: boolean
}

export function mapScore(result: MapResult): MapScore | null {
  const { influence, advocacy } = result.totals ?? {}
  if (
    typeof influence !== 'number' ||
    !Number.isFinite(influence) ||
    influence < 0 ||
    typeof advocacy !== 'number' ||
    !Number.isFinite(advocacy) ||
    advocacy < 0
  )
    return null
  return { influence, advocacy }
}

export function groupMapScores<T extends { result: MapResult }>(entries: T[]) {
  const groups = new Map<string, { key: string; score: MapScore; entries: T[] }>()
  for (const entry of entries) {
    const score = mapScore(entry.result)
    if (!score) continue
    const key = `${score.influence}:${score.advocacy}`
    const group = groups.get(key)
    if (group) group.entries.push(entry)
    else groups.set(key, { key, score, entries: [entry] })
  }
  return [...groups.values()]
}

export function mapBounds(entries: { result: MapResult }[], thresholds: MapScore): MapScore {
  return entries.reduce(
    (bounds, { result }) => {
      const score = mapScore(result)
      return {
        influence: Math.max(bounds.influence, score?.influence ?? 0, result.maxima?.influence ?? 0),
        advocacy: Math.max(bounds.advocacy, score?.advocacy ?? 0, result.maxima?.advocacy ?? 0),
      }
    },
    { influence: Math.max(24, thresholds.influence), advocacy: Math.max(20, thresholds.advocacy) },
  )
}

// Integer scores occupy the middle of each score interval. Split between the
// last low score and first high score so a score equal to the cut-off is high.
export const scorePosition = (score: number, max: number) => ((score + 0.5) / (max + 1)) * 100
export const cutoffPosition = (threshold: number, max: number) => (threshold / (max + 1)) * 100

// Centre the decision boundary while retaining score order within each half.
// The two halves can have different units per pixel, so this is a quadrant
// view rather than a uniformly scaled scatter chart.
export function quadrantPosition(score: number, threshold: number, max: number, inset = 5): number {
  const span = 48 - inset
  if (score < threshold) return inset + ((score + 0.5) / Math.max(1, threshold)) * span
  return 52 + ((score - threshold + 0.5) / Math.max(1, max - threshold + 1)) * span
}

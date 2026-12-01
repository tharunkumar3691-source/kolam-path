/**
 * KolamPattern — pure logic, no scene access.
 *
 * Owns: the sikku-kolam geometry for an N x N dot grid, built as a "mirror curve":
 *   - Work in doubled coordinates: dots sit at odd (u, v) in 1..2N-1, the box is [0, 2N].
 *   - The line steps diagonally between edge midpoints (points with u+v odd).
 *   - The outer box reflects the line; interior "mirrors" bounce it (H flips dv, V flips du).
 *   - With no mirrors a 5x5 grid splits into 5 separate curves; the 8-mirror pinwheel set
 *     below joins them into ONE closed line (found by exhaustive C4-symmetric search).
 * Also owns: validation (single closed line, every dot encircled, line never touches a dot),
 *   smoothing (Catmull-Rom through the step points) and splitting into consecutive loops.
 * Must not: touch SceneObjects, materials or UI.
 */

export type MirrorKind = "H" | "V"

/** One mirror at doubled-grid point "u,v". */
export interface MirrorSpec {
  u: number
  v: number
  kind: MirrorKind
}

/** Pinwheel (C4-symmetric) mirror set: makes the 5x5 mirror curve a single closed line. */
export const DEFAULT_MIRRORS_5x5: MirrorSpec[] = [
  {u: 1, v: 2, kind: "H"},
  {u: 2, v: 3, kind: "H"},
  {u: 2, v: 9, kind: "V"},
  {u: 3, v: 8, kind: "V"},
  {u: 7, v: 2, kind: "V"},
  {u: 8, v: 1, kind: "V"},
  {u: 8, v: 7, kind: "H"},
  {u: 9, v: 8, kind: "H"},
]

/**
 * Second kolam (revision 2): 4x4 grid. A plain 4x4 mirror curve splits into 4 separate lines and no
 * C4- or C2-symmetric mirror set joins them, so this is a left-right symmetric set found by an
 * exhaustive search of all sets of up to 4 mirrors: one closed line, 64 steps, all 16 dots encircled,
 * closest approach to a dot 5.2 cm.
 */
export const DEFAULT_MIRRORS_4x4: MirrorSpec[] = [
  {u: 3, v: 6, kind: "H"},
  {u: 4, v: 3, kind: "V"},
  {u: 4, v: 7, kind: "H"},
  {u: 5, v: 6, kind: "H"},
]

export interface PatternReport {
  valid: boolean
  componentCount: number
  stepCount: number
  segmentsCovered: number
  segmentsTotal: number
  dotsEncircled: number
  dotCount: number
  minDotClearanceCm: number
  requiredClearanceCm: number
  messages: string[]
}

export interface KolamLoop {
  index: number
  startStep: number
  endStep: number
  /** Smoothed points in grid-local cm (x right, z toward user), y = 0. */
  points: vec3[]
  /** Join point where this loop ends and the next begins. */
  endPoint: vec3
  startPoint: vec3
}

export interface KolamPatternOptions {
  dotsPerSide: number
  spacingCm: number
  loopCount: number
  samplesPerStep: number
  dotRadiusCm: number
  lineWidthCm: number
  mirrors?: MirrorSpec[]
}

type P2 = [number, number]

export class KolamPattern {
  readonly opts: KolamPatternOptions
  readonly size: number // 2N
  readonly stepPoints: P2[] = [] // closed, doubled coords
  readonly smoothPoints: P2[] = [] // closed, doubled coords, samplesPerStep per step
  readonly loops: KolamLoop[] = []
  readonly dotPositions: vec3[] = []
  report: PatternReport

  constructor(opts: KolamPatternOptions) {
    this.opts = opts
    this.size = 2 * opts.dotsPerSide
    const mirrors = new Map<string, MirrorKind>()
    for (const m of opts.mirrors ?? DEFAULT_MIRRORS_5x5) mirrors.set(m.u + "," + m.v, m.kind)

    const comps = this.allComponents(mirrors)
    // Start on the near-left outer edge (u=0, v=1) heading up-right, so the user starts close to their feet.
    const first = this.trace(mirrors, [0, 1], [1, 1])
    for (const p of first.pts) this.stepPoints.push(p)

    const S = opts.samplesPerStep
    const n = this.stepPoints.length
    for (let i = 0; i < n; i++) {
      const a = this.stepPoints[(i - 1 + n) % n]
      const b = this.stepPoints[i]
      const c = this.stepPoints[(i + 1) % n]
      const d = this.stepPoints[(i + 2) % n]
      for (let s = 0; s < S; s++) this.smoothPoints.push(catmullRom(a, b, c, d, s / S))
    }

    for (let i = 1; i < this.size; i += 2) {
      for (let j = 1; j < this.size; j += 2) this.dotPositions.push(this.toLocal([i, j]))
    }

    this.report = this.validate(comps.length, first.segs.size, first.closed)
    this.buildLoops()
  }

  /** Doubled grid coords -> grid-local cm. Grid centre at origin; v=0 edge is nearest the user (+z). */
  toLocal(p: P2): vec3 {
    const half = this.size / 2
    const unit = this.opts.spacingCm / 2
    return new vec3((p[0] - half) * unit, 0, (half - p[1]) * unit)
  }

  get dotCount(): number {
    return this.dotPositions.length
  }

  private trace(mirrors: Map<string, MirrorKind>, start: P2, dir: P2): {pts: P2[]; segs: Set<string>; closed: boolean} {
    const M = this.size
    let p: P2 = start
    let d: P2 = dir
    const pts: P2[] = [p]
    const segs = new Set<string>()
    for (let i = 0; i < 4 * M * M + 8; i++) {
      const q: P2 = [p[0] + d[0], p[1] + d[1]]
      segs.add(Math.min(p[0], q[0]) + "," + Math.min(p[1], q[1]))
      const nd: P2 = [d[0], d[1]]
      const onV = q[0] === 0 || q[0] === M
      const onH = q[1] === 0 || q[1] === M
      if (onV) nd[0] = -nd[0]
      if (onH) nd[1] = -nd[1]
      if (!onV && !onH) {
        const m = mirrors.get(q[0] + "," + q[1])
        if (m === "H") nd[1] = -nd[1]
        else if (m === "V") nd[0] = -nd[0]
      }
      p = q
      d = nd
      if (p[0] === start[0] && p[1] === start[1] && d[0] === dir[0] && d[1] === dir[1]) {
        return {pts, segs, closed: true}
      }
      pts.push(p)
    }
    return {pts, segs, closed: false}
  }

  private allComponents(mirrors: Map<string, MirrorKind>): Set<string>[] {
    const M = this.size
    const seen = new Set<string>()
    const comps: Set<string>[] = []
    const dirs: P2[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]]
    for (let x = 0; x <= M; x++) {
      for (let y = 0; y <= M; y++) {
        if ((x + y) % 2 === 0) continue
        for (const d of dirs) {
          const q: P2 = [x + d[0], y + d[1]]
          if (q[0] < 0 || q[0] > M || q[1] < 0 || q[1] > M) continue
          const sk = Math.min(x, q[0]) + "," + Math.min(y, q[1])
          if (seen.has(sk)) continue
          const t = this.trace(mirrors, [x, y], d)
          t.segs.forEach((s) => seen.add(s))
          comps.push(t.segs)
        }
      }
    }
    return comps
  }

  private validate(componentCount: number, segmentsCovered: number, closed: boolean): PatternReport {
    const msgs: string[] = []
    const M = this.size
    const segmentsTotal = M * M
    const unit = this.opts.spacingCm / 2
    const required = this.opts.dotRadiusCm + this.opts.lineWidthCm / 2

    let minClear = Number.MAX_VALUE
    let encircled = 0
    const sp = this.smoothPoints
    for (let i = 1; i < M; i += 2) {
      for (let j = 1; j < M; j += 2) {
        let winding = 0
        for (let k = 0; k < sp.length; k++) {
          const a = sp[k]
          const b = sp[(k + 1) % sp.length]
          const da = Math.hypot(a[0] - i, a[1] - j) * unit
          if (da < minClear) minClear = da
          let w = Math.atan2(b[1] - j, b[0] - i) - Math.atan2(a[1] - j, a[0] - i)
          while (w > Math.PI) w -= 2 * Math.PI
          while (w < -Math.PI) w += 2 * Math.PI
          winding += w
        }
        if (Math.abs(winding) > 0.5) encircled++
      }
    }

    const dotCount = this.opts.dotsPerSide * this.opts.dotsPerSide
    if (!closed) msgs.push("line does not close")
    if (componentCount !== 1) msgs.push("pattern splits into " + componentCount + " separate lines")
    if (segmentsCovered !== segmentsTotal) msgs.push("line covers " + segmentsCovered + "/" + segmentsTotal + " segments")
    if (encircled !== dotCount) msgs.push("only " + encircled + "/" + dotCount + " dots encircled")
    if (minClear <= required) msgs.push("line passes within " + minClear.toFixed(2) + " cm of a dot")

    return {
      valid: msgs.length === 0,
      componentCount,
      stepCount: this.stepPoints.length,
      segmentsCovered,
      segmentsTotal,
      dotsEncircled: encircled,
      dotCount,
      minDotClearanceCm: minClear,
      requiredClearanceCm: required,
      messages: msgs,
    }
  }

  /** Split the single closed line into `loopCount` consecutive loops; each ends where the next begins. */
  private buildLoops(): void {
    const n = this.stepPoints.length
    const L = Math.max(1, Math.min(this.opts.loopCount, n))
    const S = this.opts.samplesPerStep
    const total = this.smoothPoints.length
    for (let k = 0; k < L; k++) {
      const s0 = Math.round((k * n) / L)
      const s1 = Math.round(((k + 1) * n) / L)
      const pts: vec3[] = []
      for (let i = s0 * S; i <= s1 * S; i++) pts.push(this.toLocal(this.smoothPoints[i % total]))
      this.loops.push({
        index: k,
        startStep: s0,
        endStep: s1,
        points: pts,
        startPoint: pts[0],
        endPoint: pts[pts.length - 1],
      })
    }
  }

  /** Every loop's points concatenated in drawing order (for the finish trace). */
  fullPath(): vec3[] {
    const out: vec3[] = []
    for (const l of this.loops) {
      for (let i = out.length === 0 ? 0 : 1; i < l.points.length; i++) out.push(l.points[i])
    }
    return out
  }
}

function catmullRom(p0: P2, p1: P2, p2: P2, p3: P2, t: number): P2 {
  const t2 = t * t
  const t3 = t2 * t
  const f = (i: number) =>
    0.5 *
    (2 * p1[i] +
      (-p0[i] + p2[i]) * t +
      (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
      (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3)
  return [f(0), f(1)]
}

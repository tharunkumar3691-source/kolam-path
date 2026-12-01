/**
 * KolamGeometry — code-authored floor geometry (MeshBuilder). No state, no scene placement.
 *
 * Owns: building RenderMesh assets for the kolam: flat ribbons along a path (the powder line),
 *   flat discs (dots, line caps), flat rings (join-point pulse) and a 4-point star (sparkle).
 *   All flat shapes lie in the local XZ plane facing +Y (up off the floor).
 * Must not: create SceneObjects, choose colours, or hold game state.
 */

function newBuilder(): MeshBuilder {
  const b = new MeshBuilder([
    {name: "position", components: 3},
    {name: "normal", components: 3, normalized: true},
    {name: "texture0", components: 2},
  ])
  b.topology = MeshTopology.Triangles
  b.indexType = MeshIndexType.UInt16
  return b
}

function pushV(verts: number[], p: vec3, n: vec3, u: number, v: number): void {
  verts.push(p.x, p.y, p.z, n.x, n.y, n.z, u, v)
}

function finish(b: MeshBuilder, verts: number[], idx: number[]): RenderMesh {
  b.appendVerticesInterleaved(verts)
  b.appendIndices(idx)
  b.updateMesh()
  return b.getMesh()
}

/** Append a flat disc (triangle fan) to an existing vertex/index list. */
function appendDisc(verts: number[], idx: number[], center: vec3, radius: number, segments: number): void {
  const up = vec3.up()
  const base = verts.length / 8
  pushV(verts, center, up, 0.5, 0.5)
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2
    pushV(verts, new vec3(center.x + Math.cos(a) * radius, center.y, center.z + Math.sin(a) * radius), up, 0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5)
  }
  for (let i = 0; i < segments; i++) idx.push(base, base + i + 2, base + i + 1)
}

/**
 * Flat ribbon of `width` cm along `points` (XZ plane), with round caps at both ends so
 * consecutive loops read as one unbroken line.
 */
export function buildRibbonMesh(points: vec3[], width: number, roundCaps: boolean = true): RenderMesh {
  const b = newBuilder()
  const verts: number[] = []
  const idx: number[] = []
  const up = vec3.up()
  const half = width / 2
  const n = points.length
  for (let i = 0; i < n; i++) {
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(n - 1, i + 1)]
    let t = next.sub(prev)
    if (t.length < 1e-5) t = new vec3(1, 0, 0)
    t = t.normalize()
    const side = new vec3(-t.z, 0, t.x).uniformScale(half)
    const u = i / Math.max(1, n - 1)
    pushV(verts, points[i].add(side), up, u, 0)
    pushV(verts, points[i].sub(side), up, u, 1)
    if (i < n - 1) {
      const a = i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  if (roundCaps && n > 0) {
    appendDisc(verts, idx, points[0], half, 16)
    appendDisc(verts, idx, points[n - 1], half, 16)
  }
  return finish(b, verts, idx)
}

/** Many flat discs in one mesh (the dot grid = one draw call). */
export function buildDiscsMesh(centers: vec3[], radius: number, segments: number = 20): RenderMesh {
  const b = newBuilder()
  const verts: number[] = []
  const idx: number[] = []
  for (const c of centers) appendDisc(verts, idx, c, radius, segments)
  return finish(b, verts, idx)
}

/** Flat ring (annulus) centred at the origin, for the join-point pulse. */
export function buildRingMesh(innerRadius: number, outerRadius: number, segments: number = 40): RenderMesh {
  const b = newBuilder()
  const verts: number[] = []
  const idx: number[] = []
  const up = vec3.up()
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    pushV(verts, new vec3(c * outerRadius, 0, s * outerRadius), up, i / segments, 0)
    pushV(verts, new vec3(c * innerRadius, 0, s * innerRadius), up, i / segments, 1)
    if (i < segments) {
      const k = i * 2
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
    }
  }
  return finish(b, verts, idx)
}

/** Upright 4-point star in the local XY plane (faces +Z), radius 1 — scale per sparkle. */
export function buildStarMesh(innerRatio: number = 0.22): RenderMesh {
  const b = newBuilder()
  const verts: number[] = []
  const idx: number[] = []
  const fwd = new vec3(0, 0, 1)
  pushV(verts, vec3.zero(), fwd, 0.5, 0.5)
  const pts = 8
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2 + Math.PI / 2
    const r = i % 2 === 0 ? 1 : innerRatio
    pushV(verts, new vec3(Math.cos(a) * r, Math.sin(a) * r, 0), fwd, 0.5 + Math.cos(a) * 0.5 * r, 0.5 + Math.sin(a) * 0.5 * r)
  }
  for (let i = 0; i < pts; i++) idx.push(0, i + 1, i + 2)
  return finish(b, verts, idx)
}

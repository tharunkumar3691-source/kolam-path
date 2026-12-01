/**
 * KolamEffects — runtime-only visual effects on the floor grid. Plain class, driven by
 * KolamController.update(dt).
 *
 * Owns: the join-point pulse ring (~1 s), the finish trace head that runs the whole single
 *   line from start to end (~3 s), and the sparkles that twinkle over the finished kolam.
 *   All objects are transient children of the grid root, created here (not authored).
 * Exposes: isPulsing / isTracing / isSparkling / traceProgress for the controller and tests.
 * Must not: change drawing progress (KolamState) or touch the UI.
 */
import {buildDiscsMesh, buildRingMesh, buildStarMesh} from "./KolamGeometry"

export interface KolamEffectsConfig {
  parent: SceneObject
  baseMaterial: Material
  pulseColor: vec4
  traceColor: vec4
  sparkleColor: vec4
  pulseSeconds: number
  pulseMaxScale: number
  traceSeconds: number
  sparkleCount: number
  sparkleSizeCm: number
  floorLiftCm: number
  /** World position the sparkles should face (the user's eyes). */
  viewPosition: () => vec3
}

interface Sparkle {
  obj: SceneObject
  mat: Material
  age: number
  life: number
  size: number
}

export function makeAdditiveMaterial(base: Material, color: vec4): Material {
  const m = base.clone()
  m.mainPass.blendMode = BlendMode.Add
  m.mainPass.depthWrite = false
  m.mainPass.twoSided = true
  m.mainPass.baseColor = color
  return m
}

export function scaleColor(c: vec4, k: number): vec4 {
  return new vec4(c.x * k, c.y * k, c.z * k, c.w)
}

export class KolamEffects {
  private cfg: KolamEffectsConfig
  private pulseObj: SceneObject
  private pulseMat: Material
  private pulseAge = -1

  private traceHead: SceneObject
  private traceMat: Material
  private tracePath: vec3[] = []
  private traceAge = -1
  private _traceProgress = 0
  private onTraceDone: (() => void) | null = null

  private sparkleRoot: SceneObject
  private sparkles: Sparkle[] = []
  private sparklePath: vec3[] = []
  private _sparkling = false

  constructor(cfg: KolamEffectsConfig) {
    this.cfg = cfg

    this.pulseObj = this.child("JoinPulse")
    this.pulseMat = makeAdditiveMaterial(cfg.baseMaterial, cfg.pulseColor)
    this.addVisual(this.pulseObj, buildRingMesh(1.6, 2.6), this.pulseMat)
    this.pulseObj.enabled = false

    this.traceHead = this.child("TraceHead")
    this.traceMat = makeAdditiveMaterial(cfg.baseMaterial, cfg.traceColor)
    this.addVisual(this.traceHead, buildDiscsMesh([vec3.zero()], 2.2, 24), this.traceMat)
    this.traceHead.enabled = false

    this.sparkleRoot = this.child("Sparkles")
    const star = buildStarMesh()
    for (let i = 0; i < cfg.sparkleCount; i++) {
      const o = global.scene.createSceneObject("Sparkle_" + i)
      o.setParent(this.sparkleRoot)
      const mat = makeAdditiveMaterial(cfg.baseMaterial, cfg.sparkleColor)
      this.addVisual(o, star, mat)
      this.sparkles.push({obj: o, mat, age: 0, life: 1, size: cfg.sparkleSizeCm})
    }
    this.sparkleRoot.enabled = false
  }

  get isPulsing(): boolean {
    return this.pulseAge >= 0
  }
  get isTracing(): boolean {
    return this.traceAge >= 0
  }
  get isSparkling(): boolean {
    return this._sparkling
  }
  /** 0..1 along the full line while tracing; 1 after the trace completes. */
  get traceProgress(): number {
    return this._traceProgress
  }

  /** Pulse a ring at a grid-local position for ~pulseSeconds. */
  pulseAt(localPos: vec3): void {
    this.pulseObj.getTransform().setLocalPosition(new vec3(localPos.x, this.cfg.floorLiftCm + 0.2, localPos.z))
    this.pulseObj.getTransform().setLocalScale(vec3.one())
    this.pulseObj.enabled = true
    this.pulseAge = 0
  }

  /** Trace the whole single line once, then start sparkling. */
  startFinish(fullPath: vec3[], onTraceDone: () => void): void {
    this.stopFinish()
    this.tracePath = fullPath
    this.sparklePath = fullPath
    this.onTraceDone = onTraceDone
    this.traceAge = 0
    this._traceProgress = 0
    this.traceHead.enabled = true
    this.placeHead(0)
  }

  /** Sparkle over an already-finished line without running the trace (used when both kolams sparkle together). */
  sparkleNow(fullPath: vec3[]): void {
    this.stopFinish()
    this.sparklePath = fullPath
    this.startSparkles()
  }

  stopFinish(): void {
    this.traceAge = -1
    this._traceProgress = 0
    this.traceHead.enabled = false
    this._sparkling = false
    this.sparkleRoot.enabled = false
    this.onTraceDone = null
  }

  update(dt: number): void {
    this.updatePulse(dt)
    this.updateTrace(dt)
    if (this._sparkling) this.updateSparkles(dt)
  }

  // ── Pulse ─────────────────────────────────────────────────────────
  private updatePulse(dt: number): void {
    if (this.pulseAge < 0) return
    this.pulseAge += dt
    const t = Math.min(1, this.pulseAge / Math.max(0.05, this.cfg.pulseSeconds))
    const s = 1 + (this.cfg.pulseMaxScale - 1) * easeOut(t)
    this.pulseObj.getTransform().setLocalScale(new vec3(s, 1, s))
    // Two beats of brightness inside the window, fading out.
    const beat = 0.55 + 0.45 * Math.cos(t * Math.PI * 4)
    this.pulseMat.mainPass.baseColor = scaleColor(this.cfg.pulseColor, beat * (1 - t))
    if (t >= 1) {
      this.pulseAge = -1
      this.pulseObj.enabled = false
    }
  }

  // ── Trace ─────────────────────────────────────────────────────────
  private updateTrace(dt: number): void {
    if (this.traceAge < 0) return
    this.traceAge += dt
    const t = Math.min(1, this.traceAge / Math.max(0.1, this.cfg.traceSeconds))
    this._traceProgress = t
    this.placeHead(t)
    this.traceMat.mainPass.baseColor = scaleColor(this.cfg.traceColor, 0.75 + 0.25 * Math.sin(this.traceAge * 20))
    if (t >= 1) {
      this.traceAge = -1
      this.traceHead.enabled = false
      this.startSparkles()
      const cb = this.onTraceDone
      this.onTraceDone = null
      if (cb) cb()
    }
  }

  private placeHead(t: number): void {
    const n = this.tracePath.length
    if (n === 0) return
    const f = t * (n - 1)
    const i = Math.min(n - 2, Math.floor(f))
    const a = this.tracePath[Math.max(0, i)]
    const b = this.tracePath[Math.min(n - 1, i + 1)]
    const p = vec3.lerp(a, b, f - i)
    this.traceHead.getTransform().setLocalPosition(new vec3(p.x, this.cfg.floorLiftCm + 0.3, p.z))
  }

  // ── Sparkles ──────────────────────────────────────────────────────
  private startSparkles(): void {
    this._sparkling = true
    this.sparkleRoot.enabled = true
    for (const s of this.sparkles) {
      this.respawn(s)
      s.age = Math.random() * s.life // stagger
    }
  }

  private respawn(s: Sparkle): void {
    const n = this.sparklePath.length
    const p = n > 0 ? this.sparklePath[Math.floor(Math.random() * n)] : vec3.zero()
    s.obj.getTransform().setLocalPosition(new vec3(p.x, this.cfg.floorLiftCm + 1 + Math.random() * 4, p.z))
    s.life = 0.6 + Math.random() * 0.9
    s.size = this.cfg.sparkleSizeCm * (0.6 + Math.random() * 0.8)
    s.age = 0
  }

  private updateSparkles(dt: number): void {
    const view = this.cfg.viewPosition()
    for (const s of this.sparkles) {
      s.age += dt
      if (s.age >= s.life) this.respawn(s)
      const k = Math.sin((s.age / s.life) * Math.PI)
      const tr = s.obj.getTransform()
      const sc = Math.max(0.001, s.size * k)
      tr.setWorldScale(new vec3(sc, sc, sc))
      const dir = view.sub(tr.getWorldPosition())
      if (dir.length > 0.001) tr.setWorldRotation(quat.lookAt(dir.normalize(), vec3.up()))
      s.mat.mainPass.baseColor = scaleColor(this.cfg.sparkleColor, k)
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────
  private child(name: string): SceneObject {
    const o = global.scene.createSceneObject(name)
    o.setParent(this.cfg.parent)
    return o
  }

  private addVisual(o: SceneObject, mesh: RenderMesh, mat: Material): RenderMeshVisual {
    const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    rmv.mesh = mesh
    rmv.mainMaterial = mat
    return rmv
  }
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t)
}

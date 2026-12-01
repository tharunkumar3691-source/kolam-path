/**
 * KolamBoard — one kolam on the floor: its validated pattern, drawing progress, dot grid,
 * loop ribbons and effects (pulse / trace / sparkle). Plain class, driven by KolamController.
 *
 * Owns: KolamPattern + KolamState for this kolam, the Dots and Loop_N scene objects under its
 *   grid anchor, a KolamEffects instance, and an optional fade-in when the board first appears.
 * Must not: play audio, touch the buttons or rule text, or know about the other board —
 *   KolamController decides which board is active and what the UI does.
 */
import {KolamPattern, MirrorSpec, PatternReport} from "./KolamPattern"
import {KolamState, LoopVisualState} from "./KolamState"
import {buildDiscsMesh, buildRibbonMesh} from "./KolamGeometry"
import {KolamEffects, makeAdditiveMaterial, scaleColor} from "./KolamEffects"

export type FinishPhase = "none" | "tracing" | "sparkling"

const DOT_DIAMETER_CM = 2
const FLOOR_LIFT_CM = 0.3
const SAMPLES_PER_STEP = 12

export interface KolamBoardConfig {
  /** Log label, e.g. "" for the first kolam or "second " for the second. */
  label: string
  grid: SceneObject
  lineMaterial: Material
  dotsPerSide: number
  mirrors: MirrorSpec[]
  spacingCm: number
  lineWidthCm: number
  loopCount: number
  glowColor: vec4
  powderColor: vec4
  traceSeconds: number
  viewPosition: () => vec3
}

interface LoopVisual {
  root: SceneObject
  coreMat: Material
  halo: SceneObject
  haloMat: Material
}

export class KolamBoard {
  readonly cfg: KolamBoardConfig
  readonly pattern: KolamPattern
  readonly state: KolamState
  readonly effects: KolamEffects
  finishPhase: FinishPhase = "none"
  private loops: LoopVisual[] = []
  private dotsMat!: Material
  private fadeAge = -1
  private fadeSeconds = 1
  private fade = 1

  constructor(cfg: KolamBoardConfig) {
    this.cfg = cfg
    this.pattern = new KolamPattern({
      dotsPerSide: cfg.dotsPerSide,
      spacingCm: cfg.spacingCm,
      loopCount: Math.round(cfg.loopCount),
      samplesPerStep: SAMPLES_PER_STEP,
      dotRadiusCm: DOT_DIAMETER_CM / 2,
      lineWidthCm: cfg.lineWidthCm,
      mirrors: cfg.mirrors,
    })
    const r = this.pattern.report
    print(`[Kolam] ${cfg.label}pattern ${r.valid ? "VALID" : "INVALID"}: ${cfg.dotsPerSide}x${cfg.dotsPerSide} grid, ` +
      `${r.componentCount} line(s), ${r.stepCount} steps, ${r.segmentsCovered}/${r.segmentsTotal} segments, ` +
      `${r.dotsEncircled}/${r.dotCount} dots encircled, min clearance ${r.minDotClearanceCm.toFixed(2)} cm ` +
      `(needs > ${r.requiredClearanceCm.toFixed(2)}), ${this.pattern.loops.length} loops`)
    if (!r.valid) print(`[Kolam] ${cfg.label}pattern problems: ` + r.messages.join("; "))

    this.state = new KolamState(this.pattern.loops.length)
    this.buildDots()
    this.buildLoops()
    this.effects = new KolamEffects({
      parent: cfg.grid,
      baseMaterial: cfg.lineMaterial,
      pulseColor: cfg.glowColor,
      traceColor: new vec4(0.85, 1.0, 1.0, 1),
      sparkleColor: new vec4(1.0, 0.92, 0.65, 1),
      pulseSeconds: 1.0,
      pulseMaxScale: 3.0,
      traceSeconds: cfg.traceSeconds,
      sparkleCount: 40,
      sparkleSizeCm: 2.2,
      floorLiftCm: FLOOR_LIFT_CM,
      viewPosition: cfg.viewPosition,
    })
    this.sync()
  }

  get report(): PatternReport { return this.pattern.report }
  get isShown(): boolean { return this.cfg.grid.enabled }

  /** Show the board, fading its dots and first loop in over `seconds`. */
  show(seconds: number): void {
    this.cfg.grid.enabled = true
    this.fadeSeconds = Math.max(0.05, seconds)
    this.fadeAge = 0
    this.applyFade(0)
  }

  /** Glowing loop -> powder, join pulses, next loop glows. Returns the finished loop index or -1. */
  done(): number {
    const finished = this.state.done()
    if (finished < 0) return -1
    this.effects.pulseAt(this.pattern.loops[finished].endPoint)
    this.sync()
    return finished
  }

  /** Last powder loop glows again; stops any finish effect on this board. Returns the loop index or -1. */
  undo(): number {
    const back = this.state.undo()
    if (back < 0) return -1
    this.stopEffects()
    this.sync()
    return back
  }

  /** Trace the whole line once, then sparkle; `onSparkle` fires when the trace ends. */
  startFinish(onSparkle: () => void): void {
    this.finishPhase = "tracing"
    this.effects.startFinish(this.pattern.fullPath(), () => {
      this.finishPhase = "sparkling"
      this.sync() // trace over: every loop back to white powder (the trace head left the last one pale cyan)
      onSparkle()
    })
  }

  /** Sparkle again without tracing (finished board joins the final celebration). */
  sparkleNow(): void {
    this.effects.sparkleNow(this.pattern.fullPath())
    this.finishPhase = "sparkling"
  }

  stopEffects(): void {
    this.effects.stopFinish()
    this.finishPhase = "none"
  }

  update(dt: number, time: number): void {
    if (this.fadeAge >= 0) {
      this.fadeAge += dt
      const k = Math.min(1, this.fadeAge / this.fadeSeconds)
      this.applyFade(k)
      if (k >= 1) this.fadeAge = -1
    }
    this.effects.update(dt)
    this.animateLoops(time)
  }

  // ── Read-only helpers for the controller's test surface ─────────────
  dotWorldPositions(): vec3[] {
    const m = this.cfg.grid.getTransform().getWorldTransform()
    return this.pattern.dotPositions.map((p) => m.multiplyPoint(p))
  }
  indicesWhere(s: LoopVisualState): number[] {
    const out: number[] = []
    for (let i = 0; i < this.state.loopCount; i++) if (this.state.loopState(i) === s) out.push(i)
    return out
  }
  /** True when every loop's line colour is exactly the white powder colour (finished, not tracing). */
  allLoopsPowderColored(): boolean {
    const p = this.cfg.powderColor
    return this.loops.every((lv) => {
      const c = lv.coreMat.mainPass.baseColor
      return Math.abs(c.x - p.x) < 0.01 && Math.abs(c.y - p.y) < 0.01 && Math.abs(c.z - p.z) < 0.01
    })
  }
  loopObject(i: number): SceneObject { return this.loops[i].root }
  isLoopVisible(i: number): boolean { return !!this.loops[i] && this.loops[i].root.isEnabledInHierarchy }

  // ── Build ─────────────────────────────────────────────────────────
  private buildDots(): void {
    const dots = global.scene.createSceneObject("Dots")
    dots.setParent(this.cfg.grid)
    dots.getTransform().setLocalPosition(new vec3(0, FLOOR_LIFT_CM - 0.1, 0))
    const rmv = dots.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    rmv.mesh = buildDiscsMesh(this.pattern.dotPositions, DOT_DIAMETER_CM / 2)
    this.dotsMat = makeAdditiveMaterial(this.cfg.lineMaterial, new vec4(1, 1, 1, 1))
    rmv.mainMaterial = this.dotsMat
  }

  private buildLoops(): void {
    for (const loop of this.pattern.loops) {
      const root = global.scene.createSceneObject("Loop_" + loop.index)
      root.setParent(this.cfg.grid)
      root.getTransform().setLocalPosition(new vec3(0, FLOOR_LIFT_CM, 0))
      const coreMat = makeAdditiveMaterial(this.cfg.lineMaterial, this.cfg.powderColor)
      const core = root.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
      core.mesh = buildRibbonMesh(loop.points, this.cfg.lineWidthCm)
      core.mainMaterial = coreMat

      const halo = global.scene.createSceneObject("Loop_" + loop.index + "_Glow")
      halo.setParent(root)
      halo.getTransform().setLocalPosition(new vec3(0, -0.05, 0))
      const haloRmv = halo.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
      haloRmv.mesh = buildRibbonMesh(loop.points, this.cfg.lineWidthCm * 3.2)
      const haloMat = makeAdditiveMaterial(this.cfg.lineMaterial, scaleColor(this.cfg.glowColor, 0.22))
      haloRmv.mainMaterial = haloMat
      this.loops.push({root, coreMat, halo, haloMat})
    }
  }

  // ── Visual sync ───────────────────────────────────────────────────
  private applyFade(k: number): void {
    this.fade = k
    this.dotsMat.mainPass.baseColor = new vec4(k, k, k, 1)
    for (const lv of this.loops) lv.haloMat.mainPass.baseColor = scaleColor(this.cfg.glowColor, 0.22 * k)
  }

  private animateLoops(time: number): void {
    const tracing = this.effects.isTracing
    const p = this.effects.traceProgress
    const n = this.loops.length
    for (let i = 0; i < n; i++) {
      const s = this.state.loopState(i)
      const lv = this.loops[i]
      if (s === "glowing") {
        const breathe = 0.8 + 0.2 * Math.sin(time * 3.2)
        lv.coreMat.mainPass.baseColor = scaleColor(this.cfg.glowColor, breathe * this.fade)
      } else if (s === "done" && tracing) {
        const a = i / n
        const b = (i + 1) / n
        if (p >= a && p < b) lv.coreMat.mainPass.baseColor = new vec4(0.85, 1, 1, 1)
        else lv.coreMat.mainPass.baseColor = scaleColor(this.cfg.powderColor, p >= b ? 1.0 : 0.45)
      }
    }
  }

  sync(): void {
    for (let i = 0; i < this.loops.length; i++) {
      const s = this.state.loopState(i)
      const lv = this.loops[i]
      lv.root.enabled = s !== "hidden"
      lv.halo.enabled = s === "glowing"
      if (s === "done") lv.coreMat.mainPass.baseColor = this.cfg.powderColor
      if (s === "glowing") lv.coreMat.mainPass.baseColor = scaleColor(this.cfg.glowColor, this.fade)
    }
  }
}

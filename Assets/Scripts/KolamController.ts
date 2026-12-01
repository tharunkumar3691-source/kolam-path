/**
 * KolamController — main orchestrator for Kolam Path (attached to the authored "KolamPath" root).
 *
 * Owns: the two kolams of a session (KolamBoard 0 = 5x5 first kolam on the authored grid,
 *   KolamBoard 1 = 4x4 second kolam on a runtime anchor to its left), which one is active,
 *   the stage change between them (wait, fade in, buttons glide, rule text moves), audio, and
 *   the two UI views (KolamButtonsUI, KolamRuleTextUI). Also places the authored root at the
 *   user's feet on the first tracked frame so the grids sit on the floor in front of them.
 * Expects @inputs: lineMaterial, grid, buttonsUI, ruleTextUI, cameraObject, three audio tracks.
 * Read-only test API (LEAF): the original getters (getLoopCount, getLoopState, isFinished, ...)
 *   describe the FIRST kolam; the kolam*(k) getters describe kolam k (0 or 1).
 *   The instance is also published as global.kolamController.
 * Must not: build UI text or UIKit widgets (those live in the *UI.ts modules), or let Undo on
 *   the second kolam change the first.
 */
import {DEFAULT_MIRRORS_4x4, DEFAULT_MIRRORS_5x5, PatternReport} from "./KolamPattern"
import {LoopVisualState} from "./KolamState"
import {FinishPhase, KolamBoard} from "./KolamBoard"
import {KolamAudio} from "./KolamAudio"
import {KolamButtonsUI} from "./KolamButtonsUI"
import {KolamRuleTextUI} from "./KolamRuleTextUI"

export type {FinishPhase} from "./KolamBoard"

/** The mirror sets in KolamPattern are designed for exactly these grids (other sizes are out of scope). */
const DOTS_PER_SIDE = 5
const SECOND_DOTS_PER_SIDE = 4

@component
export class KolamController extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">KolamController – guided sikku kolam on the floor</span>')
  @ui.separator
  @ui.label('<span style="color: #60A5FA;">References</span>')
  @ui.group_start("References")
  @input
  @hint("Unlit base material; cloned per loop / dot / effect and switched to additive at runtime")
  lineMaterial!: Material

  @input
  @hint("Authored floor anchor for the first dot grid (its position = grid centre on the floor)")
  grid!: SceneObject

  @input
  @hint("Done / Undo buttons view")
  buttonsUI!: KolamButtonsUI

  @input
  @hint("Floating rule text view")
  ruleTextUI!: KolamRuleTextUI

  @input
  @hint("The tracked camera; used to find the user's feet and to face the controls toward them")
  cameraObject!: SceneObject

  @input
  @hint("Soft chime played from the grid on each Done")
  doneChime!: AudioTrackAsset

  @input
  @hint("Bigger chime played when a kolam is finished")
  finishChime!: AudioTrackAsset

  @input
  @hint("Soft tick played on a successful Undo")
  undoTick!: AudioTrackAsset
  @ui.group_end
  @ui.separator

  @ui.label('<span style="color: #60A5FA;">Settings</span>')
  @ui.group_start("Settings")
  @input
  @hint("Distance between neighbouring dots in cm (brief: 15 cm)")
  @widget(new SliderWidget(8, 25, 0.5))
  dotSpacingCm: number = 15

  @input
  @hint("Width of the kolam line on the floor in cm (brief: about 1.5 cm)")
  @widget(new SliderWidget(0.5, 4, 0.1))
  lineWidthCm: number = 1.5

  @input
  @hint("How many consecutive loops the first kolam's line is split into (brief: about 8)")
  @widget(new SliderWidget(4, 12, 1))
  loopCount: number = 8

  @input("vec4", "{0.25, 0.95, 1.0, 1.0}")
  @hint("Colour of the loop to draw next")
  @widget(new ColorWidget())
  glowColor: vec4 = new vec4(0.25, 0.95, 1.0, 1.0)

  @input("vec4", "{0.95, 0.93, 0.86, 1.0}")
  @hint("Colour of finished loops (white kolam powder)")
  @widget(new ColorWidget())
  powderColor: vec4 = new vec4(0.95, 0.93, 0.86, 1.0)

  @input
  @hint("Eye height above the floor in cm; the grid is placed this far below the starting head position")
  @widget(new SliderWidget(100, 200, 1))
  eyeHeightCm: number = 160

  @input
  @hint("Seconds the rule text stays up at the start and after each Done before fading")
  @widget(new SliderWidget(1, 8, 0.5))
  ruleShowSeconds: number = 3

  @input
  @hint("Seconds for a finished line to trace itself from start to end")
  @widget(new SliderWidget(1, 8, 0.5))
  traceSeconds: number = 3

  @input
  @hint("Volume of the chimes and undo tick")
  @widget(new SliderWidget(0, 1, 0.05))
  chimeVolume: number = 0.8
  @ui.group_end
  @ui.separator

  @ui.label('<span style="color: #60A5FA;">Second kolam (revision 2)</span>')
  @ui.group_start("Second kolam")
  @input
  @hint("How many consecutive loops the second (4x4) kolam's line is split into (brief: about 6)")
  @widget(new SliderWidget(3, 10, 1))
  secondLoopCount: number = 6

  @input
  @hint("Gap in cm between the first grid's left dots and the second grid's right dots (brief: 30 cm)")
  @widget(new SliderWidget(10, 60, 1))
  gridGapCm: number = 30

  @input
  @hint("Seconds to wait after the first kolam sparkles before the second grid appears (brief: about 3 s)")
  @widget(new SliderWidget(0, 8, 0.5))
  secondKolamDelaySeconds: number = 3

  @input
  @hint("Seconds for the second grid to fade in and for the buttons to glide over")
  @widget(new SliderWidget(0.2, 3, 0.1))
  transitionSeconds: number = 1.2

  @input
  @hint("Shift the second kolam's rule text this far left (away from the buttons) so it never overlaps the Done label")
  @widget(new SliderWidget(0, 40, 1))
  secondRuleTextShiftCm: number = 15
  @ui.group_end

  private boards: KolamBoard[] = []
  private active = 0
  private audio!: KolamAudio
  private placed = false
  private head = vec3.zero()
  private time = 0
  private ready = false
  private secondTimer = -1
  private glideAge = -1
  private glideFrom = vec3.zero()
  private glideTo = vec3.zero()

  onAwake(): void {
    if (!this.validateRefs()) return
    ;(global as any).kolamController = this

    const view = () => this.cameraObject.getTransform().getWorldPosition()
    const common = {
      lineMaterial: this.lineMaterial,
      spacingCm: this.dotSpacingCm,
      lineWidthCm: this.lineWidthCm,
      glowColor: this.glowColor,
      powderColor: this.powderColor,
      traceSeconds: this.traceSeconds,
      viewPosition: view,
    }
    this.boards.push(new KolamBoard({...common, label: "", grid: this.grid, dotsPerSide: DOTS_PER_SIDE,
      mirrors: DEFAULT_MIRRORS_5x5, loopCount: this.loopCount}))

    const grid2 = global.scene.createSceneObject("KolamGrid2")
    grid2.setParent(this.grid.getParent())
    grid2.getTransform().setLocalPosition(this.secondGridLocalPosition())
    grid2.getTransform().setLocalRotation(this.grid.getTransform().getLocalRotation())
    this.boards.push(new KolamBoard({...common, label: "second ", grid: grid2, dotsPerSide: SECOND_DOTS_PER_SIDE,
      mirrors: DEFAULT_MIRRORS_4x4, loopCount: this.secondLoopCount}))
    grid2.enabled = false

    this.audio = new KolamAudio(this.grid,
      {done: this.doneChime, finish: this.finishChime, undo: this.undoTick},
      {done: this.chimeVolume * 0.8, finish: this.chimeVolume, undo: this.chimeVolume * 0.6})

    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate(getDeltaTime()))
    this.ready = true
  }

  private onStart(): void {
    // A hand pulling back from one button can brush the other one; ignore that brush (see acceptButtonPress).
    this.buttonsUI.onDone.add(() => { if (this.acceptButtonPress("Done")) this.done() })
    this.buttonsUI.onUndo.add(() => { if (this.acceptButtonPress("Undo")) this.undo() })
    this.syncUI()
    this.ruleTextUI.flash(this.ruleShowSeconds)
  }

  private lastButtonPressTime = -100
  private lastButtonPressName = ""

  /**
   * Ignores an accidental brush: a press of the OTHER button within 0.8 s of the previous press,
   * or a bounce of the same button within 0.45 s.
   */
  private acceptButtonPress(name: string): boolean {
    const now = getTime()
    const window = name === this.lastButtonPressName ? 0.45 : 0.8
    if (now - this.lastButtonPressTime < window) {
      print("[Kolam] ignored " + name + " brush within " + window + " s of " + this.lastButtonPressName)
      return false
    }
    this.lastButtonPressTime = now
    this.lastButtonPressName = name
    return true
  }

  // ── Actions (the buttons call these; tests may too) ──────────────
  /** "I drew this loop" on the active kolam: loop turns to powder, join pulses, next loop glows. */
  done(): boolean {
    const b = this.boards[this.active]
    const finishedLoop = b.done()
    if (finishedLoop < 0) return false
    this.ruleTextUI.flash(this.ruleShowSeconds)
    if (b.state.isFinished) {
      this.audio.playFinish()
      if (this.active === 0) {
        b.startFinish(() => {
          print("[Kolam] finished kolam is sparkling")
          this.secondTimer = this.secondKolamDelaySeconds
        })
      } else {
        b.startFinish(() => {
          this.boards[0].sparkleNow()
          print("[Kolam] second kolam finished; both kolams are sparkling")
        })
      }
    } else {
      this.audio.playDone()
    }
    const tag = this.active === 0 ? "" : "second kolam "
    print(`[Kolam] ${tag}Done -> loop ${finishedLoop} is powder; current loop ${b.state.currentLoopIndex}`)
    this.syncUI()
    return true
  }

  /** On the active kolam only: the last white loop glows again. No-op before that kolam's first Done. */
  undo(): boolean {
    const b = this.boards[this.active]
    const wasFinished = b.state.isFinished
    const back = b.undo()
    if (back < 0) return false
    if (this.active === 0) this.secondTimer = -1 // second kolam waits until the first is finished again
    else if (wasFinished) this.boards[0].stopEffects() // end the joint sparkle; first kolam's loops untouched
    this.audio.playUndo()
    const tag = this.active === 0 ? "" : "second kolam "
    print(`[Kolam] ${tag}Undo -> loop ${back} glows again`)
    this.syncUI()
    return true
  }

  /** Bring in the second kolam: grid fades in, buttons glide over, rule text shows above it. */
  private showSecondKolam(): void {
    this.active = 1
    this.boards[0].stopEffects() // first kolam stays as white powder
    this.boards[1].show(this.transitionSeconds)
    this.glideFrom = this.buttonsUI.getSceneObject().getTransform().getLocalPosition()
    this.glideTo = this.secondButtonsLocalPosition()
    this.glideAge = 0
    const rule = this.ruleTextUI.getSceneObject()
    rule.getTransform().setLocalPosition(this.secondRuleTextLocalPosition())
    this.faceTowardHead(rule, this.head)
    this.ruleTextUI.flash(this.ruleShowSeconds)
    this.syncUI()
    print("[Kolam] second kolam appears: 4x4 grid, first loop glowing")
  }

  // ── Read-only test surface (LEAF): first kolam ───────────────────
  isReady(): boolean { return this.ready }
  getDotCount(): number { return this.kolamDotCount(0) }
  getDotsPerSide(): number { return DOTS_PER_SIDE }
  getDotSpacingCm(): number { return this.dotSpacingCm }
  /** World positions of every dot of the first kolam. */
  getDotWorldPositions(): vec3[] { return this.boards[0].dotWorldPositions() }
  getLoopCount(): number { return this.kolamLoopCount(0) }
  getCurrentLoopIndex(): number { return this.boards[0].state.currentLoopIndex }
  getDoneCount(): number { return this.boards[0].state.doneCount }
  getLoopState(i: number): LoopVisualState { return this.boards[0].state.loopState(i) }
  getGlowingLoopIndices(): number[] { return this.kolamGlowingIndices(0) }
  getDoneLoopIndices(): number[] { return this.kolamDoneIndices(0) }
  isLoopVisible(i: number): boolean { return this.boards[0].isLoopVisible(i) }
  getLoopObject(i: number): SceneObject { return this.boards[0].loopObject(i) }
  isFinished(): boolean { return this.boards[0].state.isFinished }
  getFinishPhase(): FinishPhase { return this.boards[0].finishPhase }
  isTracing(): boolean { return this.boards[0].effects.isTracing }
  isSparkling(): boolean { return this.boards[0].effects.isSparkling }
  isJoinPulsing(): boolean { return this.boards[0].effects.isPulsing }
  canUndo(): boolean { return this.boards[this.active].state.canUndo }
  isPatternValid(): boolean { return this.boards[0].report.valid }
  getPatternReport(): PatternReport { return this.boards[0].report }
  isDoneButtonVisible(): boolean { return this.buttonsUI.isDoneVisible() }
  isUndoButtonVisible(): boolean { return this.buttonsUI.isUndoVisible() }
  isRuleTextVisible(): boolean { return this.ruleTextUI.isVisible() }

  // ── Read-only test surface (LEAF): either kolam (k = 0 first, 1 second) ──
  getKolamCount(): number { return this.boards.length }
  getActiveKolam(): number { return this.active }
  isSecondKolamShown(): boolean { return this.boards[1].isShown }
  isGlidingButtons(): boolean { return this.glideAge >= 0 }
  kolamDotsPerSide(k: number): number { return k === 0 ? DOTS_PER_SIDE : SECOND_DOTS_PER_SIDE }
  kolamDotCount(k: number): number { return this.boards[k].pattern.dotCount }
  kolamDotWorldPositions(k: number): vec3[] { return this.boards[k].dotWorldPositions() }
  kolamLoopCount(k: number): number { return this.boards[k].state.loopCount }
  kolamCurrentLoopIndex(k: number): number { return this.boards[k].state.currentLoopIndex }
  kolamLoopState(k: number, i: number): LoopVisualState { return this.boards[k].state.loopState(i) }
  kolamGlowingIndices(k: number): number[] { return this.boards[k].indicesWhere("glowing") }
  kolamDoneIndices(k: number): number[] { return this.boards[k].indicesWhere("done") }
  kolamLoopVisible(k: number, i: number): boolean { return this.boards[k].isLoopVisible(i) }
  kolamFinished(k: number): boolean { return this.boards[k].state.isFinished }
  kolamFinishPhase(k: number): FinishPhase { return this.boards[k].finishPhase }
  kolamTracing(k: number): boolean { return this.boards[k].effects.isTracing }
  kolamSparkling(k: number): boolean { return this.boards[k].effects.isSparkling }
  kolamPatternReport(k: number): PatternReport { return this.boards[k].report }
  kolamAllLoopsPowderColored(k: number): boolean { return this.boards[k].allLoopsPowderColored() }
  getButtonsWorldPosition(): vec3 { return this.buttonsUI.getSceneObject().getTransform().getWorldPosition() }
  getRuleTextWorldPosition(): vec3 { return this.ruleTextUI.getSceneObject().getTransform().getWorldPosition() }

  // ── Layout of the second kolam (root-local, derived from the authored first-kolam layout) ──
  private halfSpan(dotsPerSide: number): number { return ((dotsPerSide - 1) / 2) * this.dotSpacingCm }

  /** Left of the first grid with a gridGapCm gap between dot columns; near rows aligned (same distance from the feet). */
  private secondGridLocalPosition(): vec3 {
    const g = this.grid.getTransform().getLocalPosition()
    const h1 = this.halfSpan(DOTS_PER_SIDE)
    const h2 = this.halfSpan(SECOND_DOTS_PER_SIDE)
    return new vec3(g.x - h1 - this.gridGapCm - h2, g.y, g.z + h1 - h2)
  }

  /** Same height and same offset from the right / near edge as the buttons have on the first grid. */
  private secondButtonsLocalPosition(): vec3 {
    const g1 = this.grid.getTransform().getLocalPosition()
    const g2 = this.secondGridLocalPosition()
    const h1 = this.halfSpan(DOTS_PER_SIDE)
    const h2 = this.halfSpan(SECOND_DOTS_PER_SIDE)
    const b = this.buttonsUI.getSceneObject().getTransform().getLocalPosition()
    return new vec3(g2.x + h2 + (b.x - (g1.x + h1)), b.y, g2.z + h2 + (b.z - (g1.z + h1)))
  }

  /**
   * Same height and same offset beyond the far edge as the rule text has on the first grid, shifted
   * left by secondRuleTextShiftCm: on the second grid the buttons sit close to the text's right end.
   */
  private secondRuleTextLocalPosition(): vec3 {
    const g1 = this.grid.getTransform().getLocalPosition()
    const g2 = this.secondGridLocalPosition()
    const h1 = this.halfSpan(DOTS_PER_SIDE)
    const h2 = this.halfSpan(SECOND_DOTS_PER_SIDE)
    const r = this.ruleTextUI.getSceneObject().getTransform().getLocalPosition()
    return new vec3(g2.x + (r.x - g1.x) - this.secondRuleTextShiftCm, r.y, g2.z - h2 + (r.z - (g1.z - h1)))
  }

  // ── Per-frame ─────────────────────────────────────────────────────
  private onUpdate(dt: number): void {
    this.time += dt
    if (!this.placed) this.placeAtUserFeet()
    for (const b of this.boards) b.update(dt, this.time)

    if (this.secondTimer >= 0) {
      this.secondTimer -= dt
      if (this.secondTimer < 0) this.showSecondKolam()
    }
    if (this.glideAge >= 0) {
      this.glideAge += dt
      const t = Math.min(1, this.glideAge / Math.max(0.05, this.transitionSeconds))
      const e = t * t * (3 - 2 * t)
      const obj = this.buttonsUI.getSceneObject()
      obj.getTransform().setLocalPosition(vec3.lerp(this.glideFrom, this.glideTo, e))
      this.faceTowardHead(obj, this.head)
      if (t >= 1) this.glideAge = -1
    }
  }

  /** On the first tracked frame, put the root (= the user's feet) under the head, facing their heading. */
  private placeAtUserFeet(): void {
    const cam = this.cameraObject.getTransform()
    const head = cam.getWorldPosition()
    // The camera looks down its local -Z. Root yaw maps local -Z onto that heading (flattened).
    const look = cam.getWorldRotation().multiplyVec3(new vec3(0, 0, -1))
    const yaw = Math.atan2(-look.x, -look.z)
    const root = this.sceneObject.getTransform()
    root.setWorldPosition(new vec3(head.x, head.y - this.eyeHeightCm, head.z))
    root.setWorldRotation(quat.fromEulerAngles(0, yaw, 0))
    this.placed = true
    this.head = head
    this.faceTowardHead(this.buttonsUI.getSceneObject(), head)
    this.faceTowardHead(this.ruleTextUI.getSceneObject(), head)
    print(`[Kolam] placed at feet (${head.x.toFixed(1)}, ${(head.y - this.eyeHeightCm).toFixed(1)}, ${head.z.toFixed(1)}), yaw ${(yaw * 180 / Math.PI).toFixed(1)} deg`)
  }

  /** Tilt a UI root so its front (+Z) points at the user's eyes. */
  private faceTowardHead(obj: SceneObject, head: vec3): void {
    const t = obj.getTransform()
    const dir = head.sub(t.getWorldPosition())
    if (dir.length < 0.001) return
    t.setWorldRotation(quat.lookAt(dir.normalize(), vec3.up()))
  }

  // ── Sync helpers ──────────────────────────────────────────────────
  private syncUI(): void {
    const b = this.boards[this.active]
    this.buttonsUI.setDoneVisible(!b.state.isFinished)
    this.buttonsUI.setUndoEnabled(b.state.canUndo)
  }

  private validateRefs(): boolean {
    const missing: string[] = []
    if (!this.lineMaterial) missing.push("lineMaterial")
    if (!this.grid) missing.push("grid")
    if (!this.buttonsUI) missing.push("buttonsUI")
    if (!this.ruleTextUI) missing.push("ruleTextUI")
    if (!this.cameraObject) missing.push("cameraObject")
    if (missing.length > 0) {
      print("[Kolam] ERROR: KolamController inputs not wired: " + missing.join(", "))
      return false
    }
    return true
  }
}

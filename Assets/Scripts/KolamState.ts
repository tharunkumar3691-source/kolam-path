/**
 * KolamState — pure drawing-progress state machine. No scene access.
 *
 * Owns: how many loops are finished (white powder), which loop glows, and whether the
 *   kolam is complete. Single source of truth for progress; KolamController reads it and
 *   pushes visuals/UI.
 * Rules (from the design brief):
 *   - Done: the glowing loop turns white, the next loop glows. After the last loop: finished.
 *   - Undo: the last white loop glows again, the loop after it stops glowing.
 *     Undo does nothing before the first loop is finished.
 * Must not: touch SceneObjects, UI or audio.
 */

export type LoopVisualState = "glowing" | "done" | "hidden"

export class KolamState {
  readonly loopCount: number
  private _doneCount = 0

  constructor(loopCount: number) {
    this.loopCount = Math.max(1, loopCount)
  }

  get doneCount(): number {
    return this._doneCount
  }

  /** Index of the loop to draw next, or -1 once every loop is done. */
  get currentLoopIndex(): number {
    return this._doneCount < this.loopCount ? this._doneCount : -1
  }

  get isFinished(): boolean {
    return this._doneCount >= this.loopCount
  }

  get canUndo(): boolean {
    return this._doneCount > 0
  }

  loopState(i: number): LoopVisualState {
    if (i < this._doneCount) return "done"
    if (i === this._doneCount) return "glowing"
    return "hidden"
  }

  /** Returns the index of the loop just completed, or -1 if nothing changed. */
  done(): number {
    if (this.isFinished) return -1
    this._doneCount++
    return this._doneCount - 1
  }

  /** Returns the index of the loop that glows again, or -1 if nothing changed. */
  undo(): number {
    if (!this.canUndo) return -1
    this._doneCount--
    return this._doneCount
  }

  reset(): void {
    this._doneCount = 0
  }
}

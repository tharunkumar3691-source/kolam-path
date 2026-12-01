/** Done criterion 3: pinching Undo turns the last white loop back to glowing, and the loop after it stops glowing. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {describeLoops, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamUndoScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)

    // Guard: Undo does nothing before the first loop is finished.
    // Undo is greyed out (UIKit inactive, so LEAF cannot pinch it) while nothing can be undone;
    // if it happens to be pinchable, pinch it. Either way nothing may change.
    if (c.getDoneCount() === 0) {
      if (findInteractableByName("UndoButton", undefined, true)) await it.pinch("UndoButton")
      else {
        expect(c.canUndo()).toBe(false)
        expect(c.undo()).toBe(false) // same path the button would call
      }
      expect(c.getDoneCount()).toBe(0)
      expect(c.getLoopState(0)).toBe("glowing")
    }

    // Finish two loops so there is a white loop to undo.
    await it.pinch("DoneButton")
    await it.pinch("DoneButton")
    const done = c.getDoneCount()
    const lastWhite = done - 1
    const glowing = c.getCurrentLoopIndex()
    expect(c.getLoopState(lastWhite)).toBe("done")
    expect(glowing).toBe(lastWhite + 1)
    print("[KolamTest] before Undo: " + describeLoops(c))

    await it.pinch("UndoButton")
    print("[KolamTest] after Undo: " + describeLoops(c))

    expect(c.getDoneCount()).toBe(done - 1)
    expect(c.getLoopState(lastWhite)).toBe("glowing") // last white loop glows again
    expect(c.isLoopVisible(lastWhite)).toBe(true)
    expect(c.getLoopState(glowing)).not.toBe("glowing") // the loop after it stops glowing
    expect(c.isLoopVisible(glowing)).toBe(false)
    expect(c.getGlowingLoopIndices().length).toBe(1)
  }
}

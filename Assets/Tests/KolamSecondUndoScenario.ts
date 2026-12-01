/** Done criterion 6: pinching Undo on the second kolam turns its last white loop back to glowing and leaves the first kolam untouched. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bringInSecondKolam, describeKolam, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamSecondUndoScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)
    await bringInSecondKolam(c)
    const firstLoops = c.kolamLoopCount(0)

    await it.pinch("DoneButton")
    await it.pinch("DoneButton")
    expect(c.kolamDoneIndices(1).join(",")).toBe("0,1")
    expect(c.kolamCurrentLoopIndex(1)).toBe(2)
    print("[KolamTest] second kolam before Undo: " + describeKolam(c, 1))

    await sleep(1000) // a real hand needs time to move between buttons; faster presses count as a brush
    await it.pinch("UndoButton")
    print("[KolamTest] second kolam after Undo: " + describeKolam(c, 1))
    expect(c.kolamLoopState(1, 1)).toBe("glowing") // last white loop glows again
    expect(c.kolamLoopVisible(1, 2)).toBe(false) // the loop after it stops glowing
    expect(c.kolamDoneIndices(1).join(",")).toBe("0")
    expect(c.kolamDoneIndices(0).length).toBe(firstLoops) // first kolam untouched
    expect(c.kolamFinished(0)).toBe(true)

    // Undo all the way back on the second kolam: it never reaches into the first.
    await sleep(1000) // a real hand needs time to move between buttons; faster presses count as a brush
    await it.pinch("UndoButton")
    expect(c.kolamDoneIndices(1).length).toBe(0)
    c.undo() // nothing left to undo on the second kolam: must be a no-op
    await sleep(200)
    print("[KolamTest] after extra Undo, first kolam: " + describeKolam(c, 0))
    expect(c.kolamDoneIndices(0).length).toBe(firstLoops)
    expect(c.kolamGlowingIndices(0).length).toBe(0)
    expect(c.kolamGlowingIndices(1).join(",")).toBe("0")
    expect(c.getActiveKolam()).toBe(1)
  }
}

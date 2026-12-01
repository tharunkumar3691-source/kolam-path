/** Done criterion 4: after the last loop, the finished kolam sparkles (after a ~3 s trace). Done hides, Undo stays. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {describeLoops, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamFinishScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)

    let guard = 0
    while (!c.isFinished() && guard++ < 20) await it.pinch("DoneButton")
    print("[KolamTest] finished loops: " + describeLoops(c))

    expect(c.isFinished()).toBe(true)
    expect(c.getDoneLoopIndices().length).toBe(c.getLoopCount()) // every loop is white powder
    expect(c.getGlowingLoopIndices().length).toBe(0)
    expect(c.isDoneButtonVisible()).toBe(false) // Done hides after the last loop
    expect(c.isUndoButtonVisible()).toBe(true) // Undo stays

    // The whole line traces itself first...
    expect(c.getFinishPhase()).toBe("tracing")
    expect(c.isTracing()).toBe(true)
    expect(c.isSparkling()).toBe(false)

    // ...then the finished kolam sparkles.
    await sleep(3800)
    expect(c.getFinishPhase()).toBe("sparkling")
    expect(c.isSparkling()).toBe(true)
    expect(c.kolamAllLoopsPowderColored(0)).toBe(true) // after the trace every loop is white powder
    await sleep(1000)
    expect(c.isSparkling()).toBe(true) // keeps sparkling
  }
}

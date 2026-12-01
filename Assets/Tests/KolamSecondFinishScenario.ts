/** Done criterion 7: after the second kolam's last loop, it traces itself (~3 s) and then both kolams sparkle. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bringInSecondKolam, describeKolam, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamSecondFinishScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)
    await bringInSecondKolam(c)
    expect(c.kolamSparkling(0)).toBe(false) // the first kolam rests as powder while the second is drawn

    let guard = 0
    while (!c.kolamFinished(1) && guard++ < 12) await it.pinch("DoneButton")
    print("[KolamTest] second kolam finished: " + describeKolam(c, 1))
    expect(c.kolamFinished(1)).toBe(true)
    expect(c.kolamDoneIndices(1).length).toBe(c.kolamLoopCount(1))
    expect(c.isDoneButtonVisible()).toBe(false)

    // The second kolam traces itself first...
    expect(c.kolamFinishPhase(1)).toBe("tracing")
    expect(c.kolamTracing(1)).toBe(true)

    // ...then both kolams sparkle together.
    await sleep(3800)
    expect(c.kolamFinishPhase(1)).toBe("sparkling")
    expect(c.kolamSparkling(1)).toBe(true)
    expect(c.kolamSparkling(0)).toBe(true)
    expect(c.kolamAllLoopsPowderColored(1)).toBe(true) // after its trace every loop is white powder
    expect(c.kolamAllLoopsPowderColored(0)).toBe(true)
    await sleep(1000)
    expect(c.kolamSparkling(0) && c.kolamSparkling(1)).toBe(true)
    print("[KolamTest] both kolams sparkling")
  }
}

/** Done criterion 2: pinching Done turns the glowing loop white, and the next loop glows. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {describeLoops, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamDoneScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)

    const before = c.getCurrentLoopIndex()
    const doneBefore = c.getDoneCount()
    expect(before).toBeGreaterThan(-1)
    expect(before + 1).toBeLessThan(c.getLoopCount()) // there is a next loop to glow
    expect(c.getLoopState(before)).toBe("glowing")

    // The join pulse lasts ~1 s. Watch for it while the pinch runs, so a slow preview frame
    // rate (e.g. several previews running the suite at once) can't make us sample after it ends.
    let sawPulse = false
    let pinching = true
    const watch = (async () => {
      while (pinching) {
        if (c.isJoinPulsing()) sawPulse = true
        await sleep(16)
      }
    })()
    await it.pinch("DoneButton")
    pinching = false
    await watch
    print("[KolamTest] after Done: " + describeLoops(c) + " sawPulse=" + sawPulse)

    expect(c.getDoneCount()).toBe(doneBefore + 1)
    expect(c.getLoopState(before)).toBe("done") // white powder
    expect(c.isLoopVisible(before)).toBe(true) // stays on the floor
    expect(c.getLoopState(before + 1)).toBe("glowing")
    expect(c.isLoopVisible(before + 1)).toBe(true)
    expect(c.getGlowingLoopIndices().length).toBe(1) // only the next loop glows
    expect(sawPulse).toBe(true) // the join point pulsed (~1 s) on Done
    expect(c.isRuleTextVisible()).toBe(true) // rule text shows after each Done

    await sleep(1300)
    expect(c.isJoinPulsing()).toBe(false)
  }
}

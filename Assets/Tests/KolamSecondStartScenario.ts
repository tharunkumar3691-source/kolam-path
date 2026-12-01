/**
 * Done criterion 5: after the first kolam sparkles, a 4x4 grid appears to its left with its first loop
 * glowing (rule text above it, Done shown, buttons glided over), and pinching Done turns that loop white
 * and the next one glows.
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {bringInSecondKolam, describeKolam, KolamLeafInteractor, toRootLocal, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamSecondStartScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    const it = new KolamLeafInteractor()
    await sleep(500)
    expect(c.isSecondKolamShown()).toBe(false) // not there at the start
    const buttonsBefore = toRootLocal(c, c.getButtonsWorldPosition())

    await bringInSecondKolam(c)
    print("[KolamTest] second kolam shown: " + describeKolam(c, 1))

    // A valid 4x4 single-line kolam.
    expect(c.getActiveKolam()).toBe(1)
    expect(c.kolamDotsPerSide(1)).toBe(4)
    expect(c.kolamDotCount(1)).toBe(16)
    const r = c.kolamPatternReport(1)
    expect(r.valid).toBe(true)
    expect(r.componentCount).toBe(1)
    expect(r.dotsEncircled).toBe(16)

    // To the left of the first grid with a 30 cm gap, 15 cm spacing, same floor, near rows level.
    const d1 = c.kolamDotWorldPositions(0).map((p) => toRootLocal(c, p))
    const d2 = c.kolamDotWorldPositions(1).map((p) => toRootLocal(c, p))
    const minX1 = Math.min(...d1.map((p) => p.x))
    const maxX1 = Math.max(...d1.map((p) => p.x))
    const maxX2 = Math.max(...d2.map((p) => p.x))
    const minX2 = Math.min(...d2.map((p) => p.x))
    print("[KolamTest] gap between grids " + (minX1 - maxX2).toFixed(1) + " cm, second grid width " + (maxX2 - minX2).toFixed(1) + " cm")
    expect(Math.abs(minX1 - maxX2 - 30) < 0.5).toBe(true)
    expect(Math.abs(maxX2 - minX2 - 45) < 0.5).toBe(true) // 3 x 15 cm
    expect(Math.abs(d2[0].y - d1[0].y) < 0.1).toBe(true)
    expect(Math.abs(Math.max(...d2.map((p) => p.z)) - Math.max(...d1.map((p) => p.z))) < 0.5).toBe(true)

    // First kolam stays white powder; the second kolam's first loop glows; the UI moved over.
    expect(c.kolamDoneIndices(0).length).toBe(c.kolamLoopCount(0))
    expect(c.kolamGlowingIndices(1).join(",")).toBe("0")
    expect(c.kolamLoopVisible(1, 1)).toBe(false)
    expect(c.isRuleTextVisible()).toBe(true)
    expect(c.isDoneButtonVisible()).toBe(true)
    const b = toRootLocal(c, c.getButtonsWorldPosition())
    print("[KolamTest] buttons moved from x " + buttonsBefore.x.toFixed(1) + " to x " + b.x.toFixed(1))
    expect(Math.abs(b.y - buttonsBefore.y) < 0.5).toBe(true) // same height
    expect(Math.abs((b.x - maxX2) - (buttonsBefore.x - maxX1)) < 0.5).toBe(true) // same offset from the right edge
    const rt = toRootLocal(c, c.getRuleTextWorldPosition())
    expect(rt.x < minX1 && rt.x > minX2 - 1).toBe(true) // rule text above the second grid
    print("[KolamTest] rule text centre x " + rt.x.toFixed(1) + ", buttons centre x " + b.x.toFixed(1))
    expect(b.x - rt.x > 45).toBe(true) // shifted away from the buttons so it never covers the Done label

    // Pinch the real Done button at its new place.
    await it.pinch("DoneButton")
    print("[KolamTest] after Done: " + describeKolam(c, 1))
    expect(c.kolamLoopState(1, 0)).toBe("done")
    expect(c.kolamLoopState(1, 1)).toBe("glowing")
    expect(c.kolamGlowingIndices(1).length).toBe(1)
    expect(c.kolamDoneIndices(0).length).toBe(c.kolamLoopCount(0))
  }
}

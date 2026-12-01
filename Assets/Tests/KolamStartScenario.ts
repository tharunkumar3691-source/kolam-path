/** Done criterion 1: at start, 25 dots (5x5, 15 cm apart) on the floor in front of the user, and the first loop glows. */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {describeLoops, waitForKolam} from "./KolamLeafHelpers"

@component
export class KolamStartScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    await sleep(500)

    // The kolam itself is a real sikku line (validated in code before splitting).
    expect(c.isPatternValid(), "pattern must be one closed line around every dot").toBe(true)

    // 25 dots, 5 x 5, 15 cm apart.
    expect(c.getDotCount()).toBe(25)
    expect(c.getDotsPerSide()).toBe(5)
    const dots = c.getDotWorldPositions()
    expect(dots.length).toBe(25)
    let minNeighbour = 1e9
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) minNeighbour = Math.min(minNeighbour, dots[i].distance(dots[j]))
    }
    expect(minNeighbour).toBeCloseTo(15, 1)

    // On the floor in front of the user: one height, well below the head, ahead of the feet.
    const head = findSceneObjectByName("Camera Object").getTransform().getWorldPosition()
    const toLocal = findSceneObjectByName("KolamPath").getTransform().getInvertedWorldTransform()
    let nearest = 1e9
    for (const d of dots) {
      expect(Math.abs(d.y - dots[0].y)).toBeCloseTo(0, 1)
      expect(head.y - d.y).toBeGreaterThan(100)
      const local = toLocal.multiplyPoint(d)
      expect(local.z).toBeLessThan(0) // in front of the user's feet (user faces -Z)
      nearest = Math.min(nearest, -local.z)
    }
    expect(nearest).toBeCloseTo(30, 0) // nearest dot row ~30 cm in front of the feet

    // The first loop glows; nothing else glows or is done.
    print("[KolamTest] start loops: " + describeLoops(c))
    expect(c.getCurrentLoopIndex()).toBe(0)
    expect(c.getLoopState(0)).toBe("glowing")
    expect(c.isLoopVisible(0)).toBe(true)
    expect(c.getGlowingLoopIndices().length).toBe(1)
    expect(c.getDoneLoopIndices().length).toBe(0)
    for (let i = 1; i < c.getLoopCount(); i++) expect(c.isLoopVisible(i)).toBe(false)

    // Done and Undo are visible while drawing.
    expect(c.isDoneButtonVisible()).toBe(true)
    expect(c.isUndoButtonVisible()).toBe(true)
  }
}

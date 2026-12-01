/**
 * Reachability (extra, not a brief criterion): an IK avatar reaches for and pinches the Done
 * button the way a real user would. Runs last; if the kolam is already finished it first
 * pinches Undo (scripted) so Done is visible again. The IK trigger is bounded to 30 s so a
 * non-converging reach is reported as a failure instead of hanging the suite.
 * Uses bridgeLeafIkToSik4(): without it, LEAF's IK finger never registers a Direct hover on
 * SIK 4.0 (verified with a probe button 35 cm in front of the chest), whatever the layout.
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {bridgeLeafIkToSik4, KolamLeafInteractor, waitForKolam} from "./KolamLeafHelpers"

const IK_TIMEOUT_MS = 30000

@component
export class KolamReachScenario extends Scenario {
  async run(): Promise<void> {
    const c = await waitForKolam()
    if (c.isFinished()) await new KolamLeafInteractor().pinch("UndoButton")
    expect(c.isDoneButtonVisible()).toBe(true)

    // Built inside run() so LEAF can await the IK hand rig load; wait for the avatar rig itself
    // rather than a fixed delay.
    const ik = createIKInteractor()
    await ik.ready
    // SIK 4.0 caches its fingertip getters, so LEAF's IK patch needs this bridge (see helper).
    const unbridge = bridgeLeafIkToSik4()
    const before = c.getDoneCount()
    const done = findInteractableByName("DoneButton", undefined, true)
    if (!done) throw new Error("DoneButton interactable not found")

    let timedOut = false
    try {
      await Promise.race([
        ik.trigger(done),
        sleep(IK_TIMEOUT_MS).then(() => {
          timedOut = true
        }),
      ])
    } finally {
      unbridge()
    }
    if (timedOut) throw new Error("IK reach to DoneButton did not complete within " + IK_TIMEOUT_MS / 1000 + " s")
    await sleep(500)
    expect(c.getDoneCount()).toBe(before + 1)
  }
}

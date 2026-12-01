/**
 * Shared helpers for the Kolam Path LEAF scenarios: find the controller, pinch the
 * real UIKit buttons through SIK (DefaultLeafInteractor), and describe loop state.
 */
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {KolamController} from "../Scripts/KolamController"
import {IK} from "InteractionKit.lspkg/IK"
import {InteractorInputType} from "InteractionKit.lspkg/Core/Interactor/Interactor"

function lookup(): KolamController | null {
  const root = findSceneObjectByName("KolamPath")
  if (!root) return null
  return root.getComponent(KolamController.getTypeName()) as KolamController
}

export async function waitForKolam(): Promise<KolamController> {
  for (let i = 0; i < 50; i++) {
    const c = lookup()
    if (c && c.isReady()) return c
    await sleep(100)
  }
  throw new Error("KolamController on KolamPath not found or not ready")
}

export class KolamLeafInteractor extends DefaultLeafInteractor {
  /** Pinch a UIKit button by its SceneObject name (e.g. "DoneButton", "UndoButton"). */
  async pinch(buttonName: string): Promise<void> {
    const target = findInteractableByName(buttonName, undefined, true)
    if (!target) throw new Error("Interactable " + buttonName + " not found or not enabled")
    await this.trigger(target)
    await sleep(300)
  }
}

/**
 * LEAF ↔ SIK 4.0 bridge for IK reaches. LEAF's IK hand overrides the right/left hand
 * PhysicalInteractionProvider's getPokeStartPoint/getPokeEndPoint so SIK's fingertip spherecast
 * follows the IK finger. SIK 4.0 binds those getters into a per-frame cache in the provider's
 * constructor (cachedGetPokeStartPoint/cachedGetPokeEndPoint) and only ever calls the cached
 * copies, so LEAF's overrides are never used and Direct hover (which needs "nearby" AND
 * "fingertip touching") can't happen. Re-point the cached getters at the current methods so
 * LEAF's overrides take effect. Call after the IK interactor is ready; call the returned
 * function to restore SIK's originals.
 */
export function bridgeLeafIkToSik4(): () => void {
  const restores: (() => void)[] = []
  for (const type of [InteractorInputType.LeftHand, InteractorInputType.RightHand]) {
    const interactors = (IK.InteractionManager as any).getInteractorsByType(type) as any[]
    const prov: any = interactors.length > 0 ? interactors[0].physicalInteractionProvider : undefined
    if (!prov || typeof prov.cachedGetPokeEndPoint !== "function") continue
    const origStart = prov.cachedGetPokeStartPoint
    const origEnd = prov.cachedGetPokeEndPoint
    prov.cachedGetPokeStartPoint = () => prov.getPokeStartPoint()
    prov.cachedGetPokeEndPoint = () => prov.getPokeEndPoint()
    restores.push(() => {
      prov.cachedGetPokeStartPoint = origStart
      prov.cachedGetPokeEndPoint = origEnd
    })
  }
  return () => restores.forEach((r) => r())
}

export function describeLoops(c: KolamController): string {
  const s: string[] = []
  for (let i = 0; i < c.getLoopCount(); i++) s.push(i + ":" + c.getLoopState(i) + (c.isLoopVisible(i) ? "" : "(off)"))
  return s.join(" ")
}

/** Loop states of kolam k (0 first, 1 second), e.g. 0:done 1:glowing 2:hidden(off). */
export function describeKolam(c: KolamController, k: number): string {
  const s: string[] = []
  for (let i = 0; i < c.kolamLoopCount(k); i++) s.push(i + ":" + c.kolamLoopState(k, i) + (c.kolamLoopVisible(k, i) ? "" : "(off)"))
  return s.join(" ")
}

/** A world point in KolamPath root space (x = the user's right, z = toward the user, y = up from the floor). */
export function toRootLocal(c: KolamController, p: vec3): vec3 {
  return c.getSceneObject().getTransform().getInvertedWorldTransform().multiplyPoint(p)
}

/**
 * Setup for the revision-2 scenarios: finish the first kolam (calling the controller's done(),
 * which is what the Done button calls; pinching that button is covered by kolam-2 and kolam-4),
 * then wait for its trace + sparkle, the ~3 s pause, the second grid's fade-in and the button glide.
 */
export async function bringInSecondKolam(c: KolamController): Promise<void> {
  let guard = 0
  while (!c.isFinished() && guard++ < 20) {
    c.done()
    await sleep(150)
  }
  for (let i = 0; i < 150 && !(c.isSecondKolamShown() && !c.isGlidingButtons()); i++) await sleep(100)
  await sleep(300)
  if (!c.isSecondKolamShown()) throw new Error("second kolam did not appear within 15 s of finishing the first")
}

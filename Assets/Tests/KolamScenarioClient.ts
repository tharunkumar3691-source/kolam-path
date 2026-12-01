/**
 * KolamScenarioClient — auto-runs the Kolam LEAF scenarios in preview (LEAF's documented
 * local auto-run pattern) and prints one [LEAF_RESULT] line per scenario plus a
 * [LEAF_SUMMARY]. Runs in one Lens session, so the order matters: start -> done -> undo -> finish ->
 * reach (each scenario asserts deltas; reach runs last and re-opens Done via Undo).
 * Leave the "KolamScenarioRunner" SceneObject DISABLED for demos; enable it to re-run.
 */
import {DefaultScenarioManager} from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"

const ORDER = [
  "kolam-1-start-grid-and-first-loop",
  "kolam-2-done-advances-loop",
  "kolam-3-undo-reverts-loop",
  "kolam-4-finish-sparkles",
  "kolam-reach-done-button-ik",
]

@component
export class KolamScenarioClient extends BaseScriptComponent {
  @input
  @hint("Seconds to wait after the Lens starts before running scenarios")
  startDelaySeconds: number = 2.5

  @input
  @hint("Comma-separated scenario ids to run (in suite order). Empty = the full suite.")
  onlyScenarios: string = ""

  onAwake(): void {
    this.runAll()
      .then((s) => print("[LEAF_SUMMARY] " + s))
      .catch((e) => print("[LEAF_SUMMARY] runner error: " + e))
  }

  private async runAll(): Promise<string> {
    await sleep(this.startDelaySeconds * 1000)
    const manager = DefaultScenarioManager.getInstance()
    const registered = manager.listScenarioIds()
    print("[LEAF_INFO] registered scenarios: " + registered.join(", "))
    let passed = 0
    let ran = 0
    const only = this.onlyScenarios.split(",").map((s) => s.trim()).filter((s) => s.length > 0)
    const order = only.length > 0 ? only : ORDER
    for (const id of order) {
      if (registered.indexOf(id) < 0) {
        print("[LEAF_RESULT] " + id + " MISSING (not registered)")
        continue
      }
      ran++
      try {
        await manager.startScenario(id)
        passed++
        print("[LEAF_RESULT] " + id + " PASS")
      } catch (e) {
        print("[LEAF_RESULT] " + id + " FAIL: " + e)
      }
      await sleep(800)
    }
    return passed + "/" + ran + " passed"
  }
}

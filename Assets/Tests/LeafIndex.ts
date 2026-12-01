import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {KolamStartScenario} from "./KolamStartScenario"
import {KolamDoneScenario} from "./KolamDoneScenario"
import {KolamUndoScenario} from "./KolamUndoScenario"
import {KolamFinishScenario} from "./KolamFinishScenario"
import {KolamReachScenario} from "./KolamReachScenario"
import {KolamSecondStartScenario} from "./KolamSecondStartScenario"
import {KolamSecondUndoScenario} from "./KolamSecondUndoScenario"
import {KolamSecondFinishScenario} from "./KolamSecondFinishScenario"
@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "kolam-1-start-grid-and-first-loop", typename: KolamStartScenario.getTypeName()},
    {id: "kolam-2-done-advances-loop", typename: KolamDoneScenario.getTypeName()},
    {id: "kolam-3-undo-reverts-loop", typename: KolamUndoScenario.getTypeName()},
    {id: "kolam-4-finish-sparkles", typename: KolamFinishScenario.getTypeName()},
    {id: "kolam-reach-done-button-ik", typename: KolamReachScenario.getTypeName()},
    {id: "kolam-5-second-kolam-appears", typename: KolamSecondStartScenario.getTypeName()},
    {id: "kolam-6-second-undo-keeps-first", typename: KolamSecondUndoScenario.getTypeName()},
    {id: "kolam-7-both-kolams-sparkle", typename: KolamSecondFinishScenario.getTypeName()},
  ]
}

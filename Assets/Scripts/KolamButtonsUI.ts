/**
 * KolamButtonsUI — the Done / Undo stand-in controls (UIKit), a passive view.
 *
 * Owns: two floating UIKit Buttons laid out by a FlexLayout row — UndoButton (8x8 cm) and the
 *   big DoneButton (12x12 cm). Pinching Done is the preview stand-in for "I drew this loop"
 *   (real powder sensing is out of scope). Buttons highlight on hover (UIKit default states).
 * API (Main -> UI): setDoneVisible(b), setUndoEnabled(b), isDoneVisible(), isUndoEnabled(),
 *   pressDone()/pressUndo() (same code path as a pinch; for tests).
 * Events (UI -> Main): onDone, onUndo.
 * Must not: hold drawing progress or decide anything — KolamController owns state.
 */
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"

const CONTENT_Z_OFFSET = 0.08

@component
export class KolamButtonsUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">KolamButtonsUI – Done / Undo stand-in buttons</span>')
  @ui.separator
  @ui.label('<span style="color: #60A5FA;">References</span>')
  @ui.group_start("References")
  @input
  @hint("Icon on the Done button (Material Symbol 'check')")
  doneIcon!: Texture

  @input
  @hint("Icon on the Undo button (Material Symbol 'undo')")
  undoIcon!: Texture
  @ui.group_end
  @ui.separator
  @ui.label('<span style="color: #60A5FA;">Settings</span>')
  @ui.group_start("Settings")
  @input
  @hint("Done button edge length in cm (brief: about 12 x 12 cm)")
  @widget(new SliderWidget(6, 20, 0.5))
  doneSizeCm: number = 12

  @input
  @hint("Undo button edge length in cm (brief: about 8 x 8 cm)")
  @widget(new SliderWidget(4, 16, 0.5))
  undoSizeCm: number = 8

  @input
  @hint("Gap between Undo and Done in cm")
  @widget(new SliderWidget(0, 10, 0.5))
  gapCm: number = 2

  @input
  @hint("Label on the big Done button")
  doneLabel: string = "Done"

  @input
  @hint("Label on the Undo button")
  undoLabel: string = "Undo"

  @input
  @hint("UIKit button style for Done (Primary stands out most)")
  @widget(new ComboBoxWidget([new ComboBoxItem("Primary", "Primary"), new ComboBoxItem("Prism", "Prism"), new ComboBoxItem("Secondary", "Secondary")]))
  doneStyle: string = "Primary"
  @ui.group_end

  private doneObj!: SceneObject
  private undoObj!: SceneObject
  private doneButton!: Button
  private undoButton!: Button
  private doneVisible = true
  private undoEnabled = false

  private _onDone = new Event<void>()
  private _onUndo = new Event<void>()
  get onDone(): PublicApi<void> {
    return this._onDone.publicApi()
  }
  get onUndo(): PublicApi<void> {
    return this._onUndo.publicApi()
  }

  onAwake(): void {
    this.sceneObject.createComponent("Component.Canvas")

    const content = global.scene.createSceneObject("Content")
    content.setParent(this.sceneObject)
    content.getTransform().setLocalPosition(new vec3(0, 0, 0.6))

    const rowW = this.undoSizeCm + this.gapCm + this.doneSizeCm
    const flex = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
    flex.autoDiscoverItemsOnStart = false // items are registered explicitly via addItems below
    flex.width = rowW
    flex.height = this.doneSizeCm
    flex.direction = FlexDirection.Row
    flex.alignItems = FlexAlign.Center
    flex.justifyContent = FlexJustify.Center
    flex.columnGap = this.gapCm

    // Undo first (left, closer to the grid), Done on the right.
    this.undoObj = this.addSquareButton(content, flex, "UndoButton", this.undoSizeCm, "Secondary", this.undoIcon, this.undoLabel, () => this.pressUndo())
    this.undoButton = this.undoObj.getComponent(Button.getTypeName()) as Button
    this.doneObj = this.addSquareButton(content, flex, "DoneButton", this.doneSizeCm, this.doneStyle, this.doneIcon, this.doneLabel, () => this.pressDone())
    this.doneButton = this.doneObj.getComponent(Button.getTypeName()) as Button

    this.undoButton.onInitialized.add(() => this.applyUndoEnabled())
  }

  // ── Public API ────────────────────────────────────────────────────
  setDoneVisible(visible: boolean): void {
    this.doneVisible = visible
    if (this.doneObj) this.doneObj.enabled = visible
  }

  isDoneVisible(): boolean {
    return this.doneVisible && !!this.doneObj && this.doneObj.isEnabledInHierarchy
  }

  setUndoEnabled(enabled: boolean): void {
    this.undoEnabled = enabled
    this.applyUndoEnabled()
  }

  isUndoEnabled(): boolean {
    return this.undoEnabled
  }

  isUndoVisible(): boolean {
    return !!this.undoObj && this.undoObj.isEnabledInHierarchy
  }

  getDoneButtonObject(): SceneObject {
    return this.doneObj
  }

  getUndoButtonObject(): SceneObject {
    return this.undoObj
  }

  /** Same path as pinching Done (ignored while Done is hidden). */
  pressDone(): void {
    if (!this.doneVisible) return
    this._onDone.invoke()
  }

  /** Same path as pinching Undo. The controller decides whether there is anything to undo. */
  pressUndo(): void {
    this._onUndo.invoke()
  }

  // ── Helpers ───────────────────────────────────────────────────────
  private applyUndoEnabled(): void {
    if (this.undoButton && this.undoButton.initialized) this.undoButton.inactive = !this.undoEnabled
  }

  private addSquareButton(parent: SceneObject, flex: FlexLayout, name: string, sizeCm: number, style: string, icon: Texture, label: string, onClick: () => void): SceneObject {
    const so = global.scene.createSceneObject(name)
    so.setParent(parent)
    const btn = so.createComponent(Button.getTypeName()) as Button
    btn.setVariant({shape: "Rectangle", style: style})
    btn.size = new vec3(sizeCm, sizeCm, 1) // before init

    // Icon over label — the ElementContent is the button face's sole child (no row siblings).
    const faceObj = global.scene.createSceneObject(name + "Face")
    faceObj.setParent(so)
    faceObj.getTransform().setLocalPosition(new vec3(0, 0, CONTENT_Z_OFFSET))
    const ec = faceObj.createComponent(ElementContent.getTypeName()) as ElementContent
    ec.iconLayout = "top"
    if (icon) ec.leadingIcon = icon
    ec.leadingIconSize = sizeCm * 0.45
    ec.text = label
    ec.textSize = Math.max(39, sizeCm * 5.2)
    ec.sizeOverride = new vec2(sizeCm - 0.6, sizeCm - 0.6)

    const item = so.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = sizeCm
    item.overrideHeight = sizeCm
    flex.addItems([item])

    btn.onTriggerUp.add(() => onClick())
    return so
  }
}

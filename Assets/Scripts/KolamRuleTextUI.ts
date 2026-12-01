/**
 * KolamRuleTextUI — the floating rule text "One line, never lifted" (a passive view).
 *
 * Owns: one light text label laid out by a FlexLayout, plus its own fade timing (view state).
 *   Shows at the start and for a few seconds after each Done, then fades (brief defaults).
 * API (Main -> UI): flash(holdSeconds), hide(), isVisible(), getOpacity().
 * Must not: know about loops or drawing progress — KolamController tells it when to flash.
 */
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexAlign, FlexAlignSelf, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"

/** Text.size is the em-square height in units where 43.886 = 1 cm; cap height is ~0.7 em. */
const SIZE_PER_EM_CM = 43.886
const CAP_HEIGHT_PER_EM = 0.7

@component
export class KolamRuleTextUI extends BaseScriptComponent {
  @ui.label('<span style="color: #60A5FA;">KolamRuleTextUI – the sikku rule, floating above the grid</span>')
  @ui.separator
  @ui.label('<span style="color: #60A5FA;">Settings</span>')
  @ui.group_start("Settings")
  @input
  @hint("The rule shown above the far edge of the grid")
  ruleText: string = "One line, never lifted"

  @input
  @hint("Approximate letter height in cm (brief: about 4 cm)")
  @widget(new SliderWidget(1, 10, 0.5))
  letterHeightCm: number = 4

  @input("vec4", "{0.92, 0.97, 1.0, 1.0}")
  @hint("Text colour — keep it light; the display is additive, so dark text disappears")
  @widget(new ColorWidget())
  textColor: vec4 = new vec4(0.92, 0.97, 1.0, 1.0)

  @input
  @hint("Seconds the fade-out takes")
  @widget(new SliderWidget(0.1, 3, 0.1))
  fadeSeconds: number = 1.0
  @ui.group_end

  private text!: Text
  private opacity = 0
  private holdRemaining = 0
  private fading = false

  onAwake(): void {
    this.sceneObject.createComponent("Component.Canvas")

    const content = global.scene.createSceneObject("Content")
    content.setParent(this.sceneObject)
    content.getTransform().setLocalPosition(new vec3(0, 0, 0.6))

    const emCm = this.letterHeightCm / CAP_HEIGHT_PER_EM
    const widthCm = Math.max(10, this.ruleText.length * emCm * 0.55)
    const flex = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
    flex.autoDiscoverItemsOnStart = false // items are registered explicitly via addItems below
    flex.width = widthCm
    flex.height = emCm * 1.4
    flex.direction = FlexDirection.Column
    flex.alignItems = FlexAlign.Stretch
    flex.justifyContent = FlexJustify.Center

    const so = global.scene.createSceneObject("RuleText")
    so.setParent(content)
    this.text = so.createComponent("Component.Text") as Text
    this.text.text = this.ruleText
    this.text.depthTest = true
    this.text.size = emCm * SIZE_PER_EM_CM
    ;(this.text as Text & {weight?: number}).weight = 600
    this.text.horizontalAlignment = HorizontalAlignment.Center
    this.text.verticalAlignment = VerticalAlignment.Center
    this.text.horizontalOverflow = HorizontalOverflow.Overflow
    this.text.verticalOverflow = VerticalOverflow.Overflow
    this.text.layoutRect = Rect.create(-0.5, 0.5, -0.5, 0.5)
    const item = so.createComponent(FlexItem.getTypeName()) as FlexItem
    item.alignSelf = FlexAlignSelf.Stretch
    item.overrideHeight = emCm * 1.2
    flex.addItems([item])

    this.applyOpacity(0)
    this.createEvent("UpdateEvent").bind(() => this.tick(getDeltaTime()))
  }

  // ── Public API ────────────────────────────────────────────────────
  /** Show at full strength for `holdSeconds`, then fade out. */
  flash(holdSeconds: number): void {
    this.holdRemaining = Math.max(0, holdSeconds)
    this.fading = false
    this.applyOpacity(1)
  }

  hide(): void {
    this.holdRemaining = 0
    this.fading = false
    this.applyOpacity(0)
  }

  isVisible(): boolean {
    return this.opacity > 0.01
  }

  getOpacity(): number {
    return this.opacity
  }

  getText(): string {
    return this.text ? this.text.text : this.ruleText
  }

  // ── Internals ─────────────────────────────────────────────────────
  private tick(dt: number): void {
    if (this.opacity <= 0) return
    if (this.holdRemaining > 0) {
      this.holdRemaining -= dt
      if (this.holdRemaining <= 0) this.fading = true
      return
    }
    if (this.fading) {
      const next = this.opacity - dt / Math.max(0.05, this.fadeSeconds)
      this.applyOpacity(next <= 0 ? 0 : next)
      if (next <= 0) this.fading = false
    }
  }

  private applyOpacity(a: number): void {
    this.opacity = a
    if (!this.text) return
    const c = this.textColor
    // Additive display: scaling RGB toward black fades it out just like alpha.
    this.text.textFill.color = new vec4(c.x * a, c.y * a, c.z * a, c.w * a)
    this.text.enabled = a > 0.001
  }
}

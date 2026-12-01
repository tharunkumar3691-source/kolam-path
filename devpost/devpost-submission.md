# Devpost submission draft: Kolam Path

Copy each part into the Devpost form. Lines marked **YOUR CALL** ask for your own opinion or a personal fact, so choose those yourself. Everything else is based on what actually happened in this build; edit anything that doesn't sound like you.

---

## Project page

**Name:** Kolam Path

**Tagline (short):** Learn the sikku kolam (floor art) on your real floor: one glowing loop at a time, one line, never lifted.

**Built with (tags):** lens-studio, specs, spectacles-interaction-kit, ui-kit, leaf, clad, claude-code, typescript

### Inspiration
Every morning across South India, a kolam (floor art) is drawn at the doorstep in rangoli powder. The hardest kind, the sikku kolam, follows one rule: a single line loops around every dot of a grid and never lifts off the floor. A picture shows only the finished pattern, not how the line travels, so most people learn it by watching someone else draw it. On a phone, one hand holds the screen and your eyes jump between the screen and the floor, while both hands are needed for the powder.

### What it does
Kolam Path puts the dot grid on your real floor, at real size with dots 15 cm apart, and lights up only the next loop to draw.
- You draw the glowing loop with powder, then pinch **Done**. The loop turns to white powder, the point where it joins the next loop pulses, and the rule "One line, never lifted" appears.
- **Undo** takes back the last loop.
- When the floor art is finished, the Lens traces the whole line once from start to end, so you see it really was one unbroken line. Then it sparkles.
- A session teaches two floor arts: a 5x5 sikku kolam split into 8 loops, then a different 4x4 one in 6 loops, to the left of the first. Done and Undo glide over to the second grid. Undo on the second floor art never touches the first, and at the end both sparkle together.

**Who it's for:** anyone who wants to learn kolam but has no one to watch: people who moved away from home, kids, and beginners who only know simple dot patterns.

**Why glasses:** the guide is drawn exactly where the powder goes, and both hands stay free. It teaches the rule rather than a picture to copy: each new loop starts exactly where the last one ended.

### How we built it
- **Planning:** the Devpost Learn skill pack's plan-lens skill interviewed me and wrote the design brief (`devpost/design-brief.md`), covering the one spatial moment, why it belongs on glasses, where everything sits in centimetres, and the done criteria. After watching the first demo, I added "Revision 2: a second kolam" to the brief.
- **Build:** Claude Code, with the CLAD plugin, built the Lens in Lens Studio 5.25 through the Lens Studio MCP: scripts, scene, materials and preview checks. The sikku patterns are generated as "mirror curves" on the dot grid and validated at startup: one closed line, every dot encircled, no dot crossed.
- **Interaction:** Spectacles Interaction Kit and UI Kit provide the pinchable Done and Undo buttons.
- **Testing:** 8 LEAF scenarios run in the Lens Studio preview, and all 8 pass: the start grid, Done, Undo, finish and sparkle, a simulated hand reaching Done, the second grid appearing, Undo on the second grid leaving the first untouched, and both floor arts sparkling.

### Challenges we ran into
- Getting signed in to Lens Studio so CLAD could work.
- An 8 GB PC: Lens Studio closed when memory ran low, and a second Lens Studio instance starved the preview, so simulated pinches timed out.
- Recording a clean real-time take. The simulated hand sometimes pressed a button twice, or brushed the neighbouring button, so we added a 0.8 s guard after Undo. Fitting two side-by-side grids into a preview room without overlapping walls or furniture took several attempts.
- A conflict between LEAF and SIK 4.0 in the reach test, fixed with a test helper.

### Accomplishments that we're proud of
- Both kolam patterns are real sikku kolams, checked by code at startup rather than drawn by hand.
- The finish trace makes the rule visible: you watch one line travel around every dot.
- Eight automated LEAF tests cover every done criterion in the brief.

### What we learned
**YOUR CALL:** rewrite these in your own words.
- Designing for glasses starts with where your eyes and hands are during the task, not with screens.
- The display is additive, so black is invisible and the guide has to be light and glowing.
- Planning with exact sizes and positions in centimetres made the AI build far more predictable.
- A demo in the preview needs real-time, honest footage, which takes more iterations than building the feature.

### What's next for Kolam Path
- Use the Specs camera to see the real powder line and advance automatically, replacing the Done button.
- More kolam designs and grid sizes, and a free-practice mode.
- Testing comfort on real Specs while looking down at the floor for several minutes.

---

## Submission form answers

**Submitter Type:** Individual

**Submitter Country of Residence:** India. **YOUR CALL:** check that this is right.

**Organization name:** leave blank.

**Age of majority / Eligible jurisdiction / Not a Sponsor or Devpost employee:** **YOUR CALL.** Tick these only if they are true for you. India is not on the excluded list.

**Code repository URL:** https://github.com/tharunkumar3691-source/kolam-path

**How your project meets the main technology requirement:**
> - **Devpost Learn skill pack (plan-lens skill):** it interviewed me and wrote the planning document, `devpost/design-brief.md` (status: approved). The brief covers the spatial moment, why the idea belongs on glasses, the layout in centimetres, the done criteria, and a later "Revision 2" for the second kolam. It is in the `devpost/` folder at the repo root.
> - **CLAD:** the Lens Studio agent plugin, used in Claude Code, which built the whole Lens in Lens Studio 5.25 through the **Lens Studio MCP**: TypeScript scripts in `Assets/Scripts` (pattern generator and validator, geometry, state, controller, second board, buttons, rule text, effects, audio), the scene, and preview checks.
> - **Spectacles Interaction Kit and UI Kit:** the pinchable Done and Undo buttons.
> - **LEAF:** 8 test scenarios, one per done criterion plus a reach test, run in the Lens Studio preview. All 8 pass.
> - **Lens Studio preview:** the demo video is a real-time screen recording of the Lens running there. No Specs device was used.

**Social post link:** optional, leave blank unless you post one.

**Ability to build a Lens for SPECS today:** **YOUR CALL.**

**Confidence deciding what makes a good AR experience for glasses:** **YOUR CALL.**

**Building an AR app feels:** **YOUR CALL.**

**Most frustrating step:** **YOUR CALL.** The record suggests **"Recording the demo video"**: it took seven takes and a day of retakes. **"Setting up Lens Studio"** would also fit, because of the sign-in blocker.

**Did the cost of AI affect what you did?** "I hit a usage limit during the build". This is factual: the usage limit was hit on Nov 27 and the work paused until it reset.

**Where did you get stuck, or nearly quit?**
> 1. **Sign-in (setup).** CLAD could not start because Lens Studio reported not_signed_in. I'm in India and could not register a SPECS Accounts login, so I signed in with Snapchat. After every Lens Studio restart, I had to approve the plugin trust dialog and sign in again before CLAD could connect.
> 2. **Memory (testing and recording).** On an 8 GB PC, Lens Studio closed several times when memory ran low. Opening a project with Ctrl+O, or launching Lens Studio again while it was running, spawned a second Lens Studio instance, which starved the preview: simulated pinches timed out ("pinch DoneButton no response after 3503 ms") and a recorded take fell out of sync.
> 3. **Preview input (recording).** Mouse clicks in Interactive Preview could not press the Done button from a standing pose 1.5 m back, so the agent drove real SIK pinches instead. The simulated hand sometimes registered one pinch twice, or brushed the neighbouring Undo button. Making a visible SIK hand render in the preview failed after about 45 minutes, and we gave up.
> 4. **LEAF and SIK 4.0.** The reach (IK) test failed because of a conflict between LEAF and SIK 4.0, not because of the layout. A helper in `Assets/Tests/KolamLeafHelpers.ts` works around it.
> 5. **Agent session.** After a Lens Studio restart, the agent watched the old log file and missed a compile error (TS1205: Re-exporting a type when 'isolatedModules' is enabled requires using 'export type'). The session also dropped once with "API Error: Connection lost mid-response".

**What would you tell another developer about building for SPECS?** (optional)
> Plan where the user's eyes and hands are before anything else, and write exact sizes in centimetres into the brief. Keep content light, because black is invisible on the additive display. Budget real time for a clean real-time demo recording, and close everything else on a low-memory machine.

**If Snap could fix one thing in CLAD or Lens Studio:**
> Reliable, scriptable input for recording demos in the preview: a simulated pinch that lands exactly once on the named button, plus a way to play a camera path in real time. Getting one clean continuous take of the Lens took seven attempts, because simulated pinches timed out, double-fired or brushed the next button. Keeping the sign-in and plugin trust across restarts would be a close second.

**How likely are you to use SPECS and Lens Studio again?** **YOUR CALL.**

**Can we quote your answer above?** **YOUR CALL.**

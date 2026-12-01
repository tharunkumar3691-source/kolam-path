---
status: approved
---

# Design brief: Kolam Path

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
I'm standing just behind a 5x5 grid of dots on the floor at my doorstep, looking down, with my hands free for the kolam powder. The next loop of a sikku kolam glows on the floor. I draw it, pinch Done, the loop turns to white powder, and the next loop glows, until the finished kolam sparkles.

## Why it belongs on glasses
- Uses: draws in the world (the guide sits on the real floor at real size), leaves your body free (both hands stay free for the powder).
- Why it's better than the phone or laptop version: on a phone, one hand holds the phone and your eyes go back and forth between a screen and the floor. Here, the next loop is drawn right where the powder goes.
- What it teaches beyond copying: the sikku rule. A sikku kolam is one single line that loops around every dot and never lifts off the floor. The Lens shows each new loop joining the last one into one unbroken line.

## Product or overlay
- Type: product. The guided kolam is a trainer drawn onto the floor.
- What the real version would sense: the powder line the user has actually drawn on the floor (camera vision).
- Stand-in for the preview: a big **Done** button. Pinching Done means "I drew this loop." The loop then turns to white powder in the Lens. No real powder is sensed. Keep the Done button obvious in the scene.

## Where things live
- Where the user is looking during the main task: down at the floor, at the grid just in front of their feet.
- Dot grid: flat on the floor, 5x5 dots, 15 cm apart (about 60 cm square, about 75 cm with the outer loops). Starts about 30 cm in front of the user's feet (default). Dots are white, about 2 cm across (default). It appears at a fixed spot on the floor in front of the user's starting position, with no tap-to-place (default).
- Kolam line: one sikku kolam on the 5x5 grid, split into about 8 loops in drawing order (default). Each loop ends where the next begins. Line about 1.5 cm wide on the floor (default). The current loop glows cyan, and finished loops look like white powder.
- Done button: big, about 12 x 12 cm (default), floating about 115 cm above the floor (raised from 90 cm after the first build so a standing user can reach it), about 20 cm to the right of the grid's right edge (default), and about 15 cm closer to the user than the first build (so it is within comfortable arm's reach), tilted toward the user.
- Undo button: next to Done, slightly smaller, about 8 x 8 cm (default).
- Rule text "One line, never lifted": light text about 4 cm tall, floating just above the far edge of the grid and tilted toward the user (default).

## Hands and input
- Done: pinch the big Done button. The glowing loop turns to white powder, the point where it joins the next loop pulses, and the next loop glows.
- Undo: pinch the Undo button. The last white loop goes back to glowing, and the loop after it stops glowing. Undo does nothing before the first loop is finished.
- Targets are big and highlight when aimed at.
- Voice: none.

## When things show
- Dots: always.
- Glowing loop: only the next loop to draw glows. It hides (turns white) when Done is pinched.
- White loops: stay once drawn, until undone.
- Join point: pulses for about 1 s when a loop is finished (default).
- Rule text: shows at the start and for about 3 s after each Done, then fades (default).
- Done and Undo buttons: visible while drawing. After the last loop, Done hides and Undo stays (default).
- Finish: the whole single line traces itself once from start to finish (about 3 s, default), then the finished kolam sparkles.
- Sound: a soft chime from the grid on each Done and a bigger chime on finish (default).
- If something needs attention out of view: none. The grid and buttons stay in view while looking down.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. When the preview starts, 25 dots (5x5, 15 cm apart) show on the floor in front of the user, and the first loop glows.
2. Pinching Done turns the glowing loop white, and the next loop glows.
3. Pinching Undo turns the last white loop back to glowing, and the loop after it stops glowing.
4. After the last loop, the finished kolam sparkles.

## Revision 2: a second kolam (after the first demo)
Added after watching the first demo video. In the learner's words: "In total demo we should draw 2 muggus."
- What: after the first kolam is finished, a second, different sikku kolam ("muggu") appears, so one session draws two kolams. The sikku rule is the same: one line, never lifted.
- Second grid: 4x4 dots, 15 cm apart (default), flat on the floor to the left of the first grid, with a 30 cm gap between the two grids (default), at the same distance from the feet. Its pattern is a different single closed line that goes around all 16 dots and never passes through a dot, split into about 6 loops (default). If no 4x4 single-line pattern exists, use a clearly different 5x5 one.
- When it starts: after the first kolam has traced itself and sparkled, wait about 3 s (default). Then the second grid's dots fade in, its first loop glows, and "One line, never lifted" shows above it. The first kolam stays as white powder.
- Buttons: Done and Undo glide over to the second grid, keeping the same height and the same offset from its right edge (default). Done shows again.
- Undo on the second kolam only takes back the second kolam's loops. It never undoes the first kolam.
- Finish: after the second kolam's last loop, it traces itself once (about 3 s), then both kolams sparkle together.

Done criteria for revision 2:
5. After the first kolam sparkles, a 4x4 grid appears to its left with its first loop glowing, and pinching Done turns that loop white and the next one glows.
6. Pinching Undo on the second kolam turns its last white loop back to glowing and leaves the first kolam untouched.
7. After the second kolam's last loop, it traces itself and both kolams sparkle.

## Out of scope
- Sensing real powder or real lines with the camera.
- More than the two kolams above, or letting the user pick a design or grid size.
- Free drawing or scoring the user's drawing.
- Saving progress between sessions.
- Sharing with another person.
- Voice commands.

## Risks and open questions
- Innovation: a Quest app (Rekha) already lets people trace kolam and rangoli on the floor. Kolam Path's difference is teaching the sikku rule (one unbroken line around every dot). Judges will score on whether that comes through.
- The kolam pattern must be a real sikku kolam: one closed line that goes around every dot of the 5x5 grid and never passes through a dot. One way to make it is as a "mirror curve" on the dot grid. Check it before splitting it into loops.
- Real powder sensing is faked with the Done button. Whether the Lens could see real powder lines is feel unproven.
- Looking down at the floor for several minutes, and pinching while holding a powder bowl, can only be judged on real glasses.
- The preview's floor is simulated. How the grid sits on a real doorstep is untested.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources

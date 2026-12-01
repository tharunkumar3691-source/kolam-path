---
status: approved
---

# Design brief: Body Double

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
I'm sitting at my desk with someone working across from me. They quietly work on a laptop, sometimes glancing up. When my 25-minute session ends, there's a soft chime and they look up and smile.

## Why it belongs on glasses
- Uses: draws in the world; leaves your body free (eyes and hands stay on your real work)
- Why it's better than the phone or laptop version: a body-double video on a laptop takes over the screen you're trying to work on and lives in a flat window. On glasses, a life-size person shares your actual desk about a meter away, and your screen stays free for the work.

## Product or overlay
- Type: product. The virtual body double is the experience.
- What the real version would sense: nothing beyond placing the companion across the user's real desk.
- Stand-in for the preview: a virtual desk at real size between the user and the body double, standing in for the real desk (default: 120 cm wide x 60 cm deep, top 75 cm high).

## Where things live
- Where the user is looking during the main task: down at their own work on the desk, glancing up at the body double now and then.
- Body double: a life-size seated person on the far side of the desk, about 1 m from the user, facing the user, working on a small virtual laptop on the desk in front of them.
- Virtual desk (stand-in): between the user and the body double, at real desk height (default 75 cm), sized as above.
- Start/End button: on the desk in front of the user, within easy reach, a little to one side so it doesn't block the view of the body double (default: about 40 cm in front of the user, 15 cm to the right, at least 6 cm across).
- Timer: a small countdown on the desk in front of the user, next to the button (default: light-colored text about 4 cm tall, tilted up toward the user).

## Hands and input
- Start a session: pinch the Start button on the desk.
- End a session early: pinch the same button, which reads "End" while a session is running.
- Targets are big and highlight when aimed at.
- Voice: none.

## When things show
- Body double: always there, before, during and after sessions. Quietly works on their laptop and sometimes glances up (default: a short glance every 30 to 90 seconds, at random times).
- Timer: shows when a session starts, at 25:00, and counts down. Hides when the session ends (at zero or by pressing End).
- Start/End button: always visible. Says "Start" between sessions and "End" during a session.
- At zero: a soft chime plays and the body double looks up and smiles at the user. Then the timer hides and the button goes back to "Start".
- Ending early: the timer stops and hides quietly, with no chime and no smile (default).
- If something needs attention out of view: the chime, as spatial sound from the body double's position (default).

## Done criteria
Each one can be checked in Lens Studio's preview.
1. The body double is visible, life-size, sitting across the desk about 1 m away when the Lens starts.
2. Pinching Start shows a 25:00 timer on the desk in front of me, and it starts counting down.
3. When the timer reaches zero, a soft chime plays and the body double looks up and smiles.

## Out of scope
- Sitting across the user's real desk on actual glasses (the preview uses a virtual desk).
- Settings for session length in the Lens itself, break timers, or several sessions in a row.
- Remembering sessions or stats between uses.
- Talking with the body double, voice, or AI.
- Watching where the user looks or nudging them back to work.

## Risks and open questions
- The glance-up and smile need a character whose head and face can move. A generated character may only manage simple movement (for example a head lift and a basic smile shape). Accept a simple version; the moment matters more than the detail.
- Waiting 25 minutes to check criterion 3 isn't practical in the preview. Add a session-length setting in the Inspector (default 25 minutes) so tests and the demo video can use a short session, like 15 seconds, without changing the design.
- Feel unproven: whether a life-size companion 1 m away feels comforting rather than distracting over a full 25 minutes, and whether they fit in the glasses' narrow view when you look up. Only real glasses can answer that.
- This build machine has 8 GB of RAM and integrated graphics. Keep the scene light: one character, simple low-poly props, no heavy effects.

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

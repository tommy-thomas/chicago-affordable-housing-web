# VoiceOver check (Safari on a Mac)

About 20 minutes. Automated checks (axe) already pass, but they cannot tell whether the page *makes sense when read aloud*. This script is for a person with VoiceOver on. For each step, do the action, listen, and write what you heard. Wording will differ a little from the "expect" lines; what matters is whether you could tell what is happening and what to do next.

## Setup
1. Open Safari and go to https://chicagoaffordablehousing.web.app (use a normal window, not a private one, so saved favorites and progress work).
2. Turn VoiceOver on: **Command + F5**. (Turn it off the same way.) **VO** below means **Control + Option**.
3. Useful keys:
   - **VO + Right / Left**: read the next / previous item. **VO + A**: read everything from here.
   - **VO + Space**: press a button or follow a link. **Tab**: jump between links, buttons and fields.
   - **VO + U**: open the rotor (arrow keys switch between Headings, Landmarks, Links, Form Controls; Up/Down move within the list; Return jumps).
   - **VO + Command + H**: next heading. **Escape**: close a menu or the property panel.
4. If Tab skips links, in Safari go to Settings > Advanced and turn on "Press Tab to highlight each item on a webpage".
5. Keep a pen or a text file open. In "Heard" write the words, or just "ok" / "confusing" / "silent".

## Part 1: the page
| # | Do | Expect | Heard |
|---|----|--------|-------|
| 1 | Reload the page and listen. Press Tab once. | The page title ("Find affordable housing | Chicago Affordable Housing"). Then a link "Skip to main content". | |
| 2 | Open the rotor (VO + U), go to **Landmarks**. | Banner, navigation "Main", main, navigation "Footer", footer (contentinfo). Nothing unnamed or duplicated. | doesn't say "Main"|
| 3 | In the rotor, go to **Headings**. | One top heading "Find affordable rental housing in Chicago", then the list heading ("598 properties"). Property names in the list are links, not headings, so they will not appear here. | |
| 4 | Tab to the **Community** field. Type `lo`, then Down arrow. | The field is called "Community"; the options are read as you move; the number of matches is announced. | |
| 5 | Choose one with Return. | A "Remove ..." button for the choice appears, and the result count changes ("N of 598 properties") without you having to hunt for it. | there is no "Remove ...button" only the ability to x out the selected chip, and Reset button in the list.|
| 6 | Move to the **Housing for** group; press Space on "Seniors". | The group is named "Housing for"; each choice says checked or not checked; the count announces the new total (118 for Seniors alone). | |
| 7 | Find the map (VO + Right, or rotor > Landmarks). | A region named "Map of affordable housing properties". There is a way to skip it ("Skip the map and go to the list"). | |

## Part 2: the list and a property
| # | Do | Expect | Heard |
|---|----|--------|-------|
| 8 | Use "Skip the map and go to the list", then read the first rows. | Each row: the name as a link, address, the type, units, community. The Call button says "Call <name> at <number>". The star says "Add <name> to favorites" (and "Remove ... from favorites", pressed, once saved). |There is no "Skip the map and go to the list" there is no Call button  |
| 9 | Press the star on one row. | It says it is now pressed / removed wording, and nothing else jumps. | No voice over|
| 10 | Tab to the end of the list. Find **Show 100 more**. Press it. | The button says how many are left. After pressing, focus moves to the first new row and you hear "Showing 200 of 598 properties". | |
| 11 | Open a property (VO + Space on its name). | Focus goes to the property's name at the top of the panel; it is read as a heading. The panel reads as a named region. | |
| 12 | Find the **Previous / Next** links. | "Other properties in the list" navigation; each link includes the property name ("Next: ..."). Press Next: focus returns to the new name at the top. | |
| 13 | Find **My progress**. Set Status to **Applied**. | The group is named "My progress with <name>". After choosing, the Date field is filled with today. | |
| 14 | Add a short note under **Notes**. | The field is labeled; after saving the note appears in the list. | |
| 15 | Find "Report a problem with this listing". | It says it opens in a new tab. | |
| 16 | Press **Escape**. | The panel closes and focus returns to the row you opened it from. | |

## Part 3: other views and states
| # | Do | Expect | Heard |
|---|----|--------|-------|
| 17 | Find the **Layout** group (near the top right of the filters). Press **Table**. | "Layout", then "Map and list" and "Table"; Table is pressed. The table is announced with its columns. Rows read as "<name>, <address>, ...". | |
| 18 | Press a column heading (for example **Units**) twice. | Each press says the column is sorted descending / ascending ("sorted" wording is how VoiceOver reads the heading state). | doesn't say column heading, just says "...you are currently on a table..." |
| 19 | Switch back to **Map and list**. In the list's search box type `zzzz`. | You hear "No properties match your search and filters." and can reach a "Reset search and filters" button. | says "0 of 598"|
| 20 | Press the reset button. | The count returns to 598 and you hear it. | |
| 21 | Go to **Favorites** (navigation "Main"). | The page heading, a "Show" and "Sort by" menu, and the row you saved with its status ("Applied · <date>"). | |
| 22 | Find **Print my list** and the **Include my notes** checkbox. Do not print. | The checkbox says whether it is checked; the button is clear. |checkbox doesn say whether it has been checked |
| 23 | Go to **Info**, then the footer. | The footer link "Send feedback" says it opens in a new tab; the data credit and "City data last updated" date are readable. | |

## Part 4: a narrow window (the phone layout)
Make the Safari window narrower than about 900 pixels wide (or zoom to 200%, see below).

| # | Do | Expect | Heard |
|---|----|--------|-------|
| 24 | Look for the **Map / List** buttons and the **Filters** button. | "View" group with Map and List (one pressed). "Filters" says expanded / collapsed and the filters appear after pressing it. | |
| 25 | Press **List**, then scroll far down (more than a screen) and look for **Back to top**. | After a long scroll a "Back to top" button appears. Pressing it takes you to the top and you hear the page start. | |
| 26 | Open a property. | A dialog: you hear a dialog name; you cannot move into the page behind it; Escape or "Close" returns you. | |

## Part 5: zoom and reflow
Safari: **Command + Plus** zooms the page (up to 500%). Reset with Command + 0. Do this with VoiceOver **off**.

Already checked by script on 2026-11-29 in a 320-pixel-wide window (what 400% zoom gives on a 1280-pixel screen): no sideways scrolling and no element past the right edge on Explore (map and list views, filters open), Favorites, Info and an open property; no axe violations; and WCAG text-spacing overrides (line height 1.5, letter spacing 0.12em, word spacing 0.16em) caused no overflow. So this part is a quick look by eye, mainly for anything that looks cramped or awkward.

| # | Do | Expect | Heard |
|---|----|--------|-------|
| 27 | Zoom to **200%**. | Nothing overlaps; there is no sideways scrolling; every button is still reachable; the footer is still readable. | |
| 28 | Zoom to **400%**. | The page becomes one column (the phone layout). Text is not cut off. Sideways scrolling is only acceptable for the map. | |
| 29 | Open a property and the table at 400%. | The panel fills the screen with a way to close it; the table scrolls without hiding row names. | |
| 30 | System Settings > Accessibility > Display: turn on **Increase contrast** and **Reduce motion**; reload. | Text and borders stay readable; buttons still look like buttons; nothing relies on color alone (status says its words). | |

## Sending the results back
Write down the step numbers that were confusing, silent, wrong, or too chatty, with what you heard. Fix list, in priority order:
1. Anything silent or unlabeled (a control with no name).
2. Anything that changes without being announced (counts, errors, "Show more").
3. Focus that lands somewhere surprising.
4. Wording that is too long or repeated.

Notes from this check can be added below.

### Results
Date: 2026-11-29  Safari version: 26.6.2 (21624.5.1.11.3)  macOS version: Tahoe 26.6.2

Notes are in the "Heard" column above; blank rows were not flagged as problems. What I found and did about each (the Heard column of the original run is left as written):

| Step | What was reported | What I found | What changed |
|------|-------------------|--------------|--------------|
| 2 | The navigation did not say "Main"; the footer navigation did not say "Footer" either (reported later) | Both navigations carry a name in the browser's accessibility tree. When asked what the rotor showed, the answer was a "Window Spots Menu" (the URL, "toolbar", the HTML title): that is the browser window's list, shown when VoiceOver's cursor is outside the page, so this step most likely did not test the page's landmarks at all. | The navigation is renamed "Primary" anyway (a navigation called "Main" next to the main content area was confusing). The script now says how to get the cursor into the page first. Please redo steps 2 and 3 that way. |
| 5 | No "Remove ..." button, only a way to x out the chip | The chip is a button named "Remove <community>"; the script wording was wrong, not the page. | Script wording corrected. |
| 8 | No "Skip the map..." link; no Call button | At a desktop width both exist: the skip link comes just before the map, and Call is a link named "Call <name> at <number>" (a link, not a button). At a narrow (phone) width the skip link is deliberately absent and the map is hidden in List view. | Script now says Call is a link. Waiting for a reply about window width. |
| 9 | Silence when pressing the star | The star's name changed but VoiceOver did not re-read the focused button; it also had a separate "pressed" state repeating the new name. | A spoken message now follows ("Added <name> to favorites." / "Removed ..."), and the extra pressed state was removed. |
| 18 | Sorting a column heading is not announced | Only a generic "you are currently on a table" was heard. | A spoken message now follows ("Sorted by Units, descending."). |
| 19 | Heard "0 of 598" instead of the no-match message | Two live messages changed at once and only the count was spoken. | The count now carries the reason ("0 of 598 properties. No properties match your search and filters."); the on-page message is no longer a second live region. |
| 22 | Checkbox does not say whether it is checked | A native checkbox with a label; I could not reproduce it in a browser tree (VoiceOver itself is not available to me). | The label is now tied to the checkbox by an explicit link. Please re-test this one. |

Steps 1, 3, 4, 6, 7, 10 to 17, 20, 21 and 23 to 30 had nothing written. If that means "fine", nothing more is needed; if some were not run, they are still open.

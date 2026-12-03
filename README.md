# EVSync v0.29

A static classroom prototype with Nurse, EVS Worker, and EVS Admin demos. It runs in a browser, including on a phone. No application server, database, account, package installation, or build step is needed.

## Open locally

Extract the ZIP into a fresh folder and open **index.html**. Alternatively, from that folder:

```bash
python3 server.py
```

Open **http://localhost:8000**. The optional server serves static files and binds only to **127.0.0.1**. Stop it with Ctrl+C; use `--port 8001` if needed.

Data lives in the current page session. Switching demos preserves it; refreshing resets it. Each visitor and tab is independent. On a phone, the app fills the display; desktop retains the phone frame. **Demo mode: main menu** is always available below the app.

## Compare colour schemes

The app opens in **Bold**. On the main demo menu, use **Colour scheme** to switch between **Bold** (on) and **Original (v0.14)** (off). The current scheme is written beside the switch. **Demo mode: main menu** lets you return to this control from any role.

The choice applies across Nurse, EVS Worker, Admin, forms, dialogs, notifications, and the desktop phone frame. Switching changes appearance without resetting requests, assignments, reports, or settings. The choice lasts for this page session; refreshing starts in Bold again. No preference is stored or sent anywhere.

## Initial state

One request is included: **Room 2150, Pediatrics**, Basic cleaning, available now, no PPE required. Its floor instructions are:

> Retain and clean the reusable stethoscope. Do not discard.

The 62 rooms are Cardiology **4100–4120**, Oncology **4121–4140**, and Pediatrics **2150–2170**. Pediatrics is on **Floor 2**; Cardiology and Oncology are on **Floor 4**. Other rooms start with no cleaning history. Lists sort Cleaning, pending requests (Requested or Assigned), Cleaned, then rooms with no history. Completed rooms display **Cleaned 05/30/26, 06:14**, using the actual local completion date/time. This records cleaning history, not hospital occupancy or room readiness.

## Suggested walkthrough

1. Open **EVS Admin Demo**, select Room 2150, and choose **Assign to an employee**. Select EVS worker 3; the app returns to the assignments overview.
2. Open **EVS Worker Demo**. On **Which EVS worker are you?**, choose **EVS worker 3 (Pediatrics)**. Their assignment message and task appear. Open the task to acknowledge the message.
3. Optionally **Change estimate** using the scrollable ten-minute choices and enter the required reason. Confirm PPE/instructions and choose **Start cleaning now**. During cleaning, **Update estimate** asks how many minutes remain and again requires an explanation.
4. Mark it done. Open **Nurse Demo**, choose **Nurse 1 (Pediatrics)**, and view the dated completion. Its gentle red **Report an issue** button opens a report for that exact job, showing the cleaning time and worker. Enter **What is the problem?** and send.
5. Open **Admin → Analytics**. Choose **Reports** for manually reported issues or **Delays** for estimate changes and their explanations. Both share the same review, filter and summary flow; Statistics is the third category. **Load sample feedback** and **Load sample delays** add separately labelled examples.
6. Select a summary group to see its source reports or delays. Open a source for full details, change its review status beside the source card, or use **Mark all reviewed / Resolve all** for the group. Back returns through the group to the summary.
7. Review or resolve reports and delays through their source groups. Standing floor instructions are edited manually in **Admin → Settings**.
8. Open **Admin → Analytics → Statistics** and choose **Load sample statistics**. Explore timing cards, mean/SD details and job timelines. Its linked reports and explanations are available under Reports and Delays.
9. **Admin → Settings → Default floor instructions** retains manual editing with a 300-character cap. Admin navigation remains **Jobs / Staff / Analytics / Settings**.

## Nurse requests and reports

**Nurse Demo** now opens **Which nurse are you?**, with a Back button and three choices showing each nurse's current assigned floor. Choose a nurse to enter their Rooms view. Use **Demo mode: main menu** to switch identities. Each selection starts with **My Floors**; **Show All** in the room-list filter shows all 62 rooms. The same dropdown also offers **Cardiology / Oncology / Pediatrics** individually, so a nurse can view another unit without changing their identity or assigned floor. The nurse's name and assigned clinical floor appear above Rooms and My Requests. Searches and status filters operate within the chosen scope and reset on demo entry so another nurse does not inherit a hidden room list.

Default nurse assignments:

| Nurse | Assigned clinical floor |
| --- | --- |
| Nurse 1 | Pediatrics |
| Nurse 2 | Cardiology |
| Nurse 3 | Oncology |

**Admin → Staff** has large **EVS Workers / Nurses** tabs. In **Nurses**, select a nurse, then choose an **Assigned floor**. Changes save immediately and are logged. Returning to the staff list preserves the Nurses tab. The updated floor appears in the nurse chooser and determines My Floors. Nurse floor changes do not affect worker coverage, job assignments, or cleaning in progress.

**My Requests** shows only work requested by the selected nurse, including completed work and requests on a former or different floor. Changing a nurse's floor does not transfer those requests. The initial Room 2150 example belongs to Nurse 1. Reports and request audit events use the selected nurse's name, and reports retain their original author when identities change. Floor coverage controls the room list; it does not prevent nurses from requesting cleaning or reporting issues elsewhere. The request form retains its separate numbered-floor room filter.

A room without active work opens directly in the request form. Sending a new request opens a dedicated confirmation with a large checkmark and **Job requested!** heading. A compact receipt shows the room, availability, cleaning level and PPE. An estimated finish and assigned employee appear only when known. Long additional instructions are expandable. **Edit / Cancel** remain secondary actions; the full-width green **Go back to main menu** button stays visible beneath the scrollable content and returns to the same Nurse list as the header Back button. Editing an existing request does not repeat the new-request confirmation. Choose **Basic (20 min)** or **Extra (30 min)**; PPE is optional. Additional instructions are appended to the unit's floor instructions shown to EVS.

The **Floor** filter sits beside **Which room?** in one row. Choose **All**, **2**, or **4** to narrow the room dropdown. Opening a specific room preselects its floor. A new request from the main button starts with all floors. Filtering preserves the rest of the draft; if the current room is outside the chosen floor, an explicit room selection is required. Rooms with active requests are excluded. Empty floors show **No rooms available**. Editing an existing job locks both location controls.

Availability choices are **Now**, **In 15 / 30 / 45 / 60 minutes**, and **Choose date/time…**. Relative choices are calculated at submission. Editing preserves the stored absolute time, including seconds. There is no end time or expiry. A custom field scrolls into view only when necessary and keeps the availability selector visible.

Existing active job details use the same full-width green return footer as the new-request confirmation. Active jobs have **Edit / Cancel**. Nurses can revise urgency, notes, PPE, cleaning level, and availability before cleaning starts. **My Requests → Completed** shows the worker and cleaning date/time with a direct issue-report button. Completed work has no notification badge, completion counter, or prompt; nurses can check the history when needed.

The general **Report** entry point has two buttons: **Report a general issue** and **Report an issue with a specific job**. The general option opens the text form with an optional unit. The specific-job option opens the room/job picker, listing open work orders and recently cleaned work; search also finds rooms without a job. Nurse report buttons attached to a job still go straight to its prefilled form. Back follows the selected branch and retains the draft. The form has one free-text **What is the problem?** field. Reporting does not create cleaning work or change room status. The EVS header Report button always opens the two-choice menu, including while viewing or cleaning a task; it never silently selects that task. Sending a report returns to the originating EVS screen.

## Worker assignments and estimates

Selecting **EVS Worker Demo** opens **Which EVS worker are you?**, with a Back button and four worker choices showing their currently assigned floor. Choosing a worker opens their tasks with **My Floors** selected. To change identity, use **Demo mode: main menu** and enter the worker demo again. Choosing a worker does not reset requests or cleaning in progress.

The task header has **My Floors / Show All / Cardiology / Oncology / Pediatrics** instead of an employee selector. **My Floors** shows unassigned work for that worker's assigned clinical floor. **Show All** shows unassigned work across Cardiology, Oncology, and Pediatrics. Choosing a named floor shows shared requested work for that unit. All scopes always include jobs assigned directly to that employee and their current cleaning, even outside their assigned floor. Another employee's assigned work remains hidden. The current cleaning is pinned first. Waiting work is urgent first, with available work before future work within each priority, then availability time and request age. Changing the filter does not change employee identity or any job.

**Admin → Staff → EVS Workers** lists all EVS employees and their assigned clinical floor. Select an employee and choose an **Assigned floor** from the dropdown. Changes save immediately and are recorded in the local event log. The updated floor appears in the worker chooser and controls **My Floors**. Existing job assignments and cleaning in progress stay with their current worker. Floor coverage is stored separately from the worker's location used in travel estimates, so starting a cross-floor job does not change coverage.

Default coverage:

| Worker | Assigned clinical floor |
| --- | --- |
| EVS worker 1 | Cardiology |
| EVS worker 2 | Cardiology |
| EVS worker 3 | Pediatrics |
| EVS worker 4 | Oncology |

These are the named clinical floors from the demo, rather than the numbered physical-floor filter in the Nurse request form. Each worker has one assigned floor; multiple workers can cover the same floor. Floor assignments, like other demo state, reset on refresh.

Job badges read **Requested** while unassigned, **Assigned** after allocation to an employee, and **Cleaning** after the worker starts. The labels are consistent in room lists, task cards, job details, and reports. Assigned work still uses the same **Start cleaning now** action and PPE/instructions confirmation.

Admin can assign or reassign unstarted jobs. Assigned jobs show **Change assignment**. Choosing an employee returns to the main assignments overview. **Available workers** excludes employees currently cleaning, even if they have queued assignments. **All workers** includes everyone, so work can be queued behind an active cleaning. Employees without the required PPE coverage cannot be selected. Cleaning already in progress cannot be reassigned.

Assignments create a recipient-specific in-app message. Opening the assigned task or dismissing the notice acknowledges it. Reassignment, withdrawal, and returning work to the shared queue retire obsolete notices. These are local demo messages, not browser push notifications.

**Automatically assign new tasks** defaults off and affects subsequent requests only. When enabled, the demo picks the compatible worker with the earliest predicted start, accounting for current cleaning, queued assignments, room availability, travel, and preparation. Equal starts favor the worker with fewer existing jobs. Assignment never starts cleaning automatically.

There is one initial action: **Start cleaning now**, gated by availability and PPE/instructions confirmation. Afterwards, **Cancel / Mark as done** stay side by side. Cancel releases the same request without recording a completion; Mark as done records actual completion.

Estimate choices are **10 / 20 / 30 / 40 / 50 / 60+ minutes** in a scrollable selector. Before starting, this changes the expected duration without claiming the job. During cleaning, it changes the remaining-time forecast. An explanation is mandatory for every change, both before and during cleaning. Blank or whitespace-only reasons are rejected without changing the estimate. Typing and keyboard dictation are supported. Each update keeps its reason, author, timestamp, room/job linkage, prior value, revised value and lower-bound flags in estimate history, audit events and the Delays feedback list. **60+** is a lower bound and appears as a finish time **From …**; it never produces an overdue warning and is excluded from exact forecast-error metrics. Precise estimates can become overdue; time passing never marks work complete.

If a worker tries to start another room while cleaning, they must confirm whether the previous task was finished, is still being cleaned, or could not be finished. Completion can be backdated between its start and now; the actual finish and entry time are retained. Unfinished work requires an explanation, creates a report, and returns to the queue. These changes commit together only if the next task can start.

## Analytics: Reports and Delays

**Admin → Analytics** contains **Reports / Delays / Statistics** at the top. Reports contains ad-hoc Nurse and EVS issues. Delays contains every worker estimate revision and its required reason. Revisions that shorten estimates or use 60+ minutes are retained and clearly labelled; they are not falsely described as exact delays.

Both types use **Open / Reviewed / Resolved / All**, unit, and **Today / This week / This month / This year / All time** filters. Filters carry across the two tabs so the same period and unit can be compared. General reports are included in each unit filter. The default timeframe is **This month**. Calendar boundaries use local device time, with weeks starting Monday.

Open an item to inspect its author, timestamp, reason or description, reference and optional linked work order. Delay details show the free-form explanation directly, along with the previous and revised estimate, whether it was before starting or during cleaning, and the new remaining minutes when applicable. Review status is independent of the job and of the other feedback type. It does not alter the original explanation or forecast history.

**Summarize displayed reports** and **Summarize displayed delays** use exactly the active type/status/unit/timeframe filters. The summary starts with **(Simulated; no AI model currently connected)** and describes only those sources. Report summaries group the selected issues. Delay summaries explain the causes in plain language, grouped by unit and similar explanations. Known sample explanations use readable narrative sentences. Custom free-form explanations remain quoted in the worker's own words. Summary text does not expose inferred categories such as “other reasons” or repeat numeric counts of estimate changes. Individual records retain the exact before/after values and direction of the change. Each summary group is a large clickable card with its current review counts and a **View reports / View delays** entry point.

Opening a group shows exactly the reports or delays used to generate that group, with the original summary text above them. Each source card opens its full details, and a separate **Review status** dropdown lets Admin mark that individual source Open, Reviewed, or Resolved without leaving the source list. Back from details returns to the group, then Back returns to the summary. Analytics remains selected in Admin navigation throughout.

**Mark all reviewed** marks the group's open sources Reviewed and leaves resolved sources resolved. **Resolve all** resolves every source in the group that is not already resolved. Buttons disable when there is nothing left to change. These operations are logged and affect only that group and feedback type. They do not alter cleaning jobs, explanations, estimates, or floor instructions.

Summary text and source membership stay fixed at generation time. Sources remain accessible in the summary after review, even when they no longer match the original Open filter, and new matching reports are not silently added. Review badges and counts update immediately. Returning to Reports or Delays reapplies the selected filters to the current statuses.

Summarizing itself never changes instructions, jobs or review status. Instructions remain manually editable under **Settings → Default floor instructions** and prominent on EVS tasks. Historical completed work retains the instructions and PPE confirmed at cleaning start.

**Load sample feedback** and **Load sample delays** independently load labelled examples once per session. Sample delays now include ten examples across all three clinical floors: repeated supply and room-access problems, extra cleaning and reusable-equipment work, changes before starting and during cleaning, and a 60+ minute estimate. An older example from 45 days ago demonstrates timeframe filtering. They do not create jobs, alter live estimates, or invent cleaning completions. Delay feedback is kept separately from quality reports so it does not inflate report-rate metrics. All feedback, including estimate-change reasons, remains session-only and resets on refresh.

## Standing floor instructions

Standing floor instructions remain manually editable in **Admin → Settings → Default floor instructions**. The 300-character limit, live character count and keyboard dictation remain. Overlong pasted text is preserved for editing, with Save disabled until it fits. The instruction-suggestion feature and its Append/Revise screens have been removed. Reports, delays and their summaries do not update instructions.

## Analytics: Statistics

The **Analytics** bottom tab contains **Reports / Delays / Statistics**. Statistics has the timing metrics previously reached from Jobs. Switching between the three categories preserves their filters; returning through the bottom navigation remembers the last category. Nurse and EVS workflows are unchanged.

Statistics offers floor and **Today / This week / This month / This year / All time** filters. The four compact cards show jobs cleaned, median **Time until started**, **Median Job Length** split into Basic and Extra, and median turnaround. Times use actual completion cohorts, local calendar boundaries and Monday week starts. Empty values show a dash.

| Measure | Definition |
| --- | --- |
| Time until started | First cleaning start minus the later of request creation and availability in effect at first start |
| Job length | Sum of recorded cleaning intervals, including interrupted attempts |
| Turnaround | Actual completion minus the initial availability anchor, including queue gaps |

Tap a card for its contributing jobs and **median / mean / standard deviation / 90th percentile**. Standard deviation describes how much variation there is in the data and is calculated across the observed jobs. Basic and Extra can be viewed separately. Timing rows sort longest first. A job opens a read-only event timeline, and Back restores the same filters. Repeated source/period/floor paragraphs are omitted from detail screens. There is no separate estimate-accuracy or recurring-problems screen.

**Load sample statistics** adds 72 coherent historical jobs, along with their linked reports and estimate-change explanations. The history joins completed work from the current demo; newly completed jobs continue to appear automatically. There is no data-source switch. The sample history stays separate from active jobs, room states, staff assignments and notifications, so it does not fill the Nurse or EVS queues.

The historical examples' reports and delays appear in the corresponding Analytics categories. Use **Summarize displayed reports/delays** to investigate recurring patterns, open a group for its sources, review or resolve those sources, and review the supporting evidence. Summary groups show the number of linked jobs when available. Historical sources can open their job timelines. Live sources retain their normal work-order details. General reports remain available without a job link.

The historical dataset contains both cleaning levels and all three floors, with recent and older dates, scheduled availability, interruptions and required estimate-change explanations. All displayed values are calculated from its records. Repeated loading is prevented; refreshing resets the full demo. Timing detail screens group the four summary statistics into a neutral panel with larger values and four lightly tinted cells. The job count and optional explanations stay within that panel. The cells use closely related, near-white sage, blue-grey, lavender-grey and warm-grey tints. The overview cards use the same understated palette. The panel border and spacing separate the summary from the white job-list buttons below, in both colour schemes. Empty cohorts show dashes; genuine zero-minute values remain visible.

The **Jobs cleaned** detail uses the same panel treatment for its total count. Floor filtering remains on the Statistics overview. There are no graphs in Statistics.

The Statistics view itself is read-only, and estimate-change explanations remain mandatory before and during cleaning.

## Dictation

Every writing field has **Dictate**: reports, additional instructions, floor instructions, estimate explanations, and unfinished-work explanations. It focuses the field and explains using the device keyboard's microphone. Text remains editable. No audio is recorded by the app and no microphone permission, speech service, or Whisper integration is included.

## Admin navigation and visual cues

Admin navigation is **Jobs / Staff / Analytics / Settings**. Reports, Delays and Statistics share the Analytics area; the retired standalone Summary tab is not restored. Reports and Delays retain filtered summaries and source review alongside Statistics.

**Original (v0.14)** uses the restrained base palette with current status and PPE updates: green actions, pale blue notifications, amber requested work and precautions, and soft red urgency accents.

**Bold** uses light blue-grey top bars, navy task headings, teal primary actions, brighter blue selections and Cleaning badges, and stronger coral and amber status accents. The header has a 4 px gap beneath it, with light controls and dark labels for a quieter top edge. The desktop status bar and mobile browser colour match the lighter header. White cards sit on a cool background. Urgent task details receive a coral heading, while list cards retain a softer coral tint. Notifications keep their flat blue treatment and checkmark so they remain distinct from buttons.

In both schemes, assigned badges are pale blue and required PPE chips in EVS Worker and Admin views use a restrained rose-red tint, distinct from amber requested-work badges and room instructions. No-PPE messages remain neutral.

The original stylesheet is retained; the bold overrides are isolated in **bold.css** and only apply while Bold is selected. The colour toggle changes appearance without changing the screen layout, workflow or touch targets. Colour is never the sole status indicator.

## GitHub Pages and source

Hosting remains static. Follow **GITHUB_PAGES.md**. Upload the folder's contents with `index.html` at repository root. All app paths are relative and `.nojekyll` is included. Updating the hosted files needs no server on your computer.

- `domain.js`: state, nurse and worker identities, floor coverage, assignments, reports, estimate-change feedback, summaries, metrics, validation, and atomic actions.
- `app.js`: role interfaces, analytics navigation, manual floor-instruction editing, and local interactions.
- `analytics.js`: read-only statistics, timing distributions, floor-breakdown counts, job timelines, linked problem calculations, and coherent sample history.
- `index.html` / `style.css`: responsive phone app, v0.14 base colours, dialogs, persistent main menu, and the comparison control.
- `bold.css`: the optional, scoped bold palette.
- `server.py`: optional localhost-only static server.
- `tests/`: model and frontend regression checks.

With Node 18+:

```bash
node --test tests/*.test.cjs
```

All **247 checks pass**. Frontend checks use a small DOM adapter and viewport geometry fixtures, not a rendered browser. The bold palette's text/background pairs, including the lighter header and its controls, were checked for contrast. A byte comparison also confirmed the v0.14 base stylesheet is preserved. Visual verification was unavailable because the managed preview service was unavailable.

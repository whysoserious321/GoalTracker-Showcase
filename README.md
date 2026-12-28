[![GoalTracker on Raspberry Pi 5. Try a week of check-ins.](assets/cover.png)](https://whysoserious321.github.io/GoalTracker-Showcase/)

# GoalTracker

I built GoalTracker to see which routines I keep up over time. I can check off a daily goal, record a weekly one and see where a streak began. A Python application on my Raspberry Pi 5 keeps the history in a single JSON file. That makes every save a rewrite of the entire record.

**[Try GoalTracker ↗](https://whysoserious321.github.io/GoalTracker-Showcase/)** &nbsp; · &nbsp; [Interrupted saves](#when-a-save-is-interrupted) &nbsp; · &nbsp; [Architecture](#from-check-in-to-gallery)

| Check in | Explore the calendar | Compare streaks |
|:---:|:---:|:---:|
| ![Weekly hiking check-ins](assets/check-ins.png) | ![Sixteen weeks of reading](assets/calendar.png) | ![Ranked runs with start and end dates](assets/streaks.png) |
| Change a weekly result | Inspect a square | Find the longest run |

Try tapping **Sunday 28 June** under Reading. Skipping Sunday leaves five completed days in the run. Tap again to mark it missed and the streak drops to zero. A third tap restores all six. Switch to Hiking to see the same rules applied to weeks.

## When a save is interrupted

**What happens to months of history if the process stops halfway through writing today’s check-in?** Opening the live file for writing would truncate it before the new JSON was complete. I keep the live file in place while Python writes a second file in the same directory.

![The live file stays unchanged while Python writes and syncs temporary JSON and attempts a backup. Atomic replacement switches readers to the new file.](assets/save.svg)

Python flushes its buffers and calls `fsync` on the temporary file. It then tries to copy the existing file to a backup and calls `os.replace`. Keeping both paths on the same filesystem lets that last operation switch the live filename in one step.

| What happens | What the application does |
| --- | --- |
| The process stops before replacement | The old file remains in place. A sudden stop can leave a temporary file behind. |
| Copying the backup fails | The save continues. The backup may be stale or incomplete. |
| The live file exists but cannot be read or decoded | The loader tries the backup if present. A missing live file takes a different path and starts an empty history. |

**Recovery has a limit.** Reading the backup leaves the damaged file in place. The next save can copy that damaged file over the backup. I would validate the old file before rotating it and test recovery with interrupted writes. The current code syncs file contents but does not sync the parent directory after replacement, so a power cut could still lose the latest change.

## From check-in to gallery

![Browser forms submit to Flask. Python reads local JSON, aligns the history by week and returns a Jinja page. A service worker handles unavailable pages.](assets/architecture.svg)

**A small editing window covers a much longer history.** The form shows seven days and four Monday-based weeks. Flask saves the entries and redirects back to the tracker. For the gallery, Python fills gaps from the first week onwards and sends one character per period through a Jinja template. JavaScript uses that sequence to draw several views without fetching each chart separately.

**An unavailable Pi gets its own screen.** The installable web app requests pages from the network. Its service worker caches an offline page and icon. A failed navigation or a 502, 503, 504 or 530 response can show that page. A 500 response passes through, and form submissions go directly to Flask. There is no offline queue.

## Decisions behind the tracker

| Constraint | Engineering choice | Trade-off |
| --- | --- | --- |
| A rest day differs from a missed goal | Skip and unrecorded periods neither add to nor break a run. Only completed and missed periods count towards the completion rate. | Six completions can span more than six calendar days. |
| A gap can shift every later date in a calendar | Align the first column to Monday and keep a position for each missing day. | The history grows with elapsed time, even in quiet months. |
| Two requests can read the same file | Each save replaces a complete snapshot. | Readers avoid partial JSON, but overlapping updates can overwrite one another. |

## About this repository

I maintain the Flask application privately. This independent HTML, CSS and JavaScript demo uses fictional goals and dates. It saves each edit in browser storage when available and includes a selection of gallery views. It runs without a server or connection to the Pi.

Open [docs/index.html](docs/index.html) from a downloaded copy. **Reset demo** restores the sample history. The [browser checks](tests/smoke.cjs) exercise the demo only.

# 3.0.0-rc.49 — Phone layout pass

Codex tightened the phone layout using screenshots from the beginner walkthrough. Claude reviewed and released it.
- On phones, Academy topics sit in a 3-by-2 grid and lesson cards are compact, so about seven lessons fit on screen, up from two. The first unfinished lesson is labelled "Recommended next" and moved to the top.
- Lesson cards no longer show the example line. Search still matches it, and the lesson itself still shows it.
- Replay and Coordinates share one row above the lesson board, and the lesson buttons sit above the bottom navigation.
- Game review on phones drops its duplicate heading.
- New phone layout tests (VM and browser).

# 3.0.0-rc.48 — Second beginner playtest

Codex played rc.47 as an adult beginner and fixed what got in the way. Claude reviewed and released it.
- The live coach names the threat ("Black's knight on f6 could take your bishop on e4.") and asks how to keep the piece safe. It no longer just says "Blunder".
- Opposition explains the one-square rule before the first try. The Scandinavian lesson gets a first-move hint that doesn't give away the square.
- After a loss, unfinished results are hidden, and review progress reads "Checking both sides' moves… N of M".
- The material lead shows its unit ("+2 pawns in value").
- Search depth moved into Advanced analysis. The review summary just says how many moves were reviewed.
- The home screen shows the selected opponent and what it plays like.
- Academy's empty practice note uses the same "Retry my mistake" wording as review.

# 3.0.0-rc.47 — Chess notation in review

- The Game Review takeaway names your move in standard chess notation ("move 2 · Nc6"), as Chess.com does, in place of square-to-square arrows ("b8 → c6").

# 3.0.0-rc.46 — Beginner playtest fixes

Codex played the app as an adult beginner, using 30 phone screenshots of rc.45, and wrote six failing tests. Claude implemented the fixes.
- Guided lessons say "You play both sides in this lesson" and name the side to move. The Show move tip appears once, not three times.
- A wrong but harmless lesson move now starts with "Try again." before the reason for the book move.
- Opposition explains the one-square gap between the kings when you choose the other side step.
- Solved challenges offer **Next challenge →**. It opens another position from the same family, preferring ones you haven't completed.
- Game Review's capture takeaway names the actual capture ("Their pawn on e4 can take your pawn on d5"), then asks: what can my opponent capture next?
- The review summary explains that accuracy compares your moves with the engine's choices and is not a rating.
- Six new voice clips. Every coach line has a clip.

# 3.0.0-rc.45 — Practice the moment that mattered

- In a loss, Game Review can highlight an earlier mistake made while the game was still close. Retry my mistake and Inspect move open that position. The graph labels White’s advantage, equality, Black’s advantage and move direction.
- All 80 steps across 12 opening lessons explain the purpose of the move after a wrong try. Immediate material losses, checks, forks and common blockages get a warning first.
- Academy Challenges adds six forks and six mates in one, alternating White and Black. Missed challenges return through Revisit. The Opposition checkpoint now asks one short question.
- Black drills face the learner, as in mistake practice. Changing positions clears the previous Ask my coach answer.
- Reopening a lesson repeats its instructions. Coach alerts and end-of-game tones skip playback while the coach is speaking.
- Settings and the README explain local storage, public game requests and how to back up before clearing site data or uninstalling.

# 3.0.0-rc.44 — Learner pass: retry your mistake, clearer coaching

- Game Review practice talks now: the coach reads the fixed sentences in it ("What could your opponent do after that move? Look for checks, captures and threats…"). Parts that name moves from your own game stay on screen only.
- No more filler: hints that only describe a move ("Black responds", "White builds", "The Italian Game") are gone, and so are the MOVE 2 / 4 and Step 1 of 3 counters.
- After a game, review leads with "Your biggest mistake · move 14 · Rc8+" and a Retry my mistake button. Depth and re-analysis sit under Advanced analysis; the help summary reads "You asked for 2 hints" instead of setting codes. Moves, not half-moves; no centipawns in learner text.
- Home shows Today: up to three due positions from your games (about two minutes each), never the whole backlog, or a nudge to play a game.
- An open lesson hides the catalogue, so the board is near the top on phones.
- Wrong moves teach: mate puzzles say whether the move was check and where the king escapes; any lesson warns when your move hangs a piece. Live coaching leads with the consequence ("Black can take your knight on c3."), the phone preview ends on a full sentence, and losing a second attacked piece in one game adds one habit tip.
- From a learner play-test by Claude and Codex (30 phone screens). Added learner-review, phone-coach and guided-hint regressions.

# 3.0.0-rc.43 — Tester pass: hints first, Chess.com training, safer results

- Guided lessons no longer give the answer away. Before each move you get a short hint (for example "Hint: Occupy the centre."); after the move, the box explains the move you just played. Show move plays it for you. A wrong move gets the hint instead of the answer squares, and the move list in the description appears only at the end.
- A finished lesson ignores further moves. The two drills (Fool's Mate, Scholar's Mate) give hints before your moves, explain after, and offer Show move.
- Chess.com: connecting now analyzes your games by itself (you can switch this off). Turning points go straight into Academy → Your positions (up to 30), Today's practice sits at the top with a Practice all in Academy button, and practice or review pauses analysis instead of refusing. Practicing an imported game from Game Review scores the same Academy card.
- Games: a new Resign button (in the ••• menu on phones) records one verified loss. Pressing Undo while a finished game's result is being saved no longer loses the result. Redo back to the final move brings the game-over panel back. A reaction from a game you already left no longer plays in the new one.
- A move losing exactly 60 cp now counts as an inaccuracy in practice too, matching review labels. Leaving a lesson stops the coach voice.
- Found by a Claude + Codex play-test. Added 13 guided-hint, 5 result, 1 personal coach and browser regressions; new hint and feedback lines are recorded in the coach voice.

# 3.0.0-rc.42 — Coach voice

- The coach talks. Academy lessons, puzzles and drills read each step aloud and react to your moves in a recorded, expressive voice: calm for explanations, excited for the right move, a groan for a mistake. A Replay coach button repeats the last line.
- In games, the live coach adds short spoken reactions to Best moves, Mistakes and Blunders, and to a checkmate, win, loss or draw. The full analysis stays on screen as text.
- Settings → Sound has a Coach voice switch (on by default). Clips download the first time they play and stay available offline; app updates keep them.
- Mixed practice, Review your mistake and lab exercises stay text only: their wording changes each time.
- Redrawing a lesson (for example tapping the board) does not restart the coach. Clips are served to the audio player in byte ranges from the offline cache, which phones need.
- Leaving Academy stops the coach. Fixed-position lessons such as Pins speak every explanation step. Lines asked for before the clip list loads still play. HTML error pages are never stored as clips.
- Added 14 voice regressions, 4 service-worker voice-cache regressions and phone/desktop browser checks (also on WebKit). Clips are made with tools/voice (see its README).

# 3.0.0-rc.41 — Personal coach checks and seventh-rank rooks

- Today's practice no longer asks you to run analysis when the only unscanned games have no moves. Pressing Connect before the device archive opens now says to wait.
- A rook that reaches the opponent's second rank names the pawns it reaches along that rank and a king still on its back rank, for both colors. A second rook is suggested only when one is on the board.
- Added 16 dependency-free Personal coach regressions with synthetic games: game validation, coach-file import, clock parsing and Ask my coach answers. Added 2 rook coaching regressions.

# 3.0.0-rc.40 — Personal coach

- Connect public Chess.com archives or open a private coach file. Keep per-format history, engine scans, practice, game review and archive questions available on desktop and mobile.
- Added recovery from interrupted imports, a device check, a WebKit test target and browser tests using synthetic games.

# 3.0.0-rc.39 — Personal practice and study packs

- Combined the planned coaching and device transfer work into one release.
- Retry a turning point, predict the opponent reply, open a related lesson and review personal positions on a schedule.
- Compare continuations, inspect moves without navigating the original game and practice a saved line against automatic replies.
- Preview additive transfer packs in Saved games. Imported replays do not post results. Keep existing progress on conflicts.
- Added 14 regression checks and a separate two-profile browser workflow covering review, practice and transfer.

# 3.0.0-rc.37 — Board and control improvements

- Show ranks on the left edge and files along the bottom when coordinates are enabled, including flipped positions.
- Keep the board visible in short landscape windows, stack portrait tablet panels and reserve space for phone navigation. Focus keeps review tools below the board.
- Read mobile hints inline. Undo resets the hint sequence and exposes Continue game and Back to my turn where applicable.
- Switch from king to knight or bishop, keep keyboard focus and announce piece names and colors.
- Run the browser suite with phone touch and desktop mouse controls, including rotation and history checks.

# 3.0.0-rc.36 — Mobile app layout

- Added bottom navigation, horizontal bot selection, color buttons and a full-width Start game action on phones.
- Added compact player rows and Undo/Redo/Hint/Moves/Review dock. Coaching and review open in bottom sheets; game options retain coordinates, board tools and Try moves.
- Desktop controls restore at wide widths without restarting the game.

# v3.0.0-rc.35

- Restrict arrows to legal moves for the side to move in the displayed board position. Reject empty/blocked origins, illegal pawn distances, blocked lines and moves that leave the king in check.
- Draw knight arrows as L-shaped paths, with the long leg first and an arrowhead aligned to the final leg, in either orientation. Use the same renderer for engine suggestions.
- Show legal destination dots/rings after choosing an arrow’s origin. Keep invalid taps available for correction, and preserve unrestricted square highlights.
- Apply the rules consistently to mouse dragging, endpoint taps, keyboard input, review and Try moves. Filter illegal legacy arrows in memory without overwriting saved lines.
- Add ten focused legality/geometry/input regressions covering special moves and all eight knight jumps.

# v3.0.0-rc.34

- Add named, device-local analysis lines accessible from Try moves and Saved games. Preserve the starting FEN, full variation, cursor, orientation and manual marks on the selected position.
- Save edited branches as separate copies so reopening and experimenting cannot overwrite an existing line. Keep analysis records separate from games, results and Academy progress.
- Make removal reversible through Removed lines and Restore. Bound record shape/move/mark sizes, check a 30-active-line limit and keep the current board available on storage errors.
- Validate full legal replay when opening a line; list metadata without replaying every stored move. Refresh library lists across tabs without replacing current analysis.
- Recalculate engine output and preserve independent/hidden-review restrictions while allowing saved-line analysis when no live native game is active.
- Add fourteen saved-line regressions and share board UI fixtures with the existing gesture suite.

# v3.0.0-rc.33

- Remove repeated setup/category descriptions and the long review disclaimer from the play surface. Keep global Stockfish readiness/errors, save failures and essential game status; move background information into Settings disclosures.
- Add pointer-based piece dragging while preserving tapping and keyboard input. Suppress native board selection/image dragging, handle invalid/outside/cancelled drops and keep the promotion chooser.
- Replace rotated boards with reversed grid placement for Black play and mixed Academy positions. Use the same square map for animations, dragging and arrows; pieces stay upright throughout.
- Add structured Board tools in play/review: colored arrows, square highlights, flip, clear and collapsed gesture/shortcut help. Provide two-tap arrow and square modes for phones, plus familiar right-click/modifier gestures and X/Z/history shortcuts.
- Add an isolated Try moves board from play or review with legal moves for both sides, branching navigation, promotion, reset, explicit depth-10 engine analysis and an optional suggestion arrow. Preserve the live game/saves and existing assistance permissions; record live analysis requests as assistance.
- Add nineteen focused board/variation regressions covering geometry, input cancellation, promotion, marks, keyboard navigation, isolation and stale engine replies.

# v3.0.0-rc.32

- Add a separate opposition-and-reassessment Academy activity: three learner moves on each of two legal reply routes, with reasoning checkpoints after each changed position.
- Lock board input until each current question is answered correctly; reject stale answers from earlier decisions. Misses enter the existing concept revisit schedule.
- Require both routes before completion, distinguish opposition from a guaranteed win and preserve the shorter lesson’s content/progress identity.
- Add six endgame regressions and exercise both branch orders in existing positional checks.

# v3.0.0-rc.31

- Preserve the exact browser exception when offline registration fails, with a useful retry instruction.
- Make Check for updates retry initial setup when no worker was registered. Disable file downloads until setup succeeds, and guard concurrent initialization attempts.
- Keep the game position intact on setup failure; restore download controls after a successful retry.

# v3.0.0-rc.30

- Add an independent App status page showing the published build, app page served, installed offline worker, downloaded file count and waiting update.
- Retain exact browser update exceptions in Settings and a selectable diagnostic report. Keep status checks independent so a failed network check does not hide worker information.
- Offer explicit update checks and waiting-worker activation without clearing games or silently reloading play. Keep the status page and published build marker outside the offline cache so an old app shell cannot trap them.
- Validate release-marker consistency and stale, denied, missing, incomplete and failed update states with fifteen additional regression checks.

# v3.0.0-rc.29

- Record bounded assistance context on new human moves: selected level, hidden live review, interruptions, manual teaching band and hint requests for the current position.
- Show per-move context chips and a selected-side review summary, distinguishing recorded independent settings, available assistance, hint requests and unknown provenance. These observations are not skill estimates.
- Preserve context in local saved timelines and through Undo/Redo; reconstruct cached review context from moves rather than engine-score cache. Older/imported/spectator data is not retroactively classified as independent.
- Keep metadata out of PGN exports and validate its shape, timeline length and human-side ownership when loading a save.

# v3.0.0-rc.28

- Fix novice/intermediate difficulty settings collapsing to the same minimum Stockfish UCI Elo, and styles being ignored in the active engine path.
- Select legal moves from full-strength scored MultiPV candidates using tier-specific search limits, score-loss bands and probabilities. Only complete, unique, same-depth candidate sets are compared; early searches can use the engine bestmove.
- Activate bounded Aggressive, Defensive, Positional, Tactical and Endgame preferences and personality mappings inside each tier’s score band. Strongest tiers retain the best evaluated score; mate outcomes are kept distinct from finite evaluations.
- Remove unreachable experimental move selection and correct the stale engine README. Add a repeatable bundled-engine benchmark without installing dependencies.

# v3.0.0-rc.27

- Add bishop-diagonal coaching that names the actual friendly pawn blockers and compares a safe pawn break with finding another bishop route.
- Give Foundations learners one focused blocker-recognition task before generic development advice, for either color.
- Discuss retaining the bishop pair only when bishops cover both square colors, with explicit caveats about blocked lines, threats and king safety. Same-color promoted bishops do not trigger the observation.

# v3.0.0-rc.26

- Make per-game human results immutable. Later finishes cannot change an already recorded win/loss/draw or add another count for the same game.
- Require a terminal, legally replayable saved game with matching revision, position and player side before recording its outcome. Keep imports and spectator games excluded.
- Serialize result commits with Web Locks where available, capture game identity before waiting, and recheck the saved revision inside the commit.
- Keep stale, blocked-storage and lock-failure feedback separate from ordinary save status, beside the copy control. Board and review remain available when a result cannot be verified.

# v3.0.0-rc.25

- Add shuffled four-position mixed plan practice with sixteen White/Black variants across development, supported knight posts, open files and king activity. Every task requires spotting, explaining and playing.
- Keep Black’s board orientation stable after the learner move. Generalize plan goals to either side and to the displayed supported square.
- Feed mistakes into the underlying concept’s revisit schedule; track completed sessions separately from individual lesson checkmarks. Store up to 30 sessions under independent keys, with clear retry and storage-failure feedback.
- Fix mirrored answer wording for lowercase color names found during phone-width interaction. Guided results are explicitly not skill ratings.

# v3.0.0-rc.24

- Import custom-start standard-chess PGNs with SetUp/FEN headers. Validate the supplied position and replay every move legally before enabling Save.
- Preserve source position, side, counters and rights through saves, refresh, Undo/Redo and PGN re-export. Black-first move lists reserve the White column and retain original fullmove numbers.
- Keep standard-start opening Book labels out of custom-position reviews, including cached review reconstruction. Review pattern summaries use the supplied turn/numbering and check source-position identity before opening examples.
- Explain that capture lists and repetition history start at the supplied position. Existing standard-start saves remain compatible.

# v3.0.0-rc.23

- Add an interactive opposition lesson under Academy → Endgames. Predict either legal king reply, choose a plan, and play two king decisions while Black answers the first move. Both branches are required.
- Keep multi-decision branch progress separate from branch completion, validate each opponent reply before moving the board, and reset the decision cursor between branches.
- Include specific wrong-move feedback and the existing missed-concept revisit schedule. The lesson teaches opposition without promising a forced win.

# v3.0.0-rc.22

- Derive captured-piece lists from actual move history, including en passant and captures of promoted pieces. Promotion itself no longer appears as a captured pawn, and captures are not capped by starting-piece counts.
- Compute the material lead from the current board, independently of the captured list. Undo/Redo updates both from the displayed position.
- Keep the opponent’s captured row above the board and your row below when playing Black. Imported and spectator games identify capturing colors instead of calling source players bots.

# v3.0.0-rc.21

- Choose a .pgn or .txt file under Saved games → Import a PGN. Files are read locally, previewed through the existing legal-move validator and saved only after an explicit Save action.
- Bound file/text size, report read/format errors, and preserve existing text when a file cannot load. An old asynchronous read cannot overwrite a newer file or manual edit; changing review side during loading uses the latest side.
- Keep the file input within phone-width layouts and allow reselecting the same file.

# v3.0.0-rc.20

- Add board-specific teaching for supported knight posts and current/future pawn challenges, doubled pawns, and rooks supporting passed pawns from behind on a clear file.
- King-activity guidance accounts for remaining enemy rooks. Promotion guidance names the new piece instead of describing an imaginary isolated pawn, and automatic material/75-move draws receive no future positional plan.
- Expand the curated opening repertoire from seven to 21 legal study lines. Name an opening family only when the matching prefixes identify one; significant losses keep their error labels rather than becoming Book.
- Rebuild opening context when reviews are materialized from raw engine scores, including cached analysis.

# v3.0.0-rc.19

- Add Academy’s Patterns in reviewed games summary with concrete mating/checking/capturing-reply groups and flagged pawn moves. Counts use the selected side’s latest review for each game, without duplicate counts from reopening or reanalysis.
- Open the latest example directly at its reviewed move, then use Practice this mistake. Earlier saved cursors are replayed safely to the example; matching shorter reviews preserve fuller summaries.
- Exclude imports by default, ignore spectator reviews, and allow optional import inclusion. Derived summaries are bounded and can be cleared without deleting saved games/results/progress.
- Allow explicit review of paused saved history when live coaching is hidden; active native play remains hidden.

# v3.0.0-rc.18

- Reuse completed Stockfish reviews for matching moves, positions, engine and selected depth. Cached scores rebuild current classifications and teaching; earlier cursors can reuse a matching prefix.
- Analyze at selected depth always starts a fresh run. Saved analysis can be disabled or cleared without deleting games, results or Academy progress.
- Keep up to five completed reviews within a bounded local cache. Invalid data, failed saves, cancelled runs and mismatched branches/depths cannot substitute a cached review.
- Allow imported-game review when the live-coaching hide preference is enabled.

# v3.0.0-rc.17

- Add paste → preview → save PGN import under Saved games, with legal main-line validation before creating a separate saved record. Supports SAN, coordinate moves and older Chess Coach coordinate-arrow exports.
- Import standard-start games for replay/review, choose your review side, and preserve recorded players/results on complete re-export. Imported results never affect the bot-game record; replayed boards cannot start new moves or bots.
- Ignore comments/side lines while clearly describing the main-line scope. Reject malformed or ambiguous moves, contradictory results, unsupported variants/custom starts, stale previews and over-limit input. Storage failures leave existing records intact.
- Keep revisit feedback within the lesson’s responsive tools column.

# v3.0.0-rc.16

- Add two positional reply labs: compare an open-file exchange with seventh-rank entry, and handle a pawn challenge to a knight versus using a quiet reply to develop.
- Each branch asks for a plan before a board move. Knight/bishop branches accept multiple safe destinations; attacked squares name the actual attacker.
- Show Black’s legal recapture after the rook exchange so trading does not masquerade as winning material. Both branches are required for completion, and meaningful misses join Revisit concepts.

# v3.0.0-rc.15

- Correct insufficient-material detection when only kings and any number of bishops confined to the same square color remain, including promoted bishops. Previously the multi-bishop case only handled exactly two bishops.
- Add special-rule regressions for all four castling moves, attacked transit squares, lost castling rights, en passant expiry and discovered checks, all promotion types, repetition keys and draw thresholds.

# v3.0.0-rc.14

- Add Academy’s Revisit concepts list for meaningful misses in plan labs, reply labs and explanation checkpoints. Reopen due or upcoming concepts directly.
- Schedule a finished attempt with a miss for tomorrow; clean subsequent attempts move to 3, 7, 14 and 30 days. Unfinished missed attempts remain ready now, and completion checkmarks remain intact.
- Keep one miss per activity attempt, ignore selection/illegal-destination taps, preserve newer cross-tab schedules and show storage failures. Schedules stay local to this browser and do not alter teaching level or bot difficulty.

# v3.0.0-rc.13

- Add two Academy reply labs: predict a legal response to a knight fork or protected bishop skewer, then play the follow-up yourself.
- Each activity requires exploring two different opponent replies before completion. Wrong predictions and legal moves missing the exercise goal preserve the position for another attempt.
- Protect the bishop with an a4 pawn in the existing Skewers lesson, preventing the king from simply capturing the attacker.
- Make loading/worker regression fixtures follow the actual build version; record rc.12 live update and download verification.

# v3.0.0-rc.12

- Retry failed piece images once, then show accessible, readable backup pieces. Settings can retry images; changing themes also rebuilds them.
- Stage and validate offline downloads before replacing files; reject failed HTTP responses and mismatched HTML builds. Reuse the canonical offline page even with URL queries.
- Add visible offline readiness, download/repair and update controls. Updates wait for Load update instead of replacing an active game automatically.
- Add PNG home-screen icons and iPhone installation guidance while preserving charcoal/violet styling.

# v3.0.0-rc.11

- Added remembered Standard / Detailed / Deep review depths (10/12/14), restart and cancel controls, and actual searched-depth reporting. Live coaching and practice remain at depth 10.
- Added calculated continuation navigation on the review board: preview replies to the played move or the best line, step backward/forward, and tap SAN move buttons.
- Previews leave actual game moves, history and saves unchanged; illegal/terminal continuations stop safely. Changing moves or cancelling clears the preview.

# v3.0.0-rc.10

- Keep pieces and squares fully visible while Academy locks the board for a question or engine evaluation. Locked squares remain non-interactive.

# v3.0.0-rc.9

- Added four interactive Academy plan labs: spot a key square, choose a plan, then play a legal move achieving the goal. Several goals accept multiple moves.
- Added nine end-of-lesson reasoning checkpoints; new completion credit waits for a correct answer.
- Put lesson boards and activity panels side by side on desktop, with a stacked phone layout. Removed smooth navigation scrolling after fast-click testing exposed moving targets.
- Added saved-game names and search by name, opponent, color or difficulty. Names use separate metadata without rewriting game timelines.
- Added SAN PGN exports with preview/selectable text, correct player colors and results, and exports limited to the saved cursor.

# v3.0.0-rc.8

- Added remembered Quick / Standard / Extended mistake practice (1, 3 or 5 learner decisions), with recaps tied to the original tactical or positional issue.

- Replaced green brand accents with blue-violet while retaining charcoal surfaces, layout, board themes and semantic move-quality colors.
- Added remembered Foundations / Developing / Advanced / Expert teaching bands in Settings, with a link from game setup.
- Tailored live feedback, staged hints and review plans to the selected learner band; advanced bands add recognition/calculation tasks and longer legal engine lines within existing assistance permissions.
- Added opponent-difficulty practice context without treating the bot’s difficulty as the learner’s rating. Teaching bands are manual, not measured Elo or automatic skill estimates.

# v3.0.0-rc.7

- Added distinct game/Academy sounds, gesture-based audio startup, saved volume/mute preferences and a sound test with visible status.
- Reorganized navigation into Play, Academy, Saved games and Settings, with Coach / Moves / Review game panels.
- Added standard algebraic move notation and separate coaching cards for feedback, plans, tradeoffs and engine lines.
- Preserved single-move Undo/Redo, accuracy categories and hidden live review; adjusted board sizing for desktop and phone layouts.

# v3.0.0-rc.6

- Automatically save games on this device and reopen them from setup after refresh.
- Preserve color, bot setup, board, Undo/Redo cursor and supported draw claims.
- Reopen finished games for review without counting the result twice.
- Detect stale save revisions and offer a separate copy. Reject illegal or corrupt saves safely.

# v3.0.0-rc.5

- Personal mistake practice now continues through three learner decisions and Stockfish replies.
- Rejects unsound continuations without moving the board; summarizes decisions, attempts and losses.
- Handles terminal positions, cancellation and retrying an engine reply without recounting a move.

# v3.0.0-rc.4 (prepared locally)

- Added position-based plans and tradeoffs to live coaching, full-move hints and review.
- Added legal Stockfish continuations, with stale-PV and terminal-position guards.
- Names whose plan is being discussed and distinguishes teaching suggestions from calculated lines.
- Includes the rc.3 Academy promotion chooser.

# v3.0.0-rc.3

- Academy promotion challenges now require choosing Queen, Rook, Bishop or Knight.
- Incorrect choices keep the original position for another attempt; underpromotion feedback explains the knight check.
- Added Cancel and prevented extra moves after a completed challenge.

# v3.0.0-rc.2

- Undo and Redo navigate one move at a time. Continue game resumes the bot when needed.
- Automatic post-game review includes both accuracy percentages, clickable category counts and all move scores.
- Added Brilliant, Great, Book and Miss estimates alongside Best, Good, Inaccuracy, Mistake and Blunder.
- Hide live review/coaching during play with a remembered checkbox.
- Result records use separate game keys to prevent stale tabs from replacing totals.
- Corrected discovered attack with check; disabled terminal spectator controls.

# 3.0.0-rc.1

- Replace shallow local evaluations in live coaching and hints with a separate, unlimited-strength Stockfish analysis worker. Show depth and label analysis estimates honestly; show an error if analysis fails.
- Explain concrete replies that win exposed pieces or deliver mate. Name the piece and square, and add actual pawn control squares and piece targets.
- Preserve mate scores distinctly from centipawn changes. Handle checkmate before generic check commentary and avoid spurious losses when a forced mate is retained.
- Snapshot the game for review, cancel outdated work, clear old review results and disable navigation/practice while analysis starts. Use chess move numbering in detail panels.
- Clear coaching, analysis and promotion state when the game or history changes. Undo no longer leaves a stale checkmate message.
- Replace placeholder sequences for Opposition, King activity, Passed pawns, Rook endings, IQP, Outposts, Open files, Forks, Skewers and Discovered attacks with relevant positions and explanations.
- Add an explicit completion action to explanatory study lessons, including Pins. Keep personal-game exercises outside the 40-item curriculum counter and refresh drill totals immediately.
- Correct the Knight Fork puzzle's illegal starting position (Black's king was already in check from the white queen).
- Use one visible/exported application version, preserve the configured spectator speed, and explain blocked castling.
- Correct WhiteConfig/BlackConfig in exports when the human plays Black.
- Restore the missing icon referenced by the manifest and offline precache; rotate the service-worker cache version.
- Add dependency-free core/content regressions and record actual browser checks.

This candidate does not add calibrated Elo, saved-game recovery, an expanded promotion selector in Academy, or a new sound-settings interface. These remain separate work items.

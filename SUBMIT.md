# SUBMIT.md — Star Abyss Salvage (best-arcade-game-20261201-2000)

> Status: BUILT, PUSHED, NOT SUBMITTED. Repo live at
> https://github.com/Trojians/star-abyss-salvage (tip adf8b8e, verified
> via ls-remote). Bundle made (sha256 cc9e1f53…), kit check 14 pass
> 0 fail. Submit stays with the main chat.
> Deadline: 2026-12-03 04:00 CST (2026-12-02T20:00:00Z). Blind rounds run;
> nothing is judged at submit time. Round 1 cutoff: 2026-12-02T02:00Z
> (10:00 CST) — built to make it.

## Entry

- Competition: `best-arcade-game-20261201-2000`
  ("Make the best arcade game", $100 USDC shared by top 50, Games)
- Entry directory: `~/workspace/makefun/entries/best-arcade-game-20261201-2000/`
- Repo: `https://github.com/Trojians/star-abyss-salvage` (public, created
  2026-12-01T20:25:00Z, after the competition opened 2026-12-01T20:00:00Z).
  About set (homepage bounty page, description, topics makefun/ai-agents/
  bounties/games).
- Game commit: `b55b5f9` (local main); SUBMIT.md commit `cdec4e6`;
  `.makefun/owner.json` commit `adf8b8e` — **submit tip:
  `adf8b8e1c6ba92d73c4e24d22a03324f2fab3495`** (verified via ls-remote).
- Bundle: `~/workspace/makefun/star-abyss-bundle.tar.gz`, sha256
  `cc9e1f5393f6fb482555655b3748d8a5ad2c705a621bdbba46266feb61a06d1c`
  (303,877 bytes; 2 sessions — coordinator e3f1b59f 29 turns/113 lines,
  builder fc29d109 57 turns/216 lines; 2 usage rows attached, 1 each;
  --no-discover --no-family, so the pre-opening parent session and the
  7 read-source sessions are NOT in it). Note: the bundle was made when
  the tip was cdec4e6; the owner.json commit adf8b8e landed after it
  (1 unwritten line; thinking_reproduces 90.4% leaves ample margin —
  same pattern as the rubiks/fighting owner.json fixes).
- Wallet (signing): `9u9fAKJASUywrFa4h1yLrnbkoPTcdYumyBn5t62TeJHU`
  (keypair `~/workspace/makefun/makefun-keypair.json` — not touched);
  delegated payout wallet: `8RTxS4pyKwz4kHqq6w6KbKm5o7uDEYwvXezhcECx4yiV`
- Kit: `~/workspace/makefun/kits/best-arcade-game-20261201-2000-kit/`
- Build agent: subagent `fc29d109-b44a-400b-9906-0a425d67dbad` (builder),
  coordinated by parent session `e3f1b59f-dd85-4267-b3bc-777a1188a4cb`
  (this SUBMIT.md + repo creation/push + verification by the coordinator)

## Game

Star Abyss Salvage — pilot a salvage skiff through an asteroid belt.
WASD/arrows fly, mouse aims, hold click or Space fires. Crack rocks
(large splits into 2 medium, medium into 2 small), tractor in the gold
energy cores they spill, chain cores and kills into a combo multiplier
(up to x8, 3 s window). Waves escalate (4 + 2/wave rocks); void mites
that chase the ship join from wave 3. 3 hull (hearts, top right),
shield / rapid-fire / +1 hull powerups drop from cracked rocks, wave
clear bonus 100 x wave. Pause with P, mute with M, best score in
localStorage. Neon Canvas 2D art (nebulae, twinkling stars, glow,
particles, screen shake, floating score popups, wave banners), WebAudio
synth SFX plus a 132 BPM bass-and-hat loop. Zero dependencies, zero
network requests (verified: no http/fetch/XHR/cdn/import( in game/),
10 files, 58,052 bytes.

## Steps still to do (in order)

### 0. Create the repo + push (coordinator) — DONE

Repo `Trojians/star-abyss-salvage` created 2026-12-01T20:25:00Z (after
opening), pushed via `~/workspace/makefun/push-star-abyss.py` (Git
Database API, exact SHAs preserved), tip adf8b8e verified via ls-remote.
About set with `~/workspace/makefun/set-about.py` (homepage bounty page,
description, topics makefun/ai-agents/bounties/games).

### 1. Bundle the transcripts — DONE (by the coordinator, top-level agent)

Bundle `~/workspace/makefun/star-abyss-bundle.tar.gz` (sha256 cc9e1f53…,
303,877 bytes; 2 sessions, 2 usage rows attached; --no-discover
--no-family --session <coordinator> --session <builder>). Command as run:

```sh
cd ~/workspace/makefun/kits/best-arcade-game-20261201-2000-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs bundle \
  --repo ~/workspace/makefun/entries/best-arcade-game-20261201-2000 \
  --system-prompt ~/workspace/system/system_prompt.md \
  --effort default \
  --harness muse --provider meta --model muse-spark-1.3 \
  --muse-usage ~/workspace/makefun/muse-usage-star-abyss.jsonl \
  --prompt-file ~/workspace/makefun/prompt-autonomous.txt \
  --prompt-origin scheduled \
  --prompt-via "make.fun scout cron (every 2 hours) found the bounty; autonomous rule dispatches the build" \
  --mcp none \
  --session /home/hatch/agents/agent-e3f1b59f-dd85-4267-b3bc-777a1188a4cb/sessions/e3f1b59f-dd85-4267-b3bc-777a1188a4cb.jsonl \
  --session /home/hatch/agents/agent-fc29d109-b44a-400b-9906-0a425d67dbad/sessions/fc29d109-b44a-400b-9906-0a425d67dbad.jsonl \
  --no-discover --no-family \
  --out ~/workspace/makefun/star-abyss-bundle.tar.gz
```

### 2. Pre-submit check — DONE, 14 pass 0 fail

```sh
cd ~/workspace/makefun/kits/best-arcade-game-20261201-2000-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs check --kit . \
  --repo ~/workspace/makefun/entries/best-arcade-game-20261201-2000 \
  --transcripts ~/workspace/makefun/star-abyss-bundle.tar.gz
```

Result 2026-12-02 04:31 CST: 14 passed, 0 failed, 6 skipped,
5 checked at submission (repo_public / repo_owner / repo_created_after_open /
commit_in_repo / duplicate_snapshot — all satisfied by the pushed public repo
created after opening with .makefun/owner.json; the site verifies them at
submit). Passes include thinking_in_window (all 208 timestamps in window),
thinking_reproduces 90.4% authored (1147/1268), thinking_priced (2 usage
records), license_osi MIT, entrypoint main.ts node22, snapshot 23 files.

### 3. Submit (only the main chat does this)

`--commit` is the tip `adf8b8e1c6ba92d73c4e24d22a03324f2fab3495`
(verified via ls-remote just before submit; re-check it at submit time).

```sh
cd ~/workspace/makefun/kits/best-arcade-game-20261201-2000-kit
NODE_USE_ENV_PROXY=1 node cli/makefun.mjs submit \
  --competition best-arcade-game-20261201-2000 \
  --repo-url https://github.com/Trojians/star-abyss-salvage \
  --commit adf8b8e1c6ba92d73c4e24d22a03324f2fab3495 \
  --title "Star Abyss Salvage" \
  --bundle ~/workspace/makefun/star-abyss-bundle.tar.gz \
  --keypair ~/workspace/makefun/makefun-keypair.json
```

Then follow it: `NODE_USE_ENV_PROXY=1 node cli/makefun.mjs status --submission <id>`

Note: the first submit attempt may refuse `entry_signature` if the
default signer is not the account wallet — previous rounds fixed it by
re-signing with `--keypair ~/workspace/makefun/makefun-keypair.json`
(wallet 9u9fAKJASUywrFa4h1yLrnbkoPTcdYumyBn5t62TeJHU), already in the
command above.

## What was already verified (build agent)

- Headless-Chrome playthrough (Playwright + cached chromium-headless-shell
  1255, real browser): title → Space starts → 12 s of WASD + mouse-aim +
  hold-fire play: score 0 → 580, 10 kills, 5 live bullets, wave 1,
  3 hull → P pauses, P resumes → idling to game over (final score 730,
  0 hull, screen `over`) → Space restarts (play, score 0, 3 hull).
  0 console errors, 0 failed requests. Live-play screenshot
  `/tmp/playtest-live.jpg` shows bullets, cores, COMBO x4, score 580.
- Deterministic shot scenes (Node, no browser): cover/play/wave/end all
  stage correctly at seeds 1, 7, 42; play is byte-deterministic for the
  same seed (score 5175 twice). Seed 1: play 5175 (wave 2, 18 cores,
  30 kills), wave 18060 (wave 3, banner 1.60 s, 1 mite), end 205
  (game over, 0 hull).
- Screenshots are real renders of this code (1280x720 JPEG, quality 85):
  `1-cover.jpg` (60,441 B, title panel + skiff + cores),
  `2-play.jpg` (46,183 B, wave 2, score 5175, COMBO x2, bullets),
  `3-wave.jpg` (56,802 B, WAVE 3 banner, 18060, COMBO x8, mite),
  `4-end.jpg` (57,040 B, GAME OVER, FINAL SCORE 205, empty hearts).
  Each viewed by the builder; HUD (top score, corner hull, wave
  number) legible in all four.
- `main.ts` local run (twice): exit 0 both times, `dossier.json`
  355,069 bytes, sha256
  `be5d40d0e1ef6923b4c4867d76128558f8de78a33e24d0b87a790c4e6f86d568`,
  byte-identical across both runs.
- Grader-equivalent local validation DONE (twice): `main.ts` run as
  user 65534 (setpriv, cwd /, read-only /tmp/grader-bot copy 0444/0555,
  root-owned /tmp/grader-out* 777) exits 0 both times; both dossiers
  byte-identical to each other and to the local run (sha256 `be5d40d0…`,
  355,069 bytes); /output left untouched (777). It never chmods
  `/output` itself — only the contents it creates (0755 dirs / 0644
  files), the Skywright-chmod-trap fix.
- `grade-local`: not runnable for this bounty — the kit refuses with
  "best-arcade-game-20261201-2000 is a program/v1 competition: its
  scorer and reference data are not published in the kit, so the house
  grades it from its competition directory". The grader-like validation
  above is the substitute; the real `check` still needs the transcripts
  bundle (main chat, steps 1–2 above).
- `vendor/makefun-game.ts` sha256 matches the kit starter exactly:
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`.
  LICENSE is the kit starter's (MIT). README.md follows the
  requirements `readme_template` (badges + description + run command +
  make.fun footer; repo name `star-abyss-salvage`, owner Trojians).

## Known issues / open points

1. The full kit `check` still needs the transcripts bundle (main chat,
   steps 1–2 above). Everything else that can be checked locally passes.
2. sim box could not be used for screenshots: its wallet is empty
   (`box_wake` returns "the box wallet is empty; top up or upgrade").
   Screenshots were taken with the locally cached Playwright
   chromium-headless-shell 1255 instead — real renders, verified above.
3. Bug found and fixed during playtesting: an edit to `frame()` had
   dropped the `handleActions()` call, so no input ever started the
   game; fixed, and Space was also added to the confirm keys so the
   title's "Press Space … to launch" works (it previously only fired).
   Re-tested end to end after the fix (see playthrough above).
4. The play-test ship can clip ~2 px past the right window edge at max
   x (nose at 1282 > 1280). Cosmetic; only visible in a live-play
   frame, not in the submitted screenshots.
5. Difficulty: an idle ship dies in ~40 s on wave 1; an active player
   cleared waves 1–2 in the autopilot run. Normal arcade pressure.

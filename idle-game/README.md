# Pixel Tycoon

A retro 8-bit idle tycoon game in the AdVenture Capitalist mould: buy businesses, run them, hire managers to automate them, reset for a permanent bonus. It runs in the browser with no build step. Open `index.html`, or serve the folder with `python3 -m http.server`.

## How it plays

| System | Rule |
|---|---|
| Businesses | 10 of them, from Gumball Machine ($4) to Moon Base ($30B). Each costs more for every unit you own (×1.07–1.15 per unit). Click one to run a cycle. |
| Milestones | Owning 10/25/50/100/200/300/400 of a business doubles its speed. 500–1000 doubles its profit. Nothing beyond 1000. |
| Combo | When every business reaches 25/50/100/… units, all profit doubles. |
| Managers | Run a business forever, offline too. |
| Upgrades | 77 cash upgrades (×3 or ×5 profit). You lose them on reset. |
| Bonus token | Appears every 1–3 min. Gives either FRENZY (×7 profit for 30s) or a lump-sum payout. |
| Prestige ("Insert Coin") | Reset to earn **Quarters** = 150 × ∛(all-time earnings / 10¹³). Each unspent quarter gives +2% profit. |
| Arcade Perks | Permanent perks that cost quarters. Spending quarters also removes their bonus, so buying a perk is a trade-off. |
| Buy modes | x1 / x10 / x100 / NEXT (up to the next milestone) / MAX. |
| Saves | Autosaves every 5s to localStorage. Export/import as text. Offline earnings are paid when you come back. |

Keys: `1`–`0` run a business, `B` cycles the buy amount.

## Research: what worked and what failed in idle games

Sources are listed at the bottom. Two design write-ups (GameAnalytics/Kolibri and Global Games Forum/Hyper Hippo) were blocked by the build environment's network policy. Only their search snippets were read, so those points are weaker evidence.

**What succeeded**
- **AdVenture Capitalist.** About 50M downloads. It reached Kongregate's all-time top 10 in under a year. The developer credits short sessions where "in 20 or 30 seconds you can make some strategic choices", and a broad "get rich" fantasy.
- **Cookie Clicker.** It was written in one evening and reached about 200k players/day within a month. Its creator later went full-time on it through Patreon.
- **Melvor Idle.** A premium game ($9.99 plus expansions), about 90% positive across roughly 16k Steam reviews. It shows that a game with no ads and a one-time price can work in this genre. Sales estimates vary about 3× between trackers, so treat them loosely.

**What failed, or drew the most complaints**
- **Monetization pressure.** AdVenture Communist sits at about 6.4/10 on Steam (3,017 positive / 1,620 negative). Monetization is the top negative theme by a wide margin, and intrusive ads come up for players who don't pay.
- **Prestige that feels like a chore.** This is the most common complaint across idle-game reviews: small benefits, and having to rebuy core upgrades by hand after every reset.
- **Progression walls and grind.** Long stretches with no visible progress read to players as the game "disrespecting their time".
- **Weak offline progress.** If the game has to stay open, it isn't really idle.
- **Content running out.** Hyper Hippo itself shut down Vacation Tycoon (Dec 2025) and RuneScape: Idle Adventures, and laid off 27% of staff. The search results don't give the causes, so I can't attribute those to design.

**How that shaped this build**
- **Choices every 20–30s.** The bonus token, the NEXT buy mode and the milestone bars make each short check-in a decision.
- **Prestige pays off fast.** The first prestige becomes available around 10 minutes in, and the UI states the exact multiplier you'd get ("profit x2.4"). The Loyal Staff perk removes the rehire-managers chore.
- **Full offline earnings**, with a welcome-back summary.
- **No ads, no IAP, no timers that gate content.**
- **Pacing was tuned with a bot, not by feel** (see below).

## Balance: measured, not guessed

`node tools/sim.js <hours> <prestigeRatio>` runs a greedy bot that plays perfectly and never stops. It buys whatever pays back fastest and prestiges whenever doing so would double its quarters. The runs led to three changes:

1. **Later managers were too expensive.** The original costs (×1.6 per tier) stalled the bot for 1.5 hours with cash piling up. Managers are now relatively cheaper for later businesses.
2. **Runaway growth.** With square-root prestige and ×3 milestones that never stopped, quarters went from 1.4k to 2.8 trillion between hours 3.5 and 6. All upgrades were bought by hour 6, so the game was effectively over in an afternoon.
3. **The fix.** Prestige now uses a cube root, milestones give ×2 and stop at 1000 units, and upgrade tiers are steeper. Current bot results:

| Time (perfect play) | Event |
|---|---|
| 17 min | First prestige (+10 quarters) |
| ~1–2 h | Each prestige roughly doubles quarters |
| ~7 h | 4k quarters |
| ~35 h | 44 of 77 upgrades bought, run length several hours |

A real player is slower than the bot, which plays nonstop, so a human should get days of progression. That is still untested on people. **Playtesting is the next step:** where players quit is the only data that matters for retention.

## Known limitations

- No sound beyond simple synth blips, and no music.
- Saves live in browser storage only, with no cloud sync. Two open tabs will overwrite each other's saves.
- Bonus tokens only spawn while the tab is visible.
- No achievements and no events or extra worlds yet. AdCap keeps players with Moon/Mars worlds and limited-time events.

## Files

- `core.js`: all game rules and maths, with no DOM code, so it can be tested in Node.
- `ui.js`: rendering, input, sound, save/load.
- `sprites.js`: hand-drawn 12×12 pixel sprites as text maps.
- `style.css`, `index.html`
- `tools/test.js`: core unit tests (`node tools/test.js`).
- `tools/sim.js`: balance simulator.

## Sources

- [Hyper Hippo's Tristan Rattink on why AdVenture Capitalist is still here (PocketGamer.biz)](https://www.pocketgamer.biz/hyper-hippos-tristan-rattink-on-why-adventure-capitalist-is-still-here-after-5-years)
- [AdVenture Capitalist on its 6th year (Pocket Gamer)](https://www.pocketgamer.com/adventure-capitalist/adventure-capitalist-on-its-6th-year-a-walk-down-memory-lane/)
- [Player-first decade of success (Techcouver)](https://techcouver.com/2022/10/13/game-studio-player-first-decade-success/)
- [Hyper Hippo lays off over a quarter of staff (PocketGamer.biz)](https://www.pocketgamer.biz/adventure-capitalist-dev-hyper-hippo-lays-off-over-a-quarter-of-staff)
- [Vacation Tycoon sunset FAQ](https://screenzilla.helpshift.com/hc/faq/522-vacation-tycoon-sunset-faq)
- [RuneScape: Idle Adventures shutdown (MMOs.com)](https://mmos.com/news/runescape-idle-adventures-shut-may-15th)
- [AdVenture Communist on Steam](https://store.steampowered.com/app/462930/AdVenture_Communist) / [review analysis (Vaporlens)](https://vaporlens.app/app/462930/ad_venture_communist/stats/analysis)
- [Cookie Clicker (Wikipedia)](https://wikipedia.com/wiki/Cookie_Clicker) / [Incremental game (Wikipedia)](https://www.wikipedia.org/wiki/Idle_game)
- [Melvor Idle on Steam](https://store.steampowered.com/app/1267910) / [estimates (SteamDB)](https://steamdb.info/app/1267910)
- Idle-game review summaries: [IdleOn](https://vaporlens.app/app/1476970/idle_on.md), [NGU Idle](https://vaporlens.app/app/1147690/ngu_idle.md), [Idle Pixel Fantasy](https://vaporlens.app/app/3916620/idle_pixel_fantasy)
- [Idle game design lessons from AdVenture Capitalist (Global Games Forum)](https://www.globalgamesforum.com/ctv/idle-game-design-lessons-from-developing-adventure-capitalist) (snippet only)
- [Eight lessons from Kolibri Games (GameAnalytics)](https://www.gameanalytics.com/blog/making-a-hit-idle-game-eight-lessons-from-kolibri-games) (snippet only)

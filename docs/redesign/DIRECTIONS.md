# Two redesigns: directions

Written before looking at any current screenshot, `design-refs/` or past design doc.

What the app really is: the fan's national team never plays together. Its players are spread over 62 American
teams and play while the fan sleeps. No logos and no photos may be used.

## A · Dressing room (`redesign-a`)

**Idea.** Your country's players hang their sweaters in one room. Every player is the back of the shirt he wore
last night: name, number, his team's colours. It is how a fan recognises a player with no face and no logo.

**The one memorable element.** The drawn sweater, one shape system at every size:
- a player: his name and number (long sleeves in the NHL, a tank top in the NBA, so the league needs no label);
- a game: two team shirts whose *numbers are the score*;
- a team anywhere (tables, bracket, lists): a thumbnail shirt instead of a logo or a stripe.
The shirt is the one worn that night: NHL visitors in white, NBA home teams in white, so the two sides never clash.

**Why this app.** Nationality first: the page is a squad, not a list of games. Players who did not play lie folded on
the bench with the last thing they did, so a morning with nobody on the ice still shows the team.

- Colour: painted locker-room wall `wall` mint-green, `paint` pine for type and controls, `bench` wood for the
  bench plank only, `ink`, `tape` white, `horn` red for live. The shirts bring every other colour.
- Type: a block face for shirts and big figures, a plain wide-range grotesque for everything read.
- Layout: a steel rail across the page, shirts hanging from it two abreast on a phone (one large when alone), one
  long rail on a desktop. Text hangs centred under its shirt; lists and tables are left aligned.
- Navigation: a tab bar at the thumb (Last night, Tables, Search, Settings), a side rail on a desktop. Days: arrows, a
  sideways swipe, and a month calendar behind the date.
- Motion: one moment, the shirts swing to rest when a night opens.

## B · Overnight (`redesign-b`)

**Idea.** For this fan the games happen *during the night*. The page is that night: the sky from this morning's
dawn back to last evening's dusk, with each game at the hour it was played where the fan lives.

**The one memorable element.** The sky as a time axis. Scroll down and you go back in time, through dawn, deep night,
dusk, daylight and into the night before. On a desktop a night is a panorama, dusk at the left and dawn at the right.
Your players are its stars, and *brightness is performance*: how good his night was against his own average.
A player's last ten games are his constellation.

**Why this app.** It only makes sense for someone in another time zone from the league. And the first line answers
the morning question as a sentence: "Merzlikins made 31 saves and won. Silovs sat out."

- Colour: real sky by hour, no purple: `day` pale blue, `dawn` apricot, `twilight` steel, `night` blue-black, `dusk`
  brick; `star` warm white and gold for yours.
- Type: one family, big and soft for the sentence, tabular for figures. No cards and no boxes: text sits on the sky.
- Layout: the hour on the left, the event beside it (phone); hour columns across (desktop). Other games are faint
  stars on the same axis, lit on request.
- Navigation: no pages for days at all, one continuous scroll. One floating capsule: the night you are in (opens a
  calendar), Tables, Find. Find is the hub: players, teams, days, settings from one field.
- Tables: the playoff line is the horizon. Teams above it are in the sky, the rest below ground.
- Motion: one moment, the stars come out when a night opens.

## Checked against "would it fit any sports app?"

First drafts that failed and were dropped: big-number stat cards on team colours (any score app), a newspaper front
page (any news app), a teletext page (charming, but it says "retro", not "ours").

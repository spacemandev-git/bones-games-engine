#!/usr/bin/env node
// judge/tasks.mjs OUT: writes TASK.md into every kit. A judge is a fresh model call that is told only: read KIT/TASK.md and do it.
import fs from 'node:fs'
const out = process.argv[2]
const LEGEND = `## How to read the pictures
They are drawn plainly on purpose, all by the same program. Dark = solid (wall, rock, ground). Light = open floor, or sky when seen from the side. Light blue = shallow water (slows). Grey-beige = rubble (slows). Brown cell = a door that stands open. Deep blue = deep water, dark green = trees, grey = boulders: all solid.
Green disc = start. Magenta disc with a white centre = goal. Red disc = foe. Larger dark red disc = guard. Blue diamond = key. Black square with a blue centre = locked gate: it opens only for who has the key. Black square with a white dot = one-way door: one passes it only towards the side where the dot is. Gold square = chest or other loot. Small gold dot = coin. Purple flag = checkpoint.
Seen from the side: a thin brown bar = a plank (one can jump up through it and stand on it); red spikes = thorns (touching them hurts, one begins again). A long stage is cut into strips that follow each other from top to bottom. The hero runs 7.3 cells a second, gets up steps of at most 3 cells and jumps over gaps of at most 5 cells; it cannot climb or jump off walls. A stage with the words STRONGER HERO above it (in round one: a stage of four strips) is for a stronger hero: steps of 5 cells, gaps of 7.
An orange line, where there is one, is the way a tester took to win; numbered frames are six moments on that way, with the tester as a bright green disc with a black rim.`
const RULES = `## Rules
Read every picture yourself, at full size, with the Read tool. Read nothing else on this machine: no other folder, no other file. Start no agents. Write nothing but the one answer file. You do not know who or what made any level, and you should not guess at it.`
const sense = side => `# Do these levels make sense?
You are a hard but fair playtester. In this folder are pictures of levels for a 2D game, ${side ? 'platform stages seen from the side' : 'floors of dungeons, crypts and caves and small islands seen from above, for a roguelike: a start, a goal, often a key and a locked gate, foes, sometimes chests'}. Some are fine. Some may be broken or badly made. Nothing marks which.
${LEGEND}
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","can_win":true,"faults":[{"kind":"cannot_win","what":"one sentence that points at the place"}],"sense":4,"place":"one sentence: what is this place, as a player would say it"}
kinds: "cannot_win" (the goal cannot be reached, or a key cannot be had before its gate), "unreachable_thing" (a thing lies where nobody gets), "unfair_start" (danger before the player can do anything), "no_structure" (no rooms or no choice at all, or the same room again and again), "empty" (large parts where nothing is), "other", and "taste" for what is a matter of taste only.
"faults" is [] when nothing is wrong. Name a fault only when you can point at it in the picture. "sense" is 1 (nonsense) to 5 (everything has a reason).
${RULES}`
const pairs = `# Which of the two would you rather play again?
In this folder each picture shows two levels for the same kind of 2D game, A on the left and B on the right. Of each you see the whole map with the way a tester took to win, and below it six moments on that way. Imagine you have played both for two minutes.
${LEGEND}
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","again":"A","sure":2,"why":"one sentence","more_to_find":"B","fault_A":"","fault_B":"a fault you can point at, or empty"}
"again": which one you would rather play again. "sure": 1 (a coin toss) to 3 (clearly). "more_to_find": which one has more worth exploring off the tester's way.
Judge the level, not the drawing: both are drawn by the same plain program. Size alone is no merit.
${RULES}`
const say = `# One sentence for each level
In this folder are ten levels that one level generator made from ten seeds. A friend will later get the same ten pictures under other names and in another order, and must find each one by your sentence alone.
${LEGEND}
## What to write
For each picture one line of JSON into the answer file, the name of the picture without .png as id:
{"id":"ABCD","sentence":"what a player would remember of this level and not of the other nine"}
Write as a player remembers a place ("the one with the lake between start and key"), not as a surveyor: no counting of cells, no coordinates, no "third room from the left". Then add one last line: {"id":"ALL","alike":3,"why":"one sentence"} where "alike" is 1 (ten different places) to 5 (ten bowls of the same oatmeal).
${RULES}`
const find = `# Find each level by its sentence
In this folder are ten levels that one level generator made, and a file SENTENCES.md with ten numbered sentences that somebody wrote about them, one for each, in another order. Find the picture each sentence means.
${LEGEND}
## What to write
For each sentence one line of JSON into the answer file: {"n":1,"id":"ABCD","sure":2} with the name of the picture without .png, and "sure" from 1 (a guess) to 3 (certain). Use every picture once.
You may read SENTENCES.md in this folder as well.
${RULES}`
for (const k of fs.readdirSync(out)) { const t = k.startsWith('sense') ? sense(k.includes('side')) : k.startsWith('pairs') ? pairs : k.endsWith('-say') ? say : find; fs.writeFileSync(`${out}/${k}/TASK.md`, t + '\n') }
console.log('written')

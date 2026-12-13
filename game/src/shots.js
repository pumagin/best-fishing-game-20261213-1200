// shots.js — ?shot= staging for screenshots: each scene sets up a real game
// state (a hooked king salmon mid-surge, a trophy catch card, a stocked log)
// and freezes it, so screenshots are honest renders of the game's own code.

import { SPECIES } from './species.js';
import { newFight } from './fight.js';
import { recordCatch } from './state.js';

function fakeCatch(id, kg, value, trophy = false) {
  return { species: SPECIES.find((sp) => sp.id === id), kg, value, trophy };
}

export function stageShot(game, name) {
  const s = game.state;
  game.frozen = true;
  if (name === 'cover') {
    // Golden hour, line out, bobber down, a fish circling the bait.
    s.clock = 0.72;
    s.day = 3;
    s.coins = 214;
    s.spot = 1;
    s.gear = { rod: 1, line: 1, bait: 1 };
    for (const c of [fakeCatch('bass', 2.4, 17), fakeCatch('trout', 1.3, 8),
      fakeCatch('perch', 0.6, 2), fakeCatch('pike', 3.1, 25)]) {
      recordCatch(s, c);
    }
    game.mode = 'waiting';
    game.cast = { x: 838, y: 452, power: 0.68 };
    game.bite = { state: 'nibbling', time: 1, nibblesLeft: 1, nibbleGap: 9, window: 0.85, dip: 0.5 };
    game.hint = 'Something is tasting the bait… wait for the plunge!';
  } else if (name === 'fight') {
    // Mid-fight with a king salmon about to bolt.
    s.clock = 0.1;
    s.day = 2;
    s.coins = 96;
    s.spot = 2;
    s.gear = { rod: 1, line: 1, bait: 1 };
    recordCatch(s, fakeCatch('catfish', 4.2, 25));
    recordCatch(s, fakeCatch('carp', 2.8, 8));
    game.mode = 'fight';
    game.cast = { x: 905, y: 452, power: 0.8 };
    game.fight = newFight(fakeCatch('salmon', 7.6, 106), game.stats(), 34);
    game.fight.distance = 21;
    game.fight.tension = 74;
    game.fight.mood = 'surge-warn';
    game.fight.moodTime = 9;
    game.lean = 0.85;
    game.hint = 'Hold SPACE to reel — let go when it bolts!';
  } else if (name === 'catch') {
    s.clock = 0.42;
    s.day = 4;
    s.coins = 388;
    s.spot = 0;
    s.gear = { rod: 2, line: 1, bait: 2 };
    for (const c of [fakeCatch('bluegill', 0.4, 1), fakeCatch('koi', 1.5, 62, true),
      fakeCatch('bass', 3.0, 21)]) {
      recordCatch(s, c);
    }
    game.mode = 'catch';
    game.catchCard = { caught: fakeCatch('koi', 1.5, 62, true), isNew: true, isBest: true };
    game.cast = null;
    game.hint = '';
  } else if (name === 'log') {
    s.clock = 0.88;
    s.day = 5;
    s.coins = 512;
    s.spot = 2;
    s.gear = { rod: 2, line: 2, bait: 2 };
    const haul = [
      ['bluegill', 0.5], ['perch', 0.8], ['carp', 3.9], ['trout', 1.9],
      ['bass', 3.4], ['pike', 5.2], ['catfish', 6.8], ['koi', 1.2],
      ['moonfish', 1.1], ['eel', 2.6],
    ];
    for (const [id, kg] of haul) {
      const sp = SPECIES.find((x) => x.id === id);
      recordCatch(s, fakeCatch(id, kg, Math.round(kg * sp.value)));
      recordCatch(s, fakeCatch(id, kg * 0.6, Math.round(kg * sp.value * 0.6)));
    }
    s.creel = s.creel.slice(0, 4);
    game.mode = 'log';
    game.cast = null;
    game.hint = '';
  }
  game.refreshSchool();
}

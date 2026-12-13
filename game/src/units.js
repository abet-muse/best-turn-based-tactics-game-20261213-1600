// units.js — unit creation, the damage forecast and combat resolution. The
// forecast is shown to the player before a strike is confirmed, and the same
// numbers drive resolution, so what the panel promises is what happens (the
// only uncertainty is the hit roll itself, which the panel states openly).

import { CLASSES, PLAYER_ROSTER, ENEMY_ROSTER } from './config.js';
import { terrainAt, manhattan } from './board.js';
import { rollPercent } from './random.js';

let nextUnitId = 1;

export function createUnit(clsKey, name, col, row, side) {
  const cls = CLASSES[clsKey];
  return {
    id: nextUnitId++,
    clsKey,
    cls,
    name,
    col,
    row,
    side,
    hp: cls.hp,
    alive: true,
    acted: false,
    moved: false,
    skillUsed: false,
    defDown: 0,
  };
}

export function createStartingUnits() {
  nextUnitId = 1;
  const units = [];
  for (const [clsKey, name, col, row] of PLAYER_ROSTER) units.push(createUnit(clsKey, name, col, row, 'player'));
  for (const [clsKey, name, col, row] of ENEMY_ROSTER) units.push(createUnit(clsKey, name, col, row, 'enemy'));
  return units;
}

// The initiative order shown in the turn-order bar: fastest first, players win
// ties so the bar reads Banner-then-Horde inside each speed step.
export function turnOrder(units) {
  return units
    .filter((u) => u.alive)
    .slice()
    .sort((a, b) => (b.cls.spd - a.cls.spd) || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
}

// Damage and hit chance of attacker -> defender, honouring the defender's
// terrain evasion and defence (and a Sunder defence break). Skills adjust the
// numbers: Sunder hits harder and breaks defence, Pierce ignores half defence,
// Volley and Ember Nova splash, Crush is a brute's heavy blow.
export function forecast(attacker, defender, skill = null) {
  const defTerrain = terrainAt(defender.col, defender.row);
  const atkTerrain = terrainAt(attacker.col, attacker.row);
  let power = attacker.cls.atk;
  let defence = Math.max(0, defender.cls.def - (defender.defDown || 0));
  let splash = 0;
  if (skill === 'Sunder') { power += 4; }
  if (skill === 'Pierce') { defence = Math.floor(defence / 2); }
  if (skill === 'Crush') { power += 3; }
  if (skill === 'Volley') { splash = Math.ceil((power - defence) / 2); }
  if (skill === 'Ember Nova') { power += 2; splash = Math.ceil((power - defence) / 2); }
  const dmg = Math.max(1, power - defence);
  let hit = 90 - (defTerrain ? defTerrain.evade : 0);
  if (atkTerrain && atkTerrain.rangeBonus > 0 && attacker.cls.maxR >= 2) hit += 10;
  if (manhattan(attacker.col, attacker.row, defender.col, defender.row) === 1 && defender.clsKey === 'brute') hit -= 5;
  hit = Math.max(35, Math.min(100, hit));
  const crit = skill === 'Sunder' ? 15 : 5;
  return { dmg, hit, crit, splash, skill, lethal: dmg >= defender.hp };
}

// Resolve one strike. Returns an event list the renderer turns into floating
// text: the main hit (or a MISS that names the terrain that saved the target),
// splash damage on neighbours for Volley / Ember Nova, and any falls.
export function resolveStrike(state, attacker, defender, skill, rng) {
  const events = [];
  const fc = forecast(attacker, defender, skill);
  const hitRoll = rollPercent(rng, fc.hit);
  if (!hitRoll) {
    const defTerrain = terrainAt(defender.col, defender.row);
    const reason = defTerrain && defTerrain.evade >= 30 ? 'forest cover!' : defTerrain && defTerrain.evade > 0 ? 'terrain cover!' : 'dodged!';
    events.push({ type: 'miss', unit: defender, text: `MISS — ${reason}` });
    return events;
  }
  const crit = rollPercent(rng, fc.crit);
  const dmg = crit ? Math.ceil(fc.dmg * 1.5) : fc.dmg;
  defender.hp -= dmg;
  events.push({ type: 'damage', unit: defender, text: crit ? `CRIT ${dmg}!` : `-${dmg} HP`, amount: dmg });
  if (skill === 'Sunder') {
    defender.defDown = 2;
    events.push({ type: 'note', unit: defender, text: 'DEF broken!' });
  }
  if (defender.hp <= 0 && defender.alive) {
    defender.hp = 0;
    defender.alive = false;
    events.push({ type: 'fall', unit: defender, text: `${defender.name} falls!` });
  }
  if (fc.splash > 0) {
    for (const other of state.units) {
      if (!other.alive || other === defender || other.side !== defender.side) continue;
      if (manhattan(defender.col, defender.row, other.col, other.row) !== 1) continue;
      other.hp -= fc.splash;
      events.push({ type: 'damage', unit: other, text: `splash -${fc.splash}`, amount: fc.splash });
      if (other.hp <= 0 && other.alive) {
        other.hp = 0;
        other.alive = false;
        events.push({ type: 'fall', unit: other, text: `${other.name} falls!` });
      }
    }
  }
  return events;
}

// A cleric's Mend: restores HP to one ally, never above the class maximum.
export function resolveHeal(healer, target) {
  const amount = Math.min(9, target.cls.hp - target.hp);
  target.hp += amount;
  return [{ type: 'heal', unit: target, text: `+${amount} HP`, amount }];
}

// Which skill (if any) a unit may still use this battle from where it stands:
// its class special, once per unit per battle, when a valid target exists.
export function usableSkill(state, unit, attackable, healable) {
  if (unit.skillUsed) return null;
  if (unit.clsKey === 'cleric') return healable.length > 0 ? 'Mend' : null;
  return attackable.length > 0 ? unit.cls.skill : null;
}

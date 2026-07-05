/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Player, CollisionRect, GameMap, Position, PlayerColor } from '../types';
import { gameAudio } from '../audio';

// Bulletproof circle-to-rectangle collision check
export function checkCollision(x: number, y: number, r: number, walls: CollisionRect[]): boolean {
  for (const wall of walls) {
    const closestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
    const closestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));

    const dx = x - closestX;
    const dy = y - closestY;
    const distSqr = dx * dx + dy * dy;
    if (distSqr < r * r) {
      return true;
    }
  }
  return false;
}

// Slidable 2D movement against walls
export function movePlayer(
  player: Player,
  dx: number,
  dy: number,
  speed: number,
  walls: CollisionRect[],
  venting: boolean
): Player {
  if (venting || !player.isAlive) {
    return { ...player, vx: 0, vy: 0, isMoving: false };
  }

  // Calculate movement vector
  let vx = dx * speed;
  let vy = dy * speed;

  // Normalize diagonal speed
  if (dx !== 0 && dy !== 0) {
    const length = Math.sqrt(vx * vx + vy * vy);
    vx = (vx / length) * speed;
    vy = (vy / length) * speed;
  }

  const radius = 15;
  let newX = player.x;
  let newY = player.y;

  // Move along X axis and resolve collision
  if (vx !== 0) {
    const tempX = player.x + vx;
    if (!checkCollision(tempX, player.y, radius, walls)) {
      newX = tempX;
    } else {
      // Try sliding with smaller steps
      const sign = Math.sign(vx);
      let slideX = player.x;
      for (let s = Math.abs(vx); s > 0; s -= 1) {
        if (!checkCollision(player.x + s * sign, player.y, radius, walls)) {
          slideX = player.x + s * sign;
          break;
        }
      }
      newX = slideX;
    }
  }

  // Move along Y axis and resolve collision
  if (vy !== 0) {
    const tempY = player.y + vy;
    if (!checkCollision(newX, tempY, radius, walls)) {
      newY = tempY;
    } else {
      // Try sliding with smaller steps
      const sign = Math.sign(vy);
      let slideY = player.y;
      for (let s = Math.abs(vy); s > 0; s -= 1) {
        if (!checkCollision(newX, player.y + s * sign, radius, walls)) {
          slideY = player.y + s * sign;
          break;
        }
      }
      newY = slideY;
    }
  }

  const isMoving = vx !== 0 || vy !== 0;
  const facingLeft = vx < 0 ? true : vx > 0 ? false : player.facingLeft;

  return {
    ...player,
    x: newX,
    y: newY,
    vx,
    vy,
    isMoving,
    facingLeft,
  };
}

// Tick down kill cooldowns
export function updateCooldowns(players: Player[], dt: number): Player[] {
  return players.map((p) => {
    if (p.role === 'impostor' && p.isAlive && p.killCooldown > 0) {
      return { ...p, killCooldown: Math.max(0, p.killCooldown - dt) };
    }
    return p;
  });
}

// Core AI controller for standard NPCs
export function updateNPCs(
  players: Player[],
  map: GameMap,
  localPlayerId: string,
  dt: number,
  sabotageActive: 'reactor' | 'o2' | 'lights' | 'doors' | null,
  onKill: (impostor: Player, victim: Player) => void,
  onReport: (reporter: Player, deadBody: Player) => void,
  onSolveSabotage?: () => void
): Player[] {
  return players.map((bot) => {
    if (!bot.isBot || !bot.isAlive || bot.venting) {
      return bot;
    }

    const walls = map.walls;
    const speed = 2.4; // Bots walk slightly slower than player to keep gameplay balanced
    let { x, y, patrolTarget, activityTimer, botActionCooldown } = bot;

    // Tick cooldowns
    activityTimer = Math.max(0, activityTimer - dt);
    botActionCooldown = Math.max(0, botActionCooldown - dt);

    // 1. SCAN FOR DEAD BODIES (Crew and Impostors both report bodies to be smart!)
    const visibleBodies = players.filter((p) => !p.isAlive && p.isAlive === false); // Just verify dead state
    for (const body of visibleBodies) {
      const dx = bot.x - body.x;
      const dy = bot.y - body.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 260 && botActionCooldown === 0) {
        onReport(bot, body);
        return { ...bot, botActionCooldown: 10 };
      }
    }

    // 2. IA IMPOSTOR: Search isolated crewmates to kill!
    if (bot.role === 'impostor') {
      // Find the nearest alive crewmate
      const victims = players.filter((p) => p.isAlive && p.role === 'crewmate');
      let bestVictim: Player | null = null;
      let minDist = 9999;

      victims.forEach((v) => {
        const dx = bot.x - v.x;
        const dy = bot.y - v.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
          minDist = dist;
          bestVictim = v;
        }
      });

      // Check if the best victim is isolated (no other alive player nearby)
      if (bestVictim) {
        const victimObj = bestVictim as Player;
        const othersNear = players.filter(
          (p) => p.id !== bot.id && p.id !== victimObj.id && p.isAlive && Math.hypot(p.x - victimObj.x, p.y - victimObj.y) < 320
        );

        const isIsolated = othersNear.length === 0;

        if (isIsolated && minDist < 350) {
          // Stalk the victim!
          patrolTarget = { x: victimObj.x, y: victimObj.y };
          activityTimer = 1.0; // Stay focused

          // If within kill range (60px) and cooldown is zero: KILL!
          if (minDist < 60 && bot.killCooldown <= 0) {
            onKill(bot, victimObj);
            // After killing, set action cooldown, pick a fast escape target
            const otherRooms = map.rooms.filter((r) => r.name !== 'Lago de Lava');
            const escapeRoom = otherRooms[Math.floor(Math.random() * otherRooms.length)];
            return {
              ...bot,
              killCooldown: 25, // resets standard cooldown
              patrolTarget: { x: escapeRoom.x + escapeRoom.w / 2, y: escapeRoom.y + escapeRoom.h / 2 },
              activityTimer: 8.0,
              isMoving: true,
            };
          }
        }
      }
    }

    // 3. IA PATROL / WAYPOINT NAVIGATION
    // Pick new target room or task box if previous timer expired
    if (!patrolTarget || activityTimer <= 0) {
      // Check if there is an active sabotage first (crewmate response)
      let sabotageTarget: Position | null = null;
      if (sabotageActive && sabotageActive !== 'doors' && bot.role === 'crewmate') {
        if (sabotageActive === 'reactor' && map.type === 'polus') {
          sabotageTarget = { x: 300, y: 1400 };
        } else if (sabotageActive === 'o2' && map.type === 'polus') {
          sabotageTarget = { x: 350, y: 250 };
        } else if (sabotageActive === 'lights' && map.type === 'airship') {
          sabotageTarget = { x: 900, y: 1100 };
        }
      }

      if (sabotageTarget) {
        patrolTarget = sabotageTarget;
        activityTimer = 12.0; // High timer limit to fix sabotage
      } else {
        const chooseTask = Math.random() < 0.6 && bot.role === 'crewmate';
        if (chooseTask && map.tasks.length > 0) {
          // Pick a random task box
          const targetTask = map.tasks[Math.floor(Math.random() * map.tasks.length)];
          patrolTarget = { x: targetTask.x, y: targetTask.y };
          activityTimer = 10.0 + Math.random() * 5; // Walk timer limit
        } else {
          // Pick a random room center
          const allowedRooms = map.rooms.filter((r) => r.name !== 'Lago de Lava');
          const targetRoom = allowedRooms[Math.floor(Math.random() * allowedRooms.length)];
          patrolTarget = {
            x: targetRoom.x + 40 + Math.random() * (targetRoom.w - 80),
            y: targetRoom.y + 40 + Math.random() * (targetRoom.h - 80),
          };
          activityTimer = 8.0 + Math.random() * 4;
        }
      }
    }

    // Move towards patrol target
    const tx = patrolTarget.x - x;
    const ty = patrolTarget.y - y;
    const distToTarget = Math.sqrt(tx * tx + ty * ty);

    let vx = 0;
    let vy = 0;
    let isMoving = false;

    if (distToTarget > 15) {
      const dx = tx / distToTarget;
      const dy = ty / distToTarget;

      // Apply collision sliding
      const updatedBot = movePlayer(bot, dx, dy, speed, walls, false);
      x = updatedBot.x;
      y = updatedBot.y;
      vx = updatedBot.vx;
      vy = updatedBot.vy;
      isMoving = updatedBot.isMoving;
    } else {
      // Arrived at target!
      isMoving = false;

      // Check if arrived at sabotage to resolve
      let isAtSabotage = false;
      if (sabotageActive && sabotageActive !== 'doors' && bot.role === 'crewmate') {
        if (sabotageActive === 'reactor' && map.type === 'polus' && Math.hypot(300 - x, 1400 - y) < 80) isAtAtSabotageCheck();
        else if (sabotageActive === 'o2' && map.type === 'polus' && Math.hypot(350 - x, 250 - y) < 80) isAtAtSabotageCheck();
        else if (sabotageActive === 'lights' && map.type === 'airship' && Math.hypot(900 - x, 1100 - y) < 80) isAtAtSabotageCheck();
      }

      function isAtAtSabotageCheck() {
        isAtSabotage = true;
      }

      if (isAtSabotage) {
        // Stand still for 4 seconds simulating fixing sabotage
        activityTimer = 4.0;
        patrolTarget = null;

        // Trigger a solve
        if (onSolveSabotage) {
          onSolveSabotage();
        }
      } else {
        // Simulate doing task if crewmate standing near task box
        const isNearTask = map.tasks.some((t) => Math.hypot(t.x - x, t.y - y) < 40);
        if (isNearTask && bot.role === 'crewmate' && !bot.taskCompleted) {
          // Stay still for a few seconds simulating cable connecting
          activityTimer = 4.0 + Math.random() * 3;
          patrolTarget = null; // Clear so they pick something else next

          // Chance to complete task
          if (Math.random() < 0.35) {
            bot.taskCompleted = true;
            bot.taskProgress = 3;
          }
        } else {
          // Stand still for 2 seconds idling
          activityTimer = 2.0;
          patrolTarget = null;
        }
      }
    }

    const facingLeft = vx < 0 ? true : vx > 0 ? false : bot.facingLeft;

    return {
      ...bot,
      x,
      y,
      vx,
      vy,
      isMoving,
      facingLeft,
      patrolTarget,
      activityTimer,
      botActionCooldown,
    };
  });
}

// Generate 4 randomized smart bots with distinct names and colors
export function spawnBots(localColor: PlayerColor, spawnPoints: Position[], roleMap: Record<number, 'crewmate' | 'impostor'>): Player[] {
  const botNames = ['Kiko', 'Marta', 'Nico', 'Sofi', 'Tobi', 'Gaby', 'Dani', 'Lucas'];
  const allColors: PlayerColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'black', 'white', 'orange', 'cyan', 'pink'];

  // Filter out local color
  const availableColors = allColors.filter((c) => c !== localColor);
  const availableNames = [...botNames];

  // Spawn exactly 4 bots
  const bots: Player[] = [];
  for (let i = 0; i < 4; i++) {
    const nameIndex = Math.floor(Math.random() * availableNames.length);
    const colorIndex = Math.floor(Math.random() * availableColors.length);

    const name = availableNames.splice(nameIndex, 1)[0];
    const color = availableColors.splice(colorIndex, 1)[0];
    const spawnPt = spawnPoints[(i + 1) % spawnPoints.length];

    bots.push({
      id: `bot_${i}_${Date.now()}`,
      name,
      color,
      role: roleMap[i] || 'crewmate',
      x: spawnPt.x,
      y: spawnPt.y,
      vx: 0,
      vy: 0,
      isAlive: true,
      isLocal: false,
      isBot: true,
      taskCompleted: false,
      taskProgress: 0,
      venting: false,
      currentVentId: null,
      killCooldown: 10 + i * 5, // staggered initial cooldowns
      facingLeft: Math.random() < 0.5,
      isMoving: false,
      targetPlayerId: null,
      activityTimer: 0,
      patrolTarget: null,
      botActionCooldown: 0,
    });
  }

  return bots;
}

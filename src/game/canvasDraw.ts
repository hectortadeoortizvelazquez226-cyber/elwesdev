/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Player, GameMap, COLOR_HEXMAP, Vent, TaskLocation } from '../types';

export class CanvasDraw {
  // Draw the starfield background
  public static drawStarfield(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number
  ) {
    ctx.fillStyle = '#0B0F19';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    // Draw some simple stars
    for (let i = 0; i < 60; i++) {
      const x = ((i * 137.5 + time * 10) % width + width) % width;
      const y = (i * 543.21) % height;
      const size = 1.5 + Math.sin(time * 0.05 + i) * 0.8;
      ctx.fillStyle = i % 5 === 0 ? '#38BDF8' : i % 8 === 0 ? '#F472B6' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Draw the actual map terrain, walls, and rooms
  public static drawMap(
    ctx: CanvasRenderingContext2D,
    map: GameMap,
    time: number
  ) {
    // 1. Draw overall floor terrain
    if (map.type === 'polus') {
      ctx.fillStyle = '#E2E8F0'; // Base snowy slate floor
      ctx.fillRect(0, 0, map.width, map.height);

      // Draw some ice cracks or snowy paths
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i++) {
        const x = (i * 280) % map.width;
        const y = (i * 310) % map.height;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 50, y + 30);
        ctx.lineTo(x + 20, y + 70);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#4B5563'; // Airship metallic floor
      ctx.fillRect(0, 0, map.width, map.height);

      // Draw some industrial floor grids or lines
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 2;
      for (let x = 100; x < map.width; x += 300) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, map.height);
        ctx.stroke();
      }
    }

    // 2. Draw Rooms floor accents and names
    map.rooms.forEach((room) => {
      ctx.save();
      if (room.name === 'Lago de Lava') {
        // Draw bubbling orange lava!
        ctx.fillStyle = '#EA580C'; // Lava base
        ctx.fillRect(room.x, room.y, room.w, room.h);

        // Bubbles
        ctx.fillStyle = '#F97316';
        for (let i = 0; i < 6; i++) {
          const bx = room.x + ((i * 45 + time * 1.5) % room.w);
          const by = room.y + ((i * 70 + Math.sin(time * 0.1 + i) * 20) % room.h);
          const r = 8 + Math.sin(time * 0.08 + i) * 4;
          ctx.beginPath();
          ctx.arc(bx, by, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Lava border
        ctx.strokeStyle = '#9A3412';
        ctx.lineWidth = 10;
        ctx.strokeRect(room.x, room.y, room.w, room.h);
      } else {
        // Different floor style for rooms
        ctx.fillStyle = map.type === 'polus' ? '#CBD5E1' : '#6B7280';
        ctx.fillRect(room.x, room.y, room.w, room.h);

        // Highlight border
        ctx.strokeStyle = map.type === 'polus' ? '#94A3B8' : '#374151';
        ctx.lineWidth = 6;
        ctx.strokeRect(room.x, room.y, room.w, room.h);
      }
      ctx.restore();
    });

    // 3. Draw decorations
    map.decorations.forEach((dec) => {
      ctx.save();
      if (dec.type === 'snowdrift') {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(dec.x, dec.y, dec.size, 0, Math.PI, true);
        ctx.fill();
      } else if (dec.type === 'rock') {
        ctx.fillStyle = dec.color || '#4B5563';
        ctx.beginPath();
        ctx.moveTo(dec.x - dec.size, dec.y + dec.size);
        ctx.lineTo(dec.x, dec.y - dec.size);
        ctx.lineTo(dec.x + dec.size, dec.y + dec.size);
        ctx.closePath();
        ctx.fill();
      } else if (dec.type === 'storage_box') {
        ctx.fillStyle = '#D97706'; // Wooden brown box
        ctx.fillRect(dec.x - dec.size / 2, dec.y - dec.size / 2, dec.size, dec.size);
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 4;
        ctx.strokeRect(dec.x - dec.size / 2, dec.y - dec.size / 2, dec.size, dec.size);
        ctx.beginPath();
        ctx.moveTo(dec.x - dec.size / 2, dec.y - dec.size / 2);
        ctx.lineTo(dec.x + dec.size / 2, dec.y + dec.size / 2);
        ctx.moveTo(dec.x + dec.size / 2, dec.y - dec.size / 2);
        ctx.lineTo(dec.x - dec.size / 2, dec.y + dec.size / 2);
        ctx.stroke();
      } else if (dec.type === 'table') {
        // Round steel table
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.arc(dec.x, dec.y, dec.size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 6;
        ctx.stroke();
      } else if (dec.type === 'carpet') {
        ctx.fillStyle = dec.color || '#991B1B';
        ctx.fillRect(dec.x - dec.size, dec.y - dec.size / 4, dec.size * 2, dec.size / 2);
      } else if (dec.type === 'cockpit_panel') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(dec.x, dec.y, dec.size * 1.5, dec.size / 2);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.strokeRect(dec.x, dec.y, dec.size * 1.5, dec.size / 2);

        // Draw animated screens
        ctx.fillStyle = Math.floor(time / 20) % 2 === 0 ? '#10B981' : '#059669';
        ctx.fillRect(dec.x + 10, dec.y + 10, 40, dec.size / 2 - 20);

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(dec.x + dec.size * 1.2, dec.y + dec.size / 4, 8 + Math.sin(time * 0.1) * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (dec.type === 'vault_chest') {
        ctx.fillStyle = '#F59E0B'; // Gold chest
        ctx.fillRect(dec.x - 30, dec.y - 20, 60, 40);
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 4;
        ctx.strokeRect(dec.x - 30, dec.y - 20, 60, 40);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(dec.x - 30, dec.y - 5, 60, 10);
      }
      ctx.restore();
    });

    // 4. Draw Walls (Borders and Room Walls)
    map.walls.forEach((wall) => {
      ctx.save();
      // Outer border styling vs room wall styling
      const isOuter = wall.x === 0 || wall.y === 0 || wall.x + wall.w === map.width || wall.y + wall.h === map.height;
      if (isOuter) {
        ctx.fillStyle = '#0F172A'; // Solid dark space border
      } else {
        ctx.fillStyle = map.type === 'polus' ? '#475569' : '#1F2937'; // Room wall top
      }
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Draw 3D shadow depth at the bottom of inner walls
      if (!isOuter) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(wall.x, wall.y + wall.h - 10, wall.w, 10);
      }
      ctx.restore();
    });

    // 5. Draw Room Labels (Only when rendering map names)
    map.rooms.forEach((room) => {
      ctx.save();
      ctx.font = 'bold 24px "Inter", sans-serif';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(room.name.toUpperCase(), room.x + room.w / 2, room.y + room.h / 2);
      ctx.restore();
    });
  }

  // Draw Vents
  public static drawVents(
    ctx: CanvasRenderingContext2D,
    vents: Vent[],
    localPlayer: Player,
    time: number
  ) {
    vents.forEach((vent) => {
      const dx = localPlayer.x - vent.x;
      const dy = localPlayer.y - vent.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const canInteract = dist < 120;

      ctx.save();
      ctx.translate(vent.x, vent.y);

      // Draw metallic vent background
      ctx.fillStyle = '#374151';
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();

      // Draw vent bars
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 4;
      for (let i = -12; i <= 12; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, -16);
        ctx.lineTo(i, 16);
        ctx.stroke();
      }

      // Draw circular metallic ring
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing outline for impostors or nearby crewmates
      if (localPlayer.role === 'impostor' || canInteract) {
        ctx.strokeStyle = canInteract ? '#22C55E' : '#EF4444';
        ctx.lineWidth = 3 + Math.sin(time * 0.15) * 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 30, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    });
  }

  // Draw Tasks Locations
  public static drawTasks(
    ctx: CanvasRenderingContext2D,
    tasks: TaskLocation[],
    localPlayer: Player,
    time: number
  ) {
    tasks.forEach((task) => {
      const dx = localPlayer.x - task.x;
      const dy = localPlayer.y - task.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const isMyTask = !localPlayer.isBot && !localPlayer.taskCompleted && localPlayer.role === 'crewmate';
      const canInteract = dist < 120 && isMyTask;

      ctx.save();
      ctx.translate(task.x, task.y);

      if (task.type === 'download') {
        // High-tech terminal screen
        // Outer case
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-22, -25, 44, 50);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 4;
        ctx.strokeRect(-22, -25, 44, 50);

        // Screen
        ctx.fillStyle = '#0284C7'; // Blue screen
        ctx.fillRect(-16, -20, 32, 25);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.strokeRect(-16, -20, 32, 25);

        // Screen text or icon representation (little folders or globe)
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(-10, -14, 8, 6); // server
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(2, -8, 8, 6); // folder

        // Keyboard panel bottom
        ctx.fillStyle = '#334155';
        ctx.fillRect(-18, 12, 36, 8);
        ctx.fillStyle = '#475569';
        ctx.fillRect(-12, 14, 24, 3);
      } else if (task.type === 'memory') {
        // Hexagonal circuit grid board
        ctx.fillStyle = '#065F46'; // Forest green PCB
        ctx.fillRect(-22, -25, 44, 50);
        ctx.strokeStyle = '#022C22';
        ctx.lineWidth = 4;
        ctx.strokeRect(-22, -25, 44, 50);

        // Grid nodes
        ctx.fillStyle = Math.floor(time / 15) % 2 === 0 ? '#10B981' : '#059669';
        ctx.beginPath();
        ctx.arc(-10, -12, 4, 0, Math.PI * 2);
        ctx.arc(10, -12, 4, 0, Math.PI * 2);
        ctx.arc(-10, 10, 4, 0, Math.PI * 2);
        ctx.arc(10, 10, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = Math.floor(time / 20) % 2 === 0 ? '#3B82F6' : '#2563EB';
        ctx.beginPath();
        ctx.arc(0, -1, 5, 0, Math.PI * 2);
        ctx.fill();

        // Circuit lines
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, -12);
        ctx.lineTo(0, -1);
        ctx.lineTo(10, 10);
        ctx.stroke();
      } else {
        // Cables: standard Yellow-brown steel casing
        ctx.fillStyle = '#D97706';
        ctx.fillRect(-20, -25, 40, 50);

        ctx.strokeStyle = '#1F2937';
        ctx.lineWidth = 4;
        ctx.strokeRect(-20, -25, 40, 50);

        // Mini details: door panel lines, small logo/symbol
        ctx.fillStyle = '#111827';
        ctx.fillRect(-10, -15, 20, 10);

        // Flash bolt symbol inside electrical box
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(-4, -6);
        ctx.lineTo(1, -6);
        ctx.lineTo(-2, 0);
        ctx.lineTo(4, -8);
        ctx.lineTo(-1, -8);
        ctx.closePath();
        ctx.fill();
      }

      // Glowing aura if it is my task and I can complete it
      if (isMyTask) {
        ctx.strokeStyle = canInteract ? '#4CAF50' : '#FFC107';
        ctx.lineWidth = 4 + Math.sin(time * 0.1) * 1.5;
        ctx.strokeRect(-26, -31, 52, 62);
      }

      ctx.restore();
    });
  }

  // Draw fluffy cartoon angel wings behind player
  private static drawWings(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    // Flapping angle based on time
    const flap = Math.sin(time * 0.15) * 0.25;

    // Left Wing
    ctx.save();
    ctx.translate(-14, -5);
    ctx.rotate(-flap);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-15, -20, -35, -15, -45, -5);
    ctx.bezierCurveTo(-45, 10, -25, 10, -20, 5);
    ctx.bezierCurveTo(-25, 15, -15, 20, -10, 10);
    ctx.bezierCurveTo(-10, 15, -5, 15, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right Wing
    ctx.save();
    ctx.translate(14, -5);
    ctx.rotate(flap);
    ctx.scale(-1, 1); // Mirror right wing
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-15, -20, -35, -15, -45, -5);
    ctx.bezierCurveTo(-45, 10, -25, 10, -20, 5);
    ctx.bezierCurveTo(-25, 15, -15, 20, -10, 10);
    ctx.bezierCurveTo(-10, 15, -5, 15, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // Draw Link's green floppy hat from Ocarina of Time
  private static drawZeldaHat(ctx: CanvasRenderingContext2D, facingLeft: boolean, yOffset: number = 0) {
    ctx.save();
    ctx.fillStyle = '#166534'; // Rich Kokiri forest green
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (facingLeft) {
      // Base band on head
      ctx.moveTo(-16, -23 + yOffset);
      // Floppy tail curling back to the right
      ctx.bezierCurveTo(-5, -45 + yOffset, 18, -40 + yOffset, 24, -15 + yOffset);
      ctx.bezierCurveTo(20, -15 + yOffset, 10, -32 + yOffset, -10, -23 + yOffset);
    } else {
      // Base band on head
      ctx.moveTo(16, -23 + yOffset);
      // Floppy tail curling back to the left
      ctx.bezierCurveTo(5, -45 + yOffset, -18, -40 + yOffset, -24, -15 + yOffset);
      ctx.bezierCurveTo(-20, -15 + yOffset, -10, -32 + yOffset, 10, -23 + yOffset);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Yellow band around hat base (adds detail)
    ctx.strokeStyle = '#EAB308'; // Gold/Yellow
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (facingLeft) {
      ctx.moveTo(-14, -20 + yOffset);
      ctx.quadraticCurveTo(0, -26 + yOffset, 14, -20 + yOffset);
    } else {
      ctx.moveTo(14, -20 + yOffset);
      ctx.quadraticCurveTo(0, -26 + yOffset, -14, -20 + yOffset);
    }
    ctx.stroke();

    ctx.restore();
  }

  // Draw Link's Master Sword from Ocarina of Time on player's back
  private static drawZeldaSword(ctx: CanvasRenderingContext2D, facingLeft: boolean, yOffset: number = 0) {
    ctx.save();
    // Position on backpack/back
    ctx.translate(facingLeft ? 11 : -11, yOffset - 2);
    ctx.rotate(facingLeft ? Math.PI / 4 : -Math.PI / 4); // Diagonally angled

    // 1. Blade (silver grey with a point)
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.lineTo(-3, -25);
    ctx.lineTo(0, -31); // Pointy tip
    ctx.lineTo(3, -25);
    ctx.lineTo(3, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Blade fuller/center line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -27);
    ctx.stroke();

    // 2. Winged Crossguard (blue wing shape, characteristic of Master Sword)
    ctx.fillStyle = '#1D4ED8'; // Royal Blue
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(-3, -3);
    ctx.lineTo(0, -1);
    ctx.lineTo(3, -3);
    ctx.lineTo(10, 0);
    ctx.lineTo(3, 3);
    ctx.lineTo(-3, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Yellow gem/triforce diamond in middle of crossguard
    ctx.fillStyle = '#EAB308'; // Gold Yellow
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fill();

    // 3. Hilt/Handle (brown leather wrapped grip)
    ctx.fillStyle = '#78350F'; // Dark Brown
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.fillRect(-2, 3, 4, 11);
    ctx.strokeRect(-2, 3, 4, 11);

    // 4. Pommel (blue gem at bottom)
    ctx.fillStyle = '#1E40AF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 14, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Draw Astronaut (Crewmate or Impostor)
  public static drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: Player,
    localPlayer: Player,
    time: number
  ) {
    if (player.venting) return; // Do not draw if inside a vent

    ctx.save();
    ctx.translate(player.x, player.y);

    const isSelf = player.id === localPlayer.id;
    const isRainbow = player.hasRainbow || player.name.toUpperCase() === 'ADMIN1';
    const hasWings = player.hasWings || player.name.toUpperCase() === 'ADMIN45';
    const hasPeru = player.hasPeru || player.name.toUpperCase() === 'CAUSAS14' || player.name.toUpperCase() === 'CAUSAS14-';
    const hasZelda = player.hasZelda || player.name.toUpperCase() === 'ZELDA20' || player.name.toUpperCase() === 'ZELDA20-';
    const rainbowColor = `hsl(${(time * 4 + player.x * 0.1) % 360}, 95%, 55%)`;
    const playerColorFill = hasPeru ? '#FFFFFF' : (isRainbow ? rainbowColor : COLOR_HEXMAP[player.color]);

    // 1. If Dead: Draw Ghost
    if (!player.isAlive) {
      ctx.globalAlpha = 0.55; // Floating ghost transparent effect

      // Floating wave offset
      const floatOffset = Math.sin(time * 0.08 + player.x * 0.01) * 8;
      ctx.translate(0, floatOffset);

      // Draw wings if unlocked
      if (hasWings) {
        CanvasDraw.drawWings(ctx, time);
      }

      // Body (bean shape but bottom splits into ghost trails)
      ctx.fillStyle = playerColorFill;
      ctx.beginPath();
      // Rounded head
      ctx.arc(0, -15, 18, Math.PI, 0, false);
      // Sides down
      ctx.lineTo(18, 15);
      // Ghostly tails
      ctx.bezierCurveTo(12, 25, 6, 12, 0, 18);
      ctx.bezierCurveTo(-6, 12, -12, 25, -18, 15);
      ctx.closePath();
      ctx.fill();

      // Draw Peru sash on ghost if unlocked
      if (hasPeru) {
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = '#D6262E';
        ctx.lineWidth = 8;
        ctx.beginPath();
        if (player.facingLeft) {
          ctx.moveTo(-20, -30);
          ctx.lineTo(20, 20);
        } else {
          ctx.moveTo(20, -30);
          ctx.lineTo(-20, 20);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Stroke
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Write tiny "9" on chest for Peru outfit
      if (hasPeru) {
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.font = 'bold 8px "JetBrains Mono", monospace';
        ctx.fillText('9', player.facingLeft ? 4 : -4, 4);
        ctx.restore();
      }

      // Draw Zelda hat and sword on Ghost if unlocked
      if (hasZelda) {
        CanvasDraw.drawZeldaSword(ctx, player.facingLeft, -3);
        CanvasDraw.drawZeldaHat(ctx, player.facingLeft, -3);
      }

      // Visor
      ctx.save();
      if (player.facingLeft) {
        ctx.translate(-5, -15);
      } else {
        ctx.translate(5, -15);
      }
      ctx.fillStyle = '#A5F3FC'; // Visor color
      ctx.beginPath();
      ctx.ellipse(player.facingLeft ? -4 : 4, 0, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Reflection
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(player.facingLeft ? -6 : 2, -2, 4, 2, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ghostly floating tail backpack
      ctx.fillStyle = playerColorFill;
      ctx.fillRect(player.facingLeft ? 14 : -24, -15, 10, 20);
      ctx.strokeRect(player.facingLeft ? 14 : -24, -15, 10, 20);

      // Write name (semi-transparent)
      ctx.globalAlpha = 1.0;
      ctx.font = 'bold 15px "Inter", sans-serif';
      if (isRainbow) {
        ctx.fillStyle = `hsl(${(time * 6) % 360}, 100%, 65%)`;
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.textAlign = 'center';
      ctx.fillText(player.name + ' (FANTASMA)', 0, -42);

      ctx.restore();
      return;
    }

    // 2. If Alive: Draw actual cartoon astronaut
    const walkCycle = player.isMoving ? Math.sin(time * 0.25) * 12 : 0;
    const bodyBounce = player.isMoving ? Math.abs(Math.sin(time * 0.25)) * 4 : 0;

    ctx.translate(0, -bodyBounce);

    // Draw wings if unlocked
    if (hasWings) {
      CanvasDraw.drawWings(ctx, time);
    }

    // Draw Backpack (behind body)
    ctx.fillStyle = playerColorFill;
    const backpackX = player.facingLeft ? 13 : -21;
    ctx.fillRect(backpackX, -14, 8, 25);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(backpackX, -14, 8, 25);

    // Draw Zelda Master Sword on back if unlocked
    if (hasZelda) {
      CanvasDraw.drawZeldaSword(ctx, player.facingLeft);
    }

    // Draw Legs (Active swinging)
    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = playerColorFill;

    // Left leg
    ctx.translate(-8, 14);
    ctx.rotate(player.isMoving ? (walkCycle * Math.PI) / 180 : 0);
    ctx.fillRect(-5, 0, 10, 12);
    ctx.strokeRect(-5, 0, 10, 12);
    ctx.restore();

    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = playerColorFill;

    // Right leg
    ctx.translate(8, 14);
    ctx.rotate(player.isMoving ? (-walkCycle * Math.PI) / 180 : 0);
    ctx.fillRect(-5, 0, 10, 12);
    ctx.strokeRect(-5, 0, 10, 12);
    ctx.restore();

    // Draw Main Body
    ctx.fillStyle = playerColorFill;
    ctx.beginPath();
    // Rounded head
    ctx.arc(0, -12, 17, Math.PI, 0, false);
    // Body rectangle
    ctx.lineTo(17, 15);
    ctx.lineTo(-17, 15);
    ctx.closePath();
    ctx.fill();

    // Draw Peru sash on body if unlocked
    if (hasPeru) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#D6262E';
      ctx.lineWidth = 8;
      ctx.beginPath();
      if (player.facingLeft) {
        ctx.moveTo(-20, -25);
        ctx.lineTo(20, 20);
      } else {
        ctx.moveTo(20, -25);
        ctx.lineTo(-20, 20);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.stroke();

    // Write tiny "9" on chest for Peru outfit
    if (hasPeru) {
      ctx.save();
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 8px "JetBrains Mono", monospace';
      ctx.fillText('9', player.facingLeft ? 4 : -4, 4);
      ctx.restore();
    }

    // Draw Zelda hat if unlocked
    if (hasZelda) {
      CanvasDraw.drawZeldaHat(ctx, player.facingLeft);
    }

    // Draw Visor (dynamic shiny space glass)
    ctx.save();
    if (player.facingLeft) {
      ctx.translate(-7, -12);
    } else {
      ctx.translate(7, -12);
    }
    ctx.fillStyle = '#E0F2FE'; // Visor light blue base
    ctx.beginPath();
    ctx.ellipse(player.facingLeft ? -4 : 4, 0, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Reflection shine
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(player.facingLeft ? -6 : 2, -2, 5, 2, -Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Red highlight/arrows if Impostor (and local is Impostor)
    const canSeeImpostor = localPlayer.role === 'impostor';
    const showImpostorName = player.role === 'impostor' && canSeeImpostor;

    // Draw Player Name
    ctx.font = 'bold 15px "Inter", sans-serif';
    ctx.textAlign = 'center';
    
    if (isRainbow) {
      ctx.fillStyle = `hsl(${(time * 6) % 360}, 100%, 60%)`;
    } else if (isSelf) {
      ctx.fillStyle = '#22C55E'; // Green name for local player
    } else if (showImpostorName) {
      ctx.fillStyle = '#EF4444'; // Red name for other impostors
    } else {
      ctx.fillStyle = '#FFFFFF'; // White name for ordinary crewmates
    }

    ctx.fillText(player.name + (showImpostorName && !isSelf ? ' (IMPOSTOR)' : ''), 0, -38);

    ctx.restore();
  }

  // Draw Dead Body splat (split in half with bone)
  public static drawDeadBody(
    ctx: CanvasRenderingContext2D,
    player: Player
  ) {
    if (player.isAlive) return;

    ctx.save();
    ctx.translate(player.x, player.y + 10);

    const isRainbow = player.hasRainbow || player.name.toUpperCase() === 'ADMIN1';
    const hasPeru = player.hasPeru || player.name.toUpperCase() === 'CAUSAS14' || player.name.toUpperCase() === 'CAUSAS14-';
    const hasZelda = player.hasZelda || player.name.toUpperCase() === 'ZELDA20' || player.name.toUpperCase() === 'ZELDA20-';
    const playerColorFill = hasPeru ? '#FFFFFF' : (isRainbow ? `hsl(${(Date.now() / 15) % 360}, 95%, 55%)` : COLOR_HEXMAP[player.color]);

    // Draw Lower Body Half (bean shape lying down horizontal)
    ctx.fillStyle = playerColorFill;
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hasPeru) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#D6262E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.lineTo(20, 10);
      ctx.stroke();
      ctx.restore();
    }

    ctx.stroke();

    // Draw backpack sticking out at the bottom
    ctx.fillStyle = playerColorFill;
    ctx.fillRect(-18, -12, 8, 10);
    ctx.strokeRect(-18, -12, 8, 10);

    // If Zelda outfit, draw Master Sword lying on the ground next to the body
    if (hasZelda) {
      ctx.save();
      ctx.translate(14, 5);
      ctx.rotate(Math.PI / 3);
      ctx.scale(0.8, 0.8);
      CanvasDraw.drawZeldaSword(ctx, false, 0);
      ctx.restore();
    }

    // Draw bone sticking out of the center
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;

    // Bone pole
    ctx.fillRect(-4, -18, 8, 10);
    ctx.strokeRect(-4, -18, 8, 10);

    // Bone caps
    ctx.beginPath();
    ctx.arc(-4, -20, 5, 0, Math.PI * 2);
    ctx.arc(4, -20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Splattered dark red blood outline on the floor
    ctx.fillStyle = 'rgba(185, 28, 28, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 25, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Draw Kill Slash Animation Overlay (Full Screen Canvas Modal)
  public static drawKillOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    impostorColor: string,
    victimColor: string,
    progress: number // 0 to 1
  ) {
    // Red dramatic screen slide
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    const centerX = width / 2;
    const centerY = height / 2;

    // Draw slashed red line across screen
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(centerX - 400 * progress, centerY - 80 * progress);
    ctx.lineTo(centerX + 400 * progress, centerY + 80 * progress);
    ctx.stroke();

    // Draw 'SHHHHH!' or '¡ASESINATO!'
    ctx.font = 'black 52px "Inter", sans-serif';
    ctx.fillStyle = '#EF4444';
    ctx.textAlign = 'center';
    ctx.fillText('¡ELIMINACIÓN!', centerX, centerY - 140);

    // Render Impostor pointing a gun / slicing
    // Left avatar (Impostor)
    ctx.save();
    ctx.translate(centerX - 120, centerY);
    ctx.fillStyle = impostorColor;
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(15, -5, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Slashed/knife effect
    ctx.save();
    ctx.translate(centerX + (progress * 80 - 40), centerY);
    ctx.rotate(progress * Math.PI);
    ctx.strokeStyle = '#F3F4F6';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(40, 0);
    ctx.stroke();
    ctx.restore();

    // Right avatar (Victim)
    ctx.save();
    ctx.translate(centerX + 120, centerY);
    ctx.fillStyle = victimColor;
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 5;
    ctx.stroke();
    // Visor
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(-15, -5, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // If slashed half, slide victim down
    if (progress > 0.5) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
      ctx.fillRect(-45, -5, 90, 10);
    }
    ctx.restore();

    ctx.restore();
  }
}

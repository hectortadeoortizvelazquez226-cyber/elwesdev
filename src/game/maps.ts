/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameMap, CollisionRect, Position, MapType, TaskLocation } from '../types';

// Helper to generate thick borders around the map boundaries
const generateBorders = (w: number, h: number, borderThickness = 60): CollisionRect[] => {
  return [
    { x: 0, y: 0, w, h: borderThickness }, // Top border
    { x: 0, y: h - borderThickness, w, h: borderThickness }, // Bottom border
    { x: 0, y: 0, w: borderThickness, h }, // Left border
    { x: w - borderThickness, y: 0, w: borderThickness, h }, // Right border
  ];
};

// Map 1: Polus (Snowy landscape, volcanic base, lava lake in center)
const getPolusMap = (): GameMap => {
  const width = 2400;
  const height = 1800;
  const borders = generateBorders(width, height);

  // Lava Lake walls (circular styled center walls - we'll represent as rectangular blocks)
  const lavaCenter = { x: 1050, y: 800 };
  const lavaColliders: CollisionRect[] = [
    { x: lavaCenter.x, y: lavaCenter.y, w: 300, h: 200 },
  ];

  // Room Wall structures (Leaving generous doors/openings!)
  const roomWalls: CollisionRect[] = [
    // 1. O2 Room (Top Left) - x: 150, y: 150, w: 500, h: 400
    { x: 150, y: 150, w: 500, h: 30 }, // Top
    { x: 150, y: 150, w: 30, h: 400 }, // Left
    { x: 150, y: 550, w: 350, h: 30 }, // Bottom (gap of 150px at the right)
    { x: 650, y: 150, w: 30, h: 400 }, // Right

    // 2. Storage Room (Center Left) - x: 150, y: 650, w: 600, h: 500
    { x: 150, y: 650, w: 450, h: 30 }, // Top (gap of 150px)
    { x: 150, y: 650, w: 30, h: 500 }, // Left
    { x: 150, y: 1150, w: 600, h: 30 }, // Bottom
    { x: 750, y: 650, w: 30, h: 350 }, // Right (gap of 150px at bottom)

    // 3. Electrical (Bottom Left) - x: 150, y: 1250, w: 550, h: 400
    { x: 150, y: 1250, w: 400, h: 30 }, // Top (gap of 150px)
    { x: 150, y: 1250, w: 30, h: 400 }, // Left
    { x: 670, y: 1250, w: 30, h: 400 }, // Right
    // Bottom border covers it

    // 4. Lab / Office (Top Right) - x: 1500, y: 150, w: 750, h: 450
    { x: 1500, y: 150, w: 750, h: 30 }, // Top
    { x: 1500, y: 150, w: 30, h: 300 }, // Left (gap at bottom)
    { x: 1500, y: 600, w: 600, h: 30 }, // Bottom (gap at right)
    { x: 2220, y: 150, w: 30, h: 450 }, // Right

    // 5. Specimen Room (Bottom Right) - x: 1600, y: 1100, w: 650, h: 550
    { x: 1600, y: 1100, w: 500, h: 30 }, // Top (gap of 150px at right)
    { x: 1600, y: 1100, w: 30, h: 550 }, // Left
    { x: 2220, y: 1100, w: 30, h: 550 }, // Right
    // Bottom border covers it
  ];

  // Room metadata for rendering labels
  const rooms = [
    { name: 'O2', x: 200, y: 200, w: 420, h: 320 },
    { name: 'Almacén', x: 200, y: 700, w: 520, h: 420 },
    { name: 'Electricidad', x: 200, y: 1300, w: 440, h: 320 },
    { name: 'Laboratorio / Oficina', x: 1550, y: 200, w: 640, h: 370 },
    { name: 'Muestras', x: 1650, y: 1150, w: 540, h: 470 },
    { name: 'Lago de Lava', x: 1050, y: 800, w: 300, h: 200 },
  ];

  const vents = [
    { id: 'v1_o2', x: 300, y: 300, connectedTo: ['v2_storage', 'v5_lab'] },
    { id: 'v2_storage', x: 650, y: 800, connectedTo: ['v1_o2', 'v5_lab'] },
    { id: 'v5_lab', x: 1900, y: 300, connectedTo: ['v1_o2', 'v2_storage'] },
    { id: 'v3_electrical', x: 300, y: 1450, connectedTo: ['v4_specimen'] },
    { id: 'v4_specimen', x: 1800, y: 1350, connectedTo: ['v3_electrical'] },
  ];

  // 5 tasks distributed across Polus map
  const tasks: TaskLocation[] = [
    { id: 'task_o2', name: 'Cables O2', type: 'cables', x: 350, y: 180 },
    { id: 'task_storage', name: 'Descargar Datos Almacén', type: 'download', x: 650, y: 680 },
    { id: 'task_elec', name: 'Cables Electricidad', type: 'cables', x: 250, y: 1280 },
    { id: 'task_lab', name: 'Descargar Datos Laboratorio', type: 'download', x: 1650, y: 180 },
    { id: 'task_specimen', name: 'Reparar Circuitos Muestras', type: 'memory', x: 1800, y: 1200 },
  ];

  const spawnPoints: Position[] = [
    { x: 1000, y: 500 },
    { x: 1100, y: 500 },
    { x: 1200, y: 500 },
    { x: 1050, y: 580 },
    { x: 1150, y: 580 },
  ];

  const walls = [...borders, ...lavaColliders, ...roomWalls];

  const decorations = [
    // Snowmen and volcanic rocks
    { type: 'snowdrift', x: 1100, y: 400, size: 70 },
    { type: 'snowdrift', x: 850, y: 1200, size: 90 },
    { type: 'snowdrift', x: 1350, y: 1150, size: 80 },
    { type: 'rock', x: 900, y: 1400, size: 45, color: '#4B5563' },
    { type: 'rock', x: 1400, y: 1450, size: 35, color: '#374151' },
    // Interior furniture
    { type: 'storage_box', x: 450, y: 850, size: 60 },
    { type: 'storage_box', x: 510, y: 850, size: 60 },
    { type: 'storage_box', x: 480, y: 910, size: 60 },
    { type: 'table', x: 1850, y: 400, size: 100 },
    { type: 'table', x: 1950, y: 1250, size: 90 },
  ];

  return {
    type: 'polus',
    name: 'Polus (Base Ártica)',
    width,
    height,
    rooms,
    walls,
    vents,
    tasks,
    decorations,
    spawnPoints,
  };
};

// Map 2: Airship (Large red aircraft interior)
const getAirshipMap = (): GameMap => {
  const width = 2400;
  const height = 1800;
  const borders = generateBorders(width, height);

  // Airship wall dividers
  const roomWalls: CollisionRect[] = [
    // 1. Cockpit (Left Side Room) - x: 100, y: 400, w: 550, h: 1000
    { x: 100, y: 400, w: 550, h: 30 }, // Top
    { x: 100, y: 1400, w: 550, h: 30 }, // Bottom
    { x: 100, y: 400, w: 30, h: 1030 }, // Left border wall
    { x: 650, y: 400, w: 30, h: 400 }, // Right Upper
    { x: 650, y: 950, w: 30, h: 480 }, // Right Lower (gap of 150px for passage)

    // 2. Vault (Top Center Room) - x: 800, y: 150, w: 650, h: 600
    { x: 800, y: 150, w: 650, h: 30 }, // Top
    { x: 800, y: 150, w: 30, h: 600 }, // Left (connected to cockpit gap)
    { x: 1450, y: 150, w: 30, h: 450 }, // Right Upper (gap at bottom)
    { x: 800, y: 750, w: 500, h: 30 }, // Bottom (gap of 150px at right)

    // 3. Records Room (Top Right) - x: 1600, y: 150, w: 650, h: 600
    { x: 1600, y: 150, w: 650, h: 30 }, // Top
    { x: 1600, y: 150, w: 30, h: 450 }, // Left
    { x: 2220, y: 150, w: 30, h: 600 }, // Right
    { x: 1600, y: 750, w: 650, h: 30 }, // Bottom

    // 4. Kitchen Room (Bottom Center Room) - x: 800, y: 950, w: 650, h: 700
    { x: 800, y: 950, w: 500, h: 30 }, // Top (gap at right)
    { x: 800, y: 950, w: 30, h: 700 }, // Left
    { x: 1450, y: 950, w: 30, h: 550 }, // Right (gap at bottom)
    // Bottom border covers it

    // 5. Lounge Room (Bottom Right) - x: 1600, y: 950, w: 650, h: 700
    { x: 1600, y: 950, w: 650, h: 30 }, // Top
    { x: 1600, y: 950, w: 30, h: 550 }, // Left (gap at bottom)
    { x: 2220, y: 950, w: 30, h: 700 }, // Right
    // Bottom border covers it
  ];

  const rooms = [
    { name: 'Cabina de Mando', x: 150, y: 450, w: 470, h: 920 },
    { name: 'Cámara del Tesoro', x: 850, y: 200, w: 570, h: 520 },
    { name: 'Archivo de Registros', x: 1650, y: 200, w: 540, h: 520 },
    { name: 'Cocina de Bordo', x: 850, y: 1000, w: 570, h: 620 },
    { name: 'Salón de Descanso', x: 1650, y: 1000, w: 540, h: 620 },
  ];

  const vents = [
    { id: 'v1_cockpit', x: 200, y: 850, connectedTo: ['v4_kitchen'] },
    { id: 'v4_kitchen', x: 950, y: 1200, connectedTo: ['v1_cockpit'] },
    { id: 'v2_vault', x: 900, y: 300, connectedTo: ['v3_records', 'v5_lounge'] },
    { id: 'v3_records', x: 1750, y: 300, connectedTo: ['v2_vault', 'v5_lounge'] },
    { id: 'v5_lounge', x: 1750, y: 1200, connectedTo: ['v2_vault', 'v3_records'] },
  ];

  const tasks: TaskLocation[] = [
    { id: 'task_cockpit', name: 'Cables Cabina', type: 'cables', x: 500, y: 450 },
    { id: 'task_vault', name: 'Reparar Circuitos Cámara Tesoro', type: 'memory', x: 1350, y: 200 },
    { id: 'task_records', name: 'Descargar Datos Archivos', type: 'download', x: 2100, y: 200 },
    { id: 'task_kitchen', name: 'Cables Cocina', type: 'cables', x: 900, y: 1000 },
    { id: 'task_lounge', name: 'Reparar Circuitos Salón', type: 'memory', x: 1800, y: 1100 },
  ];

  const spawnPoints: Position[] = [
    { x: 1100, y: 850 },
    { x: 1200, y: 850 },
    { x: 1300, y: 850 },
    { x: 1150, y: 920 },
    { x: 1250, y: 920 },
  ];

  const walls = [...borders, ...roomWalls];

  const decorations = [
    // High tech panels, luxurious tables, vault boxes
    { type: 'cockpit_panel', x: 200, y: 550, size: 100 },
    { type: 'vault_chest', x: 1100, y: 250, size: 70 },
    { type: 'vault_gold', x: 1250, y: 300, size: 50 },
    { type: 'carpet', x: 1100, y: 850, size: 180, color: '#991B1B' }, // Luxury red carpet
    { type: 'table', x: 1900, y: 400, size: 120 },
    { type: 'table', x: 1900, y: 1300, size: 120 },
  ];

  return {
    type: 'airship',
    name: 'The Airship (Nave Voladora)',
    width,
    height,
    rooms,
    walls,
    vents,
    tasks,
    decorations,
    spawnPoints,
  };
};

export const getRandomMap = (): GameMap => {
  return Math.random() < 0.5 ? getPolusMap() : getAirshipMap();
};

export const getMapByType = (type: MapType): GameMap => {
  return type === 'polus' ? getPolusMap() : getAirshipMap();
};

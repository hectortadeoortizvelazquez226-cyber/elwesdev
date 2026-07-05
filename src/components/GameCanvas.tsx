/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, RefreshCw, LogOut, CheckCircle, Flame, ShieldAlert, ArrowRight, X, EyeOff, Wrench, Laptop, Zap, Skull, Terminal, Crown } from 'lucide-react';
import { Player, GameMap, PlayerColor, COLOR_HEXMAP, COLOR_LABELS, TaskLocation, Position } from '../types';
import { CanvasDraw } from '../game/canvasDraw';
import { checkCollision, movePlayer, updateNPCs, updateCooldowns, spawnBots } from '../game/gameEngine';
import { gameAudio } from '../audio';
import CablesTask from './CablesTask';
import DownloadTask from './DownloadTask';
import MemoryTask from './MemoryTask';

const airshipDoors = [
  { x: 650, y: 800, w: 30, h: 150, name: 'Puerta Cabina' },
  { x: 1300, y: 750, w: 150, h: 30, name: 'Puerta Cámara Tesoro' },
  { x: 1300, y: 950, w: 150, h: 30, name: 'Puerta Cocina' },
  { x: 1600, y: 1500, w: 30, h: 150, name: 'Puerta Salón' },
];

interface GameCanvasProps {
  localName: string;
  localColor: PlayerColor;
  isMultiplayer: boolean;
  socket: WebSocket | null;
  lobbyPlayers: { id: string; name: string; color: PlayerColor }[];
  isHost: boolean;
  mapObj: GameMap;
  impostorId: string;
  rolesMap: Record<string, 'crewmate' | 'impostor'>;
  onExit: () => void;
  admin1Unlocked?: boolean;
  admin45Unlocked?: boolean;
  peruUnlocked?: boolean;
  zeldaUnlocked?: boolean;
}

export default function GameCanvas({
  localName,
  localColor,
  isMultiplayer,
  socket,
  lobbyPlayers,
  isHost,
  mapObj,
  impostorId,
  rolesMap,
  onExit,
  admin1Unlocked = false,
  admin45Unlocked = false,
  peruUnlocked = false,
  zeldaUnlocked = false,
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // React states for UI overlays
  const [isPaused, setIsPaused] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [currentTask, setCurrentTask] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<TaskLocation | null>(null);

  // Admin Troll States
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminSpeedMultiplier, setAdminSpeedMultiplier] = useState(1);
  const [botsFrozen, setBotsFrozen] = useState(false);

  // Sabotage States
  const [sabotageActive, setSabotageActive] = useState<'reactor' | 'o2' | 'lights' | 'doors' | null>(null);
  const [sabotageTimer, setSabotageTimer] = useState<number>(0);
  const [sabotageCooldown, setSabotageCooldown] = useState<number>(0);
  const [showSabotageModal, setShowSabotageModal] = useState(false);
  const [sabotageFixStep, setSabotageFixStep] = useState<'reactor' | 'o2' | 'lights' | null>(null);
  const [reactorProgress, setReactorProgress] = useState<number>(0);
  const [o2Code, setO2Code] = useState<string>('58219');
  const [o2Input, setO2Input] = useState<string>('');
  const [lightsSwitches, setLightsSwitches] = useState<boolean[]>([false, false, false]);

  // Meeting states
  const [meetingActive, setMeetingActive] = useState(false);
  const [meetingReporter, setMeetingReporter] = useState('');
  const [meetingDeadBody, setMeetingDeadBody] = useState('');
  const [votes, setVotes] = useState<Record<string, string>>({}); // Voter ID -> Voted ID
  const [hasVoted, setHasVoted] = useState(false);
  const [ejectionText, setEjectionText] = useState<string | null>(null);

  // Victory state
  const [winnerTeam, setWinnerTeam] = useState<'crewmate' | 'impostor' | null>(null);
  const [victoryMessage, setVictoryMessage] = useState('');

  // Local game variables (held in refs for high-frequency game loop synchronization)
  const playersRef = useRef<Player[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const localPlayerIdRef = useRef<string>('local_player');
  const frameTimeRef = useRef<number>(0);

  // Mobile virtual joystick coordinates
  const [isMobile, setIsMobile] = useState(false);
  const [showVirtualControls, setShowVirtualControls] = useState(false);
  const joystickStartRef = useRef<{ x: number; y: number } | null>(null);
  const joystickPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickPos, setJoystickPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);

  // Click-to-move / touch-to-move coordinates and state refs
  const clickTargetRef = useRef<{ x: number; y: number } | null>(null);
  const isPointerDownRef = useRef<boolean>(false);

  // Interactable state for buttons HUD
  const [canKill, setCanKill] = useState(false);
  const [canReport, setCanReport] = useState(false);
  const [canUse, setCanUse] = useState(false);
  const [canVent, setCanVent] = useState(false);
  const [killCDSeconds, setKillCDSeconds] = useState(0);

  // Detect Mobile device on mount
  useEffect(() => {
    const checkMobile = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        window.innerWidth < 800;
      setIsMobile(mobile);
      // Auto-enable virtual controls if small screen or mobile
      if (mobile) {
        setShowVirtualControls(true);
      }
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Hold state logic for Reactor Sabotage Fix
  const [holdingReactor, setHoldingReactor] = useState(false);

  useEffect(() => {
    if (!holdingReactor) {
      setReactorProgress(0);
      return;
    }

    const interval = setInterval(() => {
      setReactorProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setHoldingReactor(false);
          resolveSabotage();
          return 100;
        }
        return prev + 2; // 30ms * 50 = 1500ms (1.5s total hold)
      });
    }, 30);

    return () => clearInterval(interval);
  }, [holdingReactor]);

  const triggerSabotageAction = (type: 'reactor' | 'o2' | 'lights' | 'doors') => {
    setShowSabotageModal(false);
    setSabotageActive(type);
    
    // Set duration
    if (type === 'reactor' || type === 'o2') {
      setSabotageTimer(35);
      setSabotageCooldown(40);
    } else if (type === 'doors') {
      setSabotageTimer(12);
      setSabotageCooldown(30);
    } else {
      setSabotageCooldown(30);
    }

    // Play error to signal emergency alarm sound
    gameAudio.playError();

    // Broadcast if multiplayer
    if (isMultiplayer && socket) {
      socket.send(JSON.stringify({ type: 'sync_sabotage', sabotageType: type, active: true }));
    }
  };

  const resolveSabotage = () => {
    setSabotageFixStep(null);
    setSabotageActive(null);
    setSabotageTimer(0);
    gameAudio.playCableConnect();

    // Broadcast if multiplayer
    if (isMultiplayer && socket) {
      socket.send(JSON.stringify({ type: 'sync_fix_sabotage', sabotageType: sabotageActive }));
    }
  };

  const handleO2KeypadPress = (val: string) => {
    gameAudio.playClick();
    if (val === 'C') {
      setO2Input('');
    } else if (val === 'OK') {
      if (o2Input === o2Code) {
        resolveSabotage();
      } else {
        gameAudio.playError();
        setO2Input('');
      }
    } else {
      if (o2Input.length < 5) {
        setO2Input((prev) => prev + val);
      }
    }
  };

  const toggleLightSwitch = (idx: number) => {
    gameAudio.playClick();
    const updated = [...lightsSwitches];
    updated[idx] = !updated[idx];
    setLightsSwitches(updated);

    if (updated.every((s) => s === true)) {
      resolveSabotage();
    }
  };

  // Initialize Players (Either Offline Bots or Online Multiplayers)
  useEffect(() => {
    if (!isMultiplayer) {
      // OFFLINE MODE: Local Player + 4 Bots
      const myId = 'local_player';
      localPlayerIdRef.current = myId;

      const myRole = Math.random() < 0.25 ? 'impostor' : 'crewmate';

      // Distribute remaining roles
      const roleAssign: Record<number, 'crewmate' | 'impostor'> = {};
      const botIndices = [0, 1, 2, 3];
      if (myRole === 'crewmate') {
        const impBotIdx = botIndices[Math.floor(Math.random() * botIndices.length)];
        roleAssign[impBotIdx] = 'impostor';
      }

      const me: Player = {
        id: myId,
        name: localName,
        color: localColor,
        role: myRole,
        x: mapObj.spawnPoints[0].x,
        y: mapObj.spawnPoints[0].y,
        vx: 0,
        vy: 0,
        isAlive: true,
        isLocal: true,
        isBot: false,
        taskCompleted: false,
        taskProgress: 0,
        venting: false,
        currentVentId: null,
        killCooldown: 12,
        facingLeft: false,
        isMoving: false,
        targetPlayerId: null,
        activityTimer: 0,
        patrolTarget: null,
        botActionCooldown: 0,
        hasRainbow: admin1Unlocked,
        hasWings: admin45Unlocked,
        hasPeru: peruUnlocked,
        hasZelda: zeldaUnlocked,
      };

      const bots = spawnBots(localColor, mapObj.spawnPoints, roleAssign);
      playersRef.current = [me, ...bots];
    } else {
      // ONLINE LAN MULTIPLAYER MODE
      const localSId = socket?.url || `client_${Date.now()}`;
      localPlayerIdRef.current = localSId;

      const syncedPlayers: Player[] = lobbyPlayers.map((lp, idx) => {
        const isMe = lp.name === localName;
        const assignedRole = rolesMap[lp.id] || 'crewmate';
        const spawnPt = mapObj.spawnPoints[idx % mapObj.spawnPoints.length];

        return {
          id: lp.id,
          name: lp.name,
          color: lp.color,
          role: assignedRole,
          x: spawnPt.x,
          y: spawnPt.y,
          vx: 0,
          vy: 0,
          isAlive: true,
          isLocal: isMe,
          isBot: false,
          taskCompleted: false,
          taskProgress: 0,
          venting: false,
          currentVentId: null,
          killCooldown: 15,
          facingLeft: false,
          isMoving: false,
          targetPlayerId: null,
          activityTimer: 0,
          patrolTarget: null,
          botActionCooldown: 0,
          hasRainbow: isMe ? admin1Unlocked : undefined,
          hasWings: isMe ? admin45Unlocked : undefined,
          hasPeru: isMe ? peruUnlocked : undefined,
          hasZelda: isMe ? zeldaUnlocked : undefined,
        };
      });

      // If less than 5 players, fill slots with Bots to guarantee gameplay depth
      if (syncedPlayers.length < 5) {
        const existingColors = syncedPlayers.map((p) => p.color);
        const freeColors = (['red', 'blue', 'green', 'yellow', 'purple', 'black', 'white', 'orange', 'cyan', 'pink'] as PlayerColor[]).filter(
          (c) => !existingColors.includes(c)
        );
        const botNames = ['Simón', 'Koko', 'Beto', 'Susi'];

        const neededBots = 5 - syncedPlayers.length;
        for (let i = 0; i < neededBots; i++) {
          const spawnPt = mapObj.spawnPoints[(syncedPlayers.length + i) % mapObj.spawnPoints.length];
          syncedPlayers.push({
            id: `bot_fill_${i}`,
            name: botNames[i] || `Bot_${i}`,
            color: freeColors[i] || 'white',
            role: 'crewmate', // bots are crewmates in multiplayer to keep syncing deterministic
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
            killCooldown: 999,
            facingLeft: Math.random() < 0.5,
            isMoving: false,
            targetPlayerId: null,
            activityTimer: 0,
            patrolTarget: null,
            botActionCooldown: 0,
          });
        }
      }

      playersRef.current = syncedPlayers;
    }
  }, [isMultiplayer, lobbyPlayers, mapObj, rolesMap]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;

      // Quick access action shortcuts
      if (e.key === ' ') {
        e.preventDefault();
        triggerInteract();
      }
      if (e.key.toLowerCase() === 'q') {
        triggerKill();
      }
      if (e.key.toLowerCase() === 'r') {
        triggerReport();
      }
      if (e.key.toLowerCase() === 'v') {
        triggerVent();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Monitor real-time websocket packets for multi-player syncing
  useEffect(() => {
    if (!socket || !isMultiplayer) return;

    const handleNetworkMessage = (e: MessageEvent) => {
      try {
        const msg = JSON.parse(e.data);

        if (msg.type === 'sync_move') {
          // Sync another player's physical properties
          const senderId = msg.senderId;
          if (senderId !== localPlayerIdRef.current) {
            playersRef.current = playersRef.current.map((p) => {
              if (p.id === senderId) {
                return {
                  ...p,
                  x: msg.x,
                  y: msg.y,
                  vx: msg.vx,
                  vy: msg.vy,
                  facingLeft: msg.facingLeft,
                  isMoving: msg.isMoving,
                  venting: msg.venting,
                  currentVentId: msg.currentVentId,
                  hasRainbow: msg.hasRainbow,
                  hasWings: msg.hasWings,
                  hasPeru: msg.hasPeru,
                  hasZelda: msg.hasZelda,
                };
              }
              return p;
            });
          }
        } else if (msg.type === 'sync_task') {
          const senderId = msg.senderId;
          playersRef.current = playersRef.current.map((p) => {
            if (p.id === senderId) {
              return { ...p, taskProgress: msg.progress, taskCompleted: msg.completed };
            }
            return p;
          });
          gameAudio.playCableConnect();
        } else if (msg.type === 'sync_kill') {
          const victimId = msg.targetId;
          playersRef.current = playersRef.current.map((p) => {
            if (p.id === victimId) {
              return { ...p, isAlive: false, isMoving: false };
            }
            return p;
          });
          gameAudio.playKill();
        } else if (msg.type === 'report_body') {
          // Open voting meeting
          setMeetingReporter(msg.reporterName);
          setMeetingDeadBody(msg.deadName);
          setMeetingActive(true);
          setHasVoted(false);
          setVotes({});
          gameAudio.playError();
        } else if (msg.type === 'vote') {
          const voterId = msg.senderId;
          setVotes((prev) => ({ ...prev, [voterId]: msg.targetId }));
        } else if (msg.type === 'sync_victory') {
          setWinnerTeam(msg.winner);
          setVictoryMessage(msg.reason);
          if (msg.winner === rolesMap[localPlayerIdRef.current]) {
            gameAudio.playVictory();
          } else {
            gameAudio.playDefeat();
          }
        } else if (msg.type === 'sync_sabotage') {
          setSabotageActive(msg.sabotageType);
          if (msg.sabotageType === 'reactor' || msg.sabotageType === 'o2') {
            setSabotageTimer(35);
          } else if (msg.sabotageType === 'doors') {
            setSabotageTimer(12);
          }
          gameAudio.playError();
        } else if (msg.type === 'sync_fix_sabotage') {
          setSabotageActive(null);
          setSabotageTimer(0);
          gameAudio.playCableConnect();
        }
      } catch (err) {
        console.error('Error handling sync socket packet:', err);
      }
    };

    socket.addEventListener('message', handleNetworkMessage);
    return () => socket.removeEventListener('message', handleNetworkMessage);
  }, [socket, isMultiplayer, rolesMap]);

  // Main 60FPS Game loop and state manager
  useEffect(() => {
    let animFrameId: number;
    let lastTime = performance.now();

    const loop = (timestamp: number) => {
      const dt = (timestamp - lastTime) / 1000;
      lastTime = timestamp;

      if (!isPaused && !meetingActive && !winnerTeam) {
        updateGamePhysics(dt);
      }

      renderGame();
      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, [isPaused, meetingActive, winnerTeam, mapObj]);

  // Compute player physics and update bot behavior
  const updateGamePhysics = (dt: number) => {
    let players = [...playersRef.current];
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me) return;

    // Tick Sabotage States
    if (sabotageCooldown > 0) {
      setSabotageCooldown((prev) => Math.max(0, prev - dt));
    }

    if (sabotageActive && (sabotageActive === 'reactor' || sabotageActive === 'o2')) {
      setSabotageTimer((prev) => {
        const next = prev - dt;
        if (next <= 0) {
          setWinnerTeam('impostor');
          setVictoryMessage(
            sabotageActive === 'reactor'
              ? '¡SABOTAJE DEL REACTOR EXITOSO!'
              : '¡AGOTAMIENTO DE O2 COMPLETADO!'
          );
          gameAudio.playDefeat();
          return 0;
        }
        return next;
      });
    } else if (sabotageActive === 'doors') {
      setSabotageTimer((prev) => {
        const next = prev - dt;
        if (next <= 0) {
          setSabotageActive(null);
          return 0;
        }
        return next;
      });
    }

    // Dynamic walls list (include airshipDoors when closed)
    const activeWalls = (sabotageActive === 'doors' && mapObj.type === 'airship')
      ? [...mapObj.walls, ...airshipDoors]
      : mapObj.walls;

    // 1. Compute Joystick/Key/Touch directions
    let dx = 0;
    let dy = 0;

    // A. Check keyboard controls (WASD, Arrows, AZERTY ZQSD, and uppercase equivalents)
    const isUpPressed = keysRef.current['w'] || keysRef.current['z'] || keysRef.current['arrowup'];
    const isDownPressed = keysRef.current['s'] || keysRef.current['arrowdown'];
    const isLeftPressed = keysRef.current['a'] || keysRef.current['q'] || keysRef.current['arrowleft'];
    const isRightPressed = keysRef.current['d'] || keysRef.current['arrowright'];

    if (isUpPressed) dy = -1;
    if (isDownPressed) dy = 1;
    if (isLeftPressed) dx = -1;
    if (isRightPressed) dx = 1;

    // B. Apply mobile virtual stick displacement if active (overrides keyboard)
    if (joystickActive) {
      dx = joystickPosRef.current.x;
      dy = joystickPosRef.current.y;
      clickTargetRef.current = null; // joystick takes priority over touch-to-move click
    }

    // C. If keyboard movement is active, cancel any active click/touch-to-move target
    if (dx !== 0 || dy !== 0) {
      clickTargetRef.current = null;
    }

    // D. Apply click/touch-to-move if no other inputs are active and a target exists
    if (dx === 0 && dy === 0 && clickTargetRef.current) {
      const tx = clickTargetRef.current.x - me.x;
      const ty = clickTargetRef.current.y - me.y;
      const dist = Math.sqrt(tx * tx + ty * ty);

      if (dist > 10) {
        // Normalize direction and scale by full speed intensity
        dx = tx / dist;
        dy = ty / dist;
      } else {
        // Arrived at destination, clear target
        clickTargetRef.current = null;
      }
    }

    // 2. Move Local Player
    const speed = (me.role === 'impostor' ? 4.1 : 3.8) * adminSpeedMultiplier; // Impostors are slightly speedier, scaled by admin speed
    const updatedMe = movePlayer(me, dx, dy, speed, activeWalls, me.venting);
    if (!hasMoved && (updatedMe.vx !== 0 || updatedMe.vy !== 0)) {
      setHasMoved(true);
    }
    players = players.map((p) => (p.id === myId ? updatedMe : p));

    // 3. Update NPC Bots
    if (!botsFrozen) {
      players = updateNPCs(
        players,
        { ...mapObj, walls: activeWalls },
        myId,
        dt,
        sabotageActive,
        (impostor, victim) => {
          // AI Kill trigger
          playersRef.current = playersRef.current.map((p) =>
            p.id === victim.id ? { ...p, isAlive: false, isMoving: false } : p
          );
          gameAudio.playKill();

          if (isMultiplayer && socket) {
            socket.send(JSON.stringify({ type: 'sync_kill', targetId: victim.id }));
          }
          checkMatchVictoryState();
        },
        (reporter, deadBody) => {
          // AI Body Report trigger
          triggerMeeting(reporter.name, deadBody.name);
        },
        () => {
          // AI Solved Sabotage!
          setSabotageActive(null);
          setSabotageTimer(0);
          gameAudio.playCableConnect();
        }
      );
    } else {
      // Keep NPCs motionless
      players = players.map((p) => {
        if (p.id === myId) return p;
        return { ...p, vx: 0, vy: 0, isMoving: false };
      });
    }

    // 4. Update Cooldowns (especially Impostor Kill CD)
    players = updateCooldowns(players, dt);

    // Write back updated states
    playersRef.current = players;

    // 5. Broadcast localized move updates to server (Throttle frequency naturally with state changes)
    if (isMultiplayer && socket && (updatedMe.isMoving || frameTimeRef.current % 3 === 0)) {
      socket.send(
        JSON.stringify({
          type: 'sync_move',
          x: updatedMe.x,
          y: updatedMe.y,
          vx: updatedMe.vx,
          vy: updatedMe.vy,
          facingLeft: updatedMe.facingLeft,
          isMoving: updatedMe.isMoving,
          venting: updatedMe.venting,
          currentVentId: updatedMe.currentVentId,
          hasRainbow: updatedMe.hasRainbow,
          hasWings: updatedMe.hasWings,
          hasPeru: updatedMe.hasPeru,
          hasZelda: updatedMe.hasZelda,
        })
      );
    }

    frameTimeRef.current++;

    // 6. Refresh interface HUD interactability indicators
    refreshInteractability(updatedMe, players);

    // 7. Local check victory
    if (!isMultiplayer) {
      checkMatchVictoryState();
    }
  };

  // Compute buttons/interactions lights
  const refreshInteractability = (me: Player, players: Player[]) => {
    if (!me.isAlive) {
      setCanKill(false);
      setCanReport(false);
      setCanUse(false);
      setCanVent(false);
      return;
    }

    // A. Vent Check
    const standingVent = mapObj.vents.find((v) => Math.hypot(v.x - me.x, v.y - me.y) < 70);
    setCanVent(!!standingVent || me.venting);

    // B. Cable Task Check
    const standingTask = mapObj.tasks.find((t) => Math.hypot(t.x - me.x, t.y - me.y) < 80);
    const isMyTask = standingTask && !me.taskCompleted && me.role === 'crewmate';

    // Check if near active sabotage fix spot (for crewmates)
    let isSabotageFix = false;
    if (sabotageActive && me.role === 'crewmate') {
      if (sabotageActive === 'reactor' && mapObj.type === 'polus' && Math.hypot(300 - me.x, 1400 - me.y) < 100) {
        isSabotageFix = true;
      } else if (sabotageActive === 'o2' && mapObj.type === 'polus' && Math.hypot(350 - me.x, 250 - me.y) < 100) {
        isSabotageFix = true;
      } else if (sabotageActive === 'lights' && mapObj.type === 'airship' && Math.hypot(900 - me.x, 1100 - me.y) < 100) {
        isSabotageFix = true;
      }
    }

    setCanUse(!!isMyTask || isSabotageFix);

    // C. Corpse/Report Check
    const nearbyCorpse = players.find((p) => !p.isAlive && Math.hypot(p.x - me.x, p.y - me.y) < 180);
    setCanReport(!!nearbyCorpse);

    // D. Impostor Kill Check
    if (me.role === 'impostor') {
      const victims = players.filter(
        (p) => p.id !== me.id && p.isAlive && p.role === 'crewmate' && Math.hypot(p.x - me.x, p.y - me.y) < 95
      );
      setCanKill(victims.length > 0 && me.killCooldown === 0);
      setKillCDSeconds(Math.ceil(me.killCooldown));
    } else {
      setCanKill(false);
    }
  };

  // Render everything to 2D Canvas context
  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Make canvas resize dynamically inside container bounds
    const parent = containerRef.current;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // CAMERA SYSTEM: follow player with a smooth interpolation
    ctx.save();
    // Center camera on player coordinates
    const cameraX = canvas.width / 2 - me.x;
    const cameraY = canvas.height / 2 - me.y;
    ctx.translate(cameraX, cameraY);

    // Draw the active environment
    CanvasDraw.drawMap(ctx, mapObj, frameTimeRef.current);
    CanvasDraw.drawVents(ctx, mapObj.vents, me, frameTimeRef.current);
    CanvasDraw.drawTasks(ctx, mapObj.tasks, me, frameTimeRef.current);

    // Draw dead bodies underneath alive astronauts
    players.forEach((p) => {
      if (!p.isAlive) {
        CanvasDraw.drawDeadBody(ctx, p);
      }
    });

    // Draw alive player/bot sprites
    players.forEach((p) => {
      if (p.isAlive || !p.isAlive) {
        CanvasDraw.drawPlayer(ctx, p, me, frameTimeRef.current);
      }
    });

    // A. DRAW ACTIVE SABOTAGE REPAIR INDICATORS (Flashing red exclamation signs)
    if (sabotageActive && sabotageActive !== 'doors') {
      ctx.save();
      let sx = 0, sy = 0, label = '';
      if (sabotageActive === 'reactor' && mapObj.type === 'polus') {
        sx = 300; sy = 1400; label = 'REACTOR';
      } else if (sabotageActive === 'o2' && mapObj.type === 'polus') {
        sx = 350; sy = 250; label = 'OXÍGENO';
      } else if (sabotageActive === 'lights' && mapObj.type === 'airship') {
        sx = 900; sy = 1100; label = 'LUCES';
      }

      if (sx > 0 && sy > 0) {
        ctx.translate(sx, sy);
        // Draw flashing warning sign
        const isRed = Math.floor(frameTimeRef.current / 12) % 2 === 0;
        ctx.fillStyle = isRed ? '#EF4444' : '#F59E0B';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        
        // Warning diamond shape
        ctx.beginPath();
        ctx.moveTo(0, -25);
        ctx.lineTo(25, 0);
        ctx.lineTo(0, 25);
        ctx.lineTo(-25, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White exclamation mark
        ctx.fillStyle = '#FFF';
        ctx.font = '900 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', 0, 0);

        // Label above
        ctx.fillStyle = '#FFF';
        ctx.font = '900 11px sans-serif';
        ctx.fillText(`REPARAR ${label}`, 0, -35);
      }
      ctx.restore();
    }

    // B. DRAW AIRSHIP LOCKED DOORS
    if (sabotageActive === 'doors' && mapObj.type === 'airship') {
      airshipDoors.forEach((door) => {
        ctx.save();
        ctx.fillStyle = '#475569'; // Slate-600 steel doors
        ctx.fillRect(door.x, door.y, door.w, door.h);
        
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 4;
        ctx.strokeRect(door.x, door.y, door.w, door.h);

        // Draw warning hazard stripes
        ctx.strokeStyle = '#F59E0B'; // Amber lines
        ctx.lineWidth = 3;
        const spacing = 15;
        ctx.save();
        ctx.rect(door.x, door.y, door.w, door.h);
        ctx.clip();
        ctx.beginPath();
        if (door.w > door.h) {
          // Horizontal door
          for (let offset = -door.h; offset < door.w + door.h; offset += spacing) {
            ctx.moveTo(door.x + offset, door.y);
            ctx.lineTo(door.x + offset + door.h, door.y + door.h);
          }
        } else {
          // Vertical door
          for (let offset = -door.w; offset < door.h + door.w; offset += spacing) {
            ctx.moveTo(door.x, door.y + offset);
            ctx.lineTo(door.x + door.w, door.y + offset + door.w);
          }
        }
        ctx.stroke();
        ctx.restore();

        // Red flashing hazard bulb in center
        const flashRed = Math.floor(frameTimeRef.current / 15) % 2 === 0;
        ctx.fillStyle = flashRed ? '#EF4444' : '#7F1D1D';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(door.x + door.w / 2, door.y + door.h / 2, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    }

    ctx.restore();

    // C. DRAW SCREENSPACE OVERLAYS (Spotlight and emergency red vignette)
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    
    // Determine lighting radius
    let lightRadius = 260; // Standard crewmate radius
    if (me.role === 'impostor') {
      lightRadius = 350; // Impostors see perfectly
    } else if (sabotageActive === 'lights' && mapObj.type === 'airship') {
      lightRadius = 80; // Sabotaged crewmate light radius is tiny!
    }

    ctx.save();
    // Create radial gradient centered at screen center
    const grad = ctx.createRadialGradient(
      centerX,
      centerY,
      lightRadius * 0.4,
      centerX,
      centerY,
      lightRadius
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.94)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    // Flashing red warning overlay for critical sabotages
    if (sabotageActive && (sabotageActive === 'reactor' || sabotageActive === 'o2')) {
      ctx.save();
      const alpha = 0.15 + Math.sin(frameTimeRef.current * 0.1) * 0.15;
      ctx.fillStyle = `rgba(239, 68, 68, ${alpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  };

  // KILL Trigger
  const triggerKill = () => {
    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me || me.role !== 'impostor' || me.killCooldown > 0 || !me.isAlive) {
      gameAudio.playError();
      return;
    }

    // Find closest alive crewmate in range
    const targets = players.filter(
      (p) => p.id !== me.id && p.isAlive && p.role === 'crewmate' && Math.hypot(p.x - me.x, p.y - me.y) < 95
    );

    if (targets.length > 0) {
      const victim = targets[0];
      playersRef.current = players.map((p) =>
        p.id === victim.id ? { ...p, isAlive: false, isMoving: false } : p
      );
      gameAudio.playKill();

      // Reset CD
      playersRef.current = playersRef.current.map((p) =>
        p.id === me.id ? { ...p, killCooldown: 25 } : p
      );

      if (isMultiplayer && socket) {
        socket.send(JSON.stringify({ type: 'sync_kill', targetId: victim.id }));
      }

      checkMatchVictoryState();
    } else {
      gameAudio.playError();
    }
  };

  // REPORT Trigger
  const triggerReport = () => {
    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me || !me.isAlive) {
      gameAudio.playError();
      return;
    }

    const nearbyCorpse = players.find((p) => !p.isAlive && Math.hypot(p.x - me.x, p.y - me.y) < 180);

    if (nearbyCorpse) {
      triggerMeeting(me.name, nearbyCorpse.name);
    } else {
      gameAudio.playError();
    }
  };

  // VENT Trigger
  const triggerVent = () => {
    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me || !me.isAlive) {
      gameAudio.playError();
      return;
    }

    if (me.venting) {
      // Step out of vent
      const currentVent = mapObj.vents.find((v) => v.id === me.currentVentId);
      if (currentVent) {
        playersRef.current = players.map((p) =>
          p.id === myId ? { ...p, venting: false, currentVentId: null, x: currentVent.x, y: currentVent.y + 15 } : p
        );
        gameAudio.playClick();
      }
    } else {
      // Step into vent
      const standingVent = mapObj.vents.find((v) => Math.hypot(v.x - me.x, v.y - me.y) < 70);
      if (standingVent) {
        playersRef.current = players.map((p) =>
          p.id === myId ? { ...p, venting: true, currentVentId: standingVent.id, x: standingVent.x, y: standingVent.y } : p
        );
        gameAudio.playClick();
      } else {
        gameAudio.playError();
      }
    }
  };

  // INTERACT / USE Trigger
  const triggerInteract = () => {
    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);

    if (!me || !me.isAlive || me.venting) {
      gameAudio.playError();
      return;
    }

    // A. Check for Sabotage Repairs first (takes precedence)
    if (sabotageActive && me.role === 'crewmate') {
      if (sabotageActive === 'reactor' && mapObj.type === 'polus' && Math.hypot(300 - me.x, 1400 - me.y) < 100) {
        setReactorProgress(0);
        setSabotageFixStep('reactor');
        gameAudio.playClick();
        return;
      } else if (sabotageActive === 'o2' && mapObj.type === 'polus' && Math.hypot(350 - me.x, 250 - me.y) < 100) {
        // Generate random 5-digit O2 restoration code
        const code = Math.floor(10000 + Math.random() * 90000).toString();
        setO2Code(code);
        setO2Input('');
        setSabotageFixStep('o2');
        gameAudio.playClick();
        return;
      } else if (sabotageActive === 'lights' && mapObj.type === 'airship' && Math.hypot(900 - me.x, 1100 - me.y) < 100) {
        setLightsSwitches([false, false, false]);
        setSabotageFixStep('lights');
        gameAudio.playClick();
        return;
      }
    }

    // B. Otherwise check for Standard Tasks
    const standingTask = mapObj.tasks.find((t) => Math.hypot(t.x - me.x, t.y - me.y) < 80);
    if (standingTask && me.role === 'crewmate' && !me.taskCompleted) {
      setCurrentTask(standingTask.name);
      setActiveTask(standingTask);
      setShowTaskModal(true);
      gameAudio.playClick();
    } else {
      gameAudio.playError();
    }
  };

  // Completes Cables puzzle
  const completeTaskSuccess = () => {
    setShowTaskModal(false);
    const myId = localPlayerIdRef.current;

    playersRef.current = playersRef.current.map((p) =>
      p.id === myId ? { ...p, taskCompleted: true, taskProgress: 3 } : p
    );

    if (isMultiplayer && socket) {
      socket.send(JSON.stringify({ type: 'sync_task', progress: 3, completed: true }));
    }

    checkMatchVictoryState();
  };

  // Trigger global Emergency Meeting
  const triggerMeeting = (reporterName: string, deadBodyName: string) => {
    setMeetingReporter(reporterName);
    setMeetingDeadBody(deadBodyName);
    setMeetingActive(true);
    setHasVoted(false);
    setVotes({});
    gameAudio.playError();

    // Clear sabotage on meeting start!
    setSabotageActive(null);
    setSabotageTimer(0);
    setSabotageFixStep(null);

    // Reset venting state for everyone just in case
    playersRef.current = playersRef.current.map((p) => ({ ...p, venting: false, currentVentId: null }));

    if (isMultiplayer && socket) {
      socket.send(JSON.stringify({ type: 'report_body', reporterName, deadName: deadBodyName }));
    }
  };

  // Cast vote in meeting
  const castVote = (targetId: string | 'skip') => {
    if (hasVoted) return;

    const myId = localPlayerIdRef.current;
    setHasVoted(true);
    gameAudio.playClick();

    setVotes((prev) => ({ ...prev, [myId]: targetId }));

    if (isMultiplayer && socket) {
      socket.send(JSON.stringify({ type: 'vote', targetId }));
    } else {
      // OFFLINE MODE: Simulate bot voting right away
      setTimeout(() => {
        const activeVotes: Record<string, string> = { [myId]: targetId };
        const alivePlayers = playersRef.current.filter((p) => p.isAlive);

        alivePlayers.forEach((voter) => {
          if (voter.id !== myId) {
            // Bots vote: random choice among alive players, with 20% chance to skip
            const skipChance = Math.random() < 0.25;
            if (skipChance) {
              activeVotes[voter.id] = 'skip';
            } else {
              const eligibleTargets = alivePlayers.filter((p) => p.id !== voter.id);
              const selected = eligibleTargets[Math.floor(Math.random() * eligibleTargets.length)];
              activeVotes[voter.id] = selected.id;
            }
          }
        });

        setVotes(activeVotes);
        resolveMeetingVoting(activeVotes);
      }, 1500);
    }
  };

  // Process votes and eject player with highest votes
  const resolveMeetingVoting = (allVotes: Record<string, string>) => {
    const tally: Record<string, number> = { skip: 0 };
    Object.values(allVotes).forEach((v) => {
      tally[v] = (tally[v] || 0) + 1;
    });

    let highestVoteId = 'skip';
    let maxCount = tally['skip'];
    let tie = false;

    Object.keys(tally).forEach((key) => {
      if (key !== 'skip') {
        if (tally[key] > maxCount) {
          maxCount = tally[key];
          highestVoteId = key;
          tie = false;
        } else if (tally[key] === maxCount) {
          tie = true;
        }
      }
    });

    if (highestVoteId === 'skip' || tie) {
      setEjectionText('NADIE FUE EYECTADO (EMPATE O OMISIÓN)');
    } else {
      const ejected = playersRef.current.find((p) => p.id === highestVoteId);
      if (ejected) {
        playersRef.current = playersRef.current.map((p) =>
          p.id === highestVoteId ? { ...p, isAlive: false, isMoving: false } : p
        );

        const label = ejected.role === 'impostor' ? 'ERA el Impostor.' : 'NO era el Impostor.';
        setEjectionText(`${ejected.name.toUpperCase()} ${label}`);
      }
    }

    // Dismiss meeting after 4 seconds of ejection screen
    setTimeout(() => {
      setMeetingActive(false);
      setEjectionText(null);
      // Revive and clear offline target logs
      checkMatchVictoryState();
    }, 4000);
  };

  // Synchronized resolve in multiplayer mode
  useEffect(() => {
    if (!isMultiplayer || !meetingActive || ejectionText) return;

    // Check if everyone voted
    const alivePlayers = playersRef.current.filter((p) => p.isAlive);
    const voteKeys = Object.keys(votes);

    if (voteKeys.length >= alivePlayers.length && alivePlayers.length > 0) {
      resolveMeetingVoting(votes);
    }
  }, [votes, meetingActive, isMultiplayer]);

  // Admin Win Override trigger
  const triggerAdminWin = (team: 'crewmate' | 'impostor') => {
    setWinnerTeam(team);
    setVictoryMessage(team === 'crewmate' ? '¡VICTORIA DEL ADMINISTRADOR (TRIPULACIÓN)!' : '¡VICTORIA DEL ADMINISTRADOR (IMPOSTOR)!');
    if (team === 'crewmate') {
      gameAudio.playVictory();
    } else {
      gameAudio.playDefeat();
    }
    if (isMultiplayer && socket && isHost) {
      socket.send(JSON.stringify({
        type: 'sync_victory',
        winner: team,
        reason: team === 'crewmate' ? '¡VICTORIA DEL ADMINISTRADOR (TRIPULACIÓN)!' : '¡VICTORIA DEL ADMINISTRADOR (IMPOSTOR)!'
      }));
    }
  };

  // Checks win conditions
  const checkMatchVictoryState = () => {
    const players = playersRef.current;
    if (players.length === 0) return;

    const aliveCrew = players.filter((p) => p.isAlive && p.role === 'crewmate');
    const aliveImpostors = players.filter((p) => p.isAlive && p.role === 'impostor');

    // 1. Crewmates completed all tasks!
    const crewPlayers = players.filter((p) => p.role === 'crewmate' && !p.isBot); // ignore bots for total tasks completed metric to keep it balanced
    const allTasksDone = crewPlayers.length > 0 && crewPlayers.every((p) => p.taskCompleted);

    if (allTasksDone) {
      setWinnerTeam('crewmate');
      setVictoryMessage('¡TODAS LAS TAREAS COMPLETADAS!');
      gameAudio.playVictory();
      if (isMultiplayer && socket && isHost) {
        socket.send(JSON.stringify({ type: 'sync_victory', winner: 'crewmate', reason: '¡TODAS LAS TAREAS COMPLETADAS!' }));
      }
      return;
    }

    // 2. All Impostors are dead!
    if (aliveImpostors.length === 0) {
      setWinnerTeam('crewmate');
      setVictoryMessage('¡EL IMPOSTOR HA SIDO EXPULSADO!');
      gameAudio.playVictory();
      if (isMultiplayer && socket && isHost) {
        socket.send(JSON.stringify({ type: 'sync_victory', winner: 'crewmate', reason: '¡EL IMPOSTOR HA SIDO EXPULSADO!' }));
      }
      return;
    }

    // 3. Impostors outnumber or equal surviving crew!
    if (aliveCrew.length <= aliveImpostors.length) {
      setWinnerTeam('impostor');
      setVictoryMessage('¡EL IMPOSTOR HA ELIMINADO A LA TRIPULACIÓN!');
      gameAudio.playDefeat();
      if (isMultiplayer && socket && isHost) {
        socket.send(JSON.stringify({ type: 'sync_victory', winner: 'impostor', reason: '¡EL IMPOSTOR HA ELIMINADO A LA TRIPULACIÓN!' }));
      }
    }
  };

  // Joystick handlers for mobile
  const handleJoystickStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    joystickStartRef.current = { x: touch.clientX, y: touch.clientY };
    joystickPosRef.current = { x: 0, y: 0 };
    setJoystickPos({ x: 0, y: 0 });
    setJoystickActive(true);
  };

  const handleJoystickMove = (e: React.TouchEvent) => {
    if (!joystickStartRef.current) return;
    const touch = e.touches[0];
    const dx = touch.clientX - joystickStartRef.current.x;
    const dy = touch.clientY - joystickStartRef.current.y;

    const maxDist = 55;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Normalize coordinates to range [-1, 1]
    if (dist > 0) {
      const angle = Math.atan2(dy, dx);
      const intensity = Math.min(dist / maxDist, 1.0);
      const pos = {
        x: Math.cos(angle) * intensity,
        y: Math.sin(angle) * intensity,
      };
      joystickPosRef.current = pos;
      setJoystickPos(pos);
    } else {
      joystickPosRef.current = { x: 0, y: 0 };
      setJoystickPos({ x: 0, y: 0 });
    }
  };

  const handleJoystickEnd = () => {
    joystickStartRef.current = null;
    joystickPosRef.current = { x: 0, y: 0 };
    setJoystickPos({ x: 0, y: 0 });
    setJoystickActive(false);
  };

  // Canvas pointer handlers for tap-to-move / click-to-move
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Only move on left click or touch/stylus
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    // Pull focus to canvas so keyboard inputs work immediately
    if (canvasRef.current) {
      canvasRef.current.focus();
    }

    isPointerDownRef.current = true;
    updatePointerTarget(e);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    updatePointerTarget(e);
  };

  const handleCanvasPointerUp = () => {
    isPointerDownRef.current = false;
    clickTargetRef.current = null;
  };

  const updatePointerTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const players = playersRef.current;
    const myId = localPlayerIdRef.current;
    const me = players.find((p) => p.id === myId);
    if (!canvas || !me) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Convert screen coordinates to world coordinates
    const worldX = clickX - canvas.width / 2 + me.x;
    const worldY = clickY - canvas.height / 2 + me.y;

    clickTargetRef.current = { x: worldX, y: worldY };
  };

  // Vent Teleport Assist (arrows inside vents)
  const teleportToVent = (targetId: string) => {
    const myId = localPlayerIdRef.current;
    const targetVent = mapObj.vents.find((v) => v.id === targetId);
    if (targetVent) {
      playersRef.current = playersRef.current.map((p) =>
        p.id === myId ? { ...p, currentVentId: targetId, x: targetVent.x, y: targetVent.y } : p
      );
      gameAudio.playClick();
    }
  };

  const myId = localPlayerIdRef.current;
  const localPlayerObj = playersRef.current.find((p) => p.id === myId);
  const localPlayerRole = localPlayerObj?.role || 'crewmate';
  const remainingTasks = playersRef.current.filter((p) => p.role === 'crewmate' && !p.taskCompleted && !p.isBot).length;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-900 select-none">
      {/* GIANT RED EMERGENCY WARNING BANNER */}
      {sabotageActive && (sabotageActive === 'reactor' || sabotageActive === 'o2') && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-20 w-full max-w-md px-4 pointer-events-none animate-bounce">
          <div className="bg-[#EF4444] border-4 border-black rounded-2xl p-3 flex items-center justify-between shadow-xl">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-white animate-pulse" />
              <div className="flex flex-col text-left">
                <span className="text-white font-black text-xs uppercase tracking-wider">
                  {sabotageActive === 'reactor' ? '¡FUSIÓN DE REACTOR!' : '¡FUGA DE OXÍGENO!'}
                </span>
                <span className="text-yellow-300 text-[10px] font-black uppercase">
                  {sabotageActive === 'reactor' ? 'ESTABILIZA EN EL COMPARTIMIENTO SUR' : 'RECONECTA EN COMPARTIMIENTO O2'}
                </span>
              </div>
            </div>
            <div className="bg-black/40 px-3 py-1.5 border-2 border-black rounded-xl text-white font-mono font-black text-md">
              {Math.ceil(sabotageTimer)}s
            </div>
          </div>
        </div>
      )}

      {/* 1. Main Rendering Stage */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full">
        <canvas
          ref={canvasRef}
          className="w-full h-full block outline-none cursor-crosshair touch-none"
          tabIndex={0}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
        />
      </div>

      {/* 2. Top-Left HUD Info */}
      <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 pointer-events-none">
        <div className="bg-[#2D2D44] border-4 border-black p-4 rounded-2xl flex flex-col pointer-events-auto shadow-md">
          <span className="text-[#FFC107] font-black uppercase text-xs tracking-wider">
            MAPA: {mapObj.name}
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`w-3.5 h-3.5 rounded-full border-2 border-black ${
                localPlayerObj?.isAlive ? 'bg-[#4CAF50] animate-pulse' : 'bg-red-500'
              }`}
            />
            <span className="text-white font-black text-xs uppercase">
              {localPlayerObj?.isAlive ? 'VIVO' : 'ESPECTADOR'}
            </span>
          </div>
          <span className="text-slate-300 text-[10px] font-black uppercase tracking-wide mt-1">
            VIVOS: {playersRef.current.filter((p) => p.isAlive).length} / {playersRef.current.length}
          </span>
        </div>

        {localPlayerRole === 'crewmate' ? (
          <div className="bg-[#2D2D44] border-4 border-black rounded-xl px-4 py-2 flex items-center gap-2 pointer-events-auto shadow-sm">
            <CheckCircle className="w-5 h-5 text-[#4CAF50]" />
            <span className="text-slate-200 text-xs font-black uppercase tracking-wider">
              TAREAS RESTANTES: {remainingTasks}
            </span>
          </div>
        ) : (
          <div className="bg-[#B91C1C] border-4 border-black rounded-xl px-4 py-2 flex items-center gap-2 pointer-events-auto shadow-sm animate-pulse">
            <Flame className="w-5 h-5 text-yellow-400" />
            <span className="text-white text-xs font-black uppercase tracking-wider">
              ROL: IMPOSTOR ESPACIAL
            </span>
          </div>
        )}
      </div>

      {/* 3. Top-Right Pause Controls */}
      <div className="absolute top-4 right-4 z-20 flex gap-2">
        {(admin1Unlocked || localName.toUpperCase() === 'ADMIN1') && (
          <button
            id="admin-btn"
            onClick={() => {
              setShowAdminPanel(true);
              gameAudio.playClick();
            }}
            className="bg-purple-600 hover:bg-purple-500 text-white font-black px-4 py-2.5 rounded-2xl border-4 border-black shadow-[0_4px_0_#4c1d95] active:shadow-none active:translate-y-1 transition text-xs cursor-pointer flex items-center gap-2 animate-pulse"
          >
            <Crown className="w-4 h-4 text-yellow-300 animate-bounce" />
            <span>CONSOLA ADMIN</span>
          </button>
        )}
        <button
          id="controls-toggle-btn"
          onClick={() => {
            setShowVirtualControls((prev) => !prev);
            gameAudio.playClick();
          }}
          className={`p-3 rounded-2xl border-4 border-black active:shadow-none active:translate-y-1 transition cursor-pointer flex items-center gap-1.5 ${
            showVirtualControls 
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_4px_0_#064E3B]' 
              : 'bg-[#2D2D44] hover:bg-slate-700 text-slate-200 shadow-[0_4px_0_#1E1E2F]'
          }`}
          title="Alternar Controles en Pantalla"
        >
          <Laptop className="w-5 h-5 stroke-[2.5]" />
          <span className="text-[10px] font-black uppercase hidden sm:inline">CONTROLES</span>
        </button>
        <button
          id="pause-btn"
          onClick={() => {
            setIsPaused(true);
            gameAudio.playClick();
          }}
          className="bg-[#FF6321] hover:bg-[#FF7D42] text-white p-3 rounded-2xl border-4 border-black shadow-[0_4px_0_#992E00] active:shadow-none active:translate-y-1 transition cursor-pointer"
        >
          <Pause className="w-5 h-5 stroke-[3]" />
        </button>
      </div>

      {/* 4. Venting navigation overlays (Only when inside a vent) */}
      {localPlayerObj?.venting && (
        <div className="absolute inset-x-0 bottom-40 flex justify-center gap-4 z-20">
          {mapObj.vents
            .find((v) => v.id === localPlayerObj.currentVentId)
            ?.connectedTo.map((targetVentId) => (
              <button
                key={targetVentId}
                onClick={() => teleportToVent(targetVentId)}
                className="bg-[#2196F3] hover:bg-[#42A5F5] text-white font-black px-4 py-2.5 rounded-xl flex items-center gap-2 border-[4px] border-black shadow-[0_4px_0_#0D47A1] active:shadow-none active:translate-y-1 transition text-xs cursor-pointer"
              >
                IR AL VENTILADOR {targetVentId.split('_')[1].toUpperCase()} <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            ))}
        </div>
      )}

      {/* 4.5 Navigation Help Guide Overlay */}
      {!hasMoved && !meetingActive && !winnerTeam && !isPaused && (
        <div className="absolute left-1/2 bottom-28 -translate-x-1/2 z-20 w-[90%] max-w-sm text-center pointer-events-none animate-pulse">
          <div className="bg-[#1E293B]/95 border-2 border-[#475569] px-4 py-3 rounded-2xl shadow-2xl flex flex-col items-center gap-1">
            <span className="text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider">
              🎮 GUÍA DE MOVIMIENTO 🎮
            </span>
            <span className="text-slate-200 text-[10px] font-bold leading-normal text-center">
              Presiona <span className="text-yellow-400 font-black">WASD</span> o <span className="text-yellow-400 font-black">Flechas</span>, arrastra el <span className="text-yellow-400 font-black">Joystick</span>, o simplemente <span className="text-[#38BDF8] font-black">haz clic / toca</span> el mapa para caminar.
            </span>
          </div>
        </div>
      )}

      {/* 5. Mobile Virtual Joystick Panel */}
      {showVirtualControls && !meetingActive && !winnerTeam && !isPaused && (
        <div
          className="absolute bottom-6 left-6 w-32 h-32 rounded-full bg-slate-950/40 border-4 border-slate-700/60 flex items-center justify-center z-10 touch-none shadow-lg"
          onTouchStart={handleJoystickStart}
          onTouchMove={handleJoystickMove}
          onTouchEnd={handleJoystickEnd}
        >
          <div
            className="w-12 h-12 rounded-full bg-slate-300 border-2 border-slate-100 shadow-xl"
            style={{
              transform: `translate(${joystickPos.x * 30}px, ${joystickPos.y * 30}px)`,
              transition: 'transform 0.05s linear',
            }}
          />
        </div>
      )}

      {/* 6. Mobile / Desktop Action buttons Panel */}
      {(!isPaused && !meetingActive && !winnerTeam) && (
        <div className="absolute bottom-6 right-6 z-20 flex flex-col md:flex-row gap-4 items-end">
          {/* A.0. SABOTAGE BUTTON (Impostor only) */}
          {localPlayerRole === 'impostor' && (
            <button
              id="sabotage-btn"
              onClick={() => {
                setShowSabotageModal(true);
                gameAudio.playClick();
              }}
              disabled={sabotageCooldown > 0 || sabotageActive !== null}
              className={`relative w-20 h-20 rounded-full border-[5px] border-black font-black text-[10px] flex flex-col items-center justify-center transition transform active:scale-95 select-none ${
                sabotageCooldown <= 0 && sabotageActive === null
                  ? 'bg-[#E11D48] hover:bg-[#F43F5E] text-white shadow-[0_5px_0_#9F1239] cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border-black/50 opacity-60'
              }`}
            >
              <span>SABOTAJE</span>
              {(sabotageCooldown > 0 || sabotageActive !== null) && (
                <div className="absolute inset-0 bg-black/85 rounded-full flex flex-col items-center justify-center text-xs font-black text-[#EF4444] border-4 border-black">
                  {sabotageCooldown > 0 ? `${Math.ceil(sabotageCooldown)}s` : 'ACTIVO'}
                </div>
              )}
            </button>
          )}

          {/* A. KILL BUTTON (Impostor only) */}
          {localPlayerRole === 'impostor' && (
            <button
              id="kill-btn"
              onClick={triggerKill}
              disabled={!canKill}
              className={`relative w-20 h-20 rounded-full border-[5px] border-black font-black text-xs flex flex-col items-center justify-center transition transform active:scale-95 select-none ${
                canKill
                  ? 'bg-[#EF4444] hover:bg-[#F87171] text-white shadow-[0_5px_0_#991B1B] cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border-black/50 opacity-60'
              }`}
            >
              <span>MATAR</span>
              {killCDSeconds > 0 && (
                <div className="absolute inset-0 bg-black/80 rounded-full flex items-center justify-center text-xl font-black text-[#EF4444] border-4 border-black">
                  {killCDSeconds}s
                </div>
              )}
            </button>
          )}

          {/* B. REPORT BUTTON (Everyone) */}
          <button
            id="report-btn"
            onClick={triggerReport}
            disabled={!canReport}
            className={`w-20 h-20 rounded-full border-[5px] border-black font-black text-xs flex items-center justify-center transition transform active:scale-95 select-none ${
              canReport
                ? 'bg-[#FFC107] hover:bg-[#FFD54F] text-black shadow-[0_5px_0_#CC9A06] cursor-pointer'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border-black/50 opacity-60'
            }`}
          >
            REPORT
          </button>

          {/* C. VENT BUTTON (Everyone but mainly Impostor/Interact) */}
          {localPlayerRole === 'impostor' && (
            <button
              id="vent-btn"
              onClick={triggerVent}
              disabled={!canVent}
              className={`w-20 h-20 rounded-full border-[5px] border-black font-black text-xs flex items-center justify-center transition transform active:scale-95 select-none ${
                canVent
                  ? 'bg-[#2196F3] hover:bg-[#42A5F5] text-white shadow-[0_5px_0_#0D47A1] cursor-pointer'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border-black/50 opacity-60'
              }`}
            >
              {localPlayerObj?.venting ? 'SALIR' : 'VENT'}
            </button>
          )}

          {/* D. USE / TASK BUTTON */}
          <button
            id="use-btn"
            onClick={triggerInteract}
            disabled={!canUse}
            className={`w-20 h-20 rounded-full border-[5px] border-black font-black text-xs flex items-center justify-center transition transform active:scale-95 select-none ${
              canUse
                ? 'bg-[#4CAF50] hover:bg-[#5ED162] text-white shadow-[0_5px_0_#2E7D32] animate-pulse cursor-pointer'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed border-black/50 opacity-60'
            }`}
          >
            TAREA
          </button>
        </div>
      )}

      {/* 7. PAUSE OVERLAY */}
      {isPaused && (
        <div id="pause-overlay" className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="bg-[#2D2D44] border-[8px] border-black p-8 rounded-[36px] w-full max-w-sm text-center shadow-2xl space-y-6">
            <h3 className="text-3xl font-black text-white italic tracking-tighter text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)] uppercase">PARTIDA PAUSADA</h3>
            <p className="text-slate-300 text-xs font-bold uppercase tracking-wider">Puedes reanudar tu partida o abandonar para regresar al lobby principal.</p>

            <div className="flex flex-col gap-4">
              <button
                id="resume-btn"
                onClick={() => {
                  setIsPaused(false);
                  gameAudio.playClick();
                }}
                className="w-full bg-[#4CAF50] hover:bg-[#5ED162] text-white font-black py-3 rounded-xl border-4 border-black shadow-[0_4px_0_#2E7D32] active:shadow-none active:translate-y-1 transition cursor-pointer uppercase text-sm"
              >
                Reanudar
              </button>
              <button
                id="exit-game-btn"
                onClick={onExit}
                className="w-full bg-[#EF4444] hover:bg-[#F87171] text-white font-black py-3 rounded-xl border-4 border-black shadow-[0_4px_0_#991B1B] active:shadow-none active:translate-y-1 transition cursor-pointer uppercase text-sm"
              >
                Salir al Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN CONTROL PANEL OVERLAY (Only ADMIN1) */}
      {showAdminPanel && (admin1Unlocked || localName.toUpperCase() === 'ADMIN1') && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none animate-fade-in">
          <div className="relative bg-[#1E1B4B] border-[8px] border-purple-500 rounded-[36px] w-full max-w-lg overflow-hidden shadow-[0_0_30px_rgba(168,85,247,0.5)] flex flex-col">
            
            {/* Header */}
            <div className="bg-[#0F172A] px-6 py-4 flex items-center justify-between border-b-[6px] border-purple-500">
              <div className="flex items-center gap-3">
                <Crown className="w-8 h-8 text-yellow-300 animate-pulse" />
                <div className="flex flex-col text-left">
                  <span className="text-purple-400 font-black tracking-tighter text-2xl uppercase italic drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
                    CONSOLA ADMIN1
                  </span>
                  <span className="text-green-400 font-mono text-[10px] uppercase tracking-widest animate-pulse">
                    [MODO DIOS: ACTIVO]
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowAdminPanel(false)}
                className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[4]" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              
              {/* TROLL AND UTILITY ACTIONS */}
              <div className="space-y-3">
                <span className="text-purple-300 text-[11px] font-black uppercase tracking-wider block text-left">
                  ⚡ EFECTOS Y CONTROLES DEL JUGADOR
                </span>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Super Speed Button */}
                  <button
                    onClick={() => {
                      setAdminSpeedMultiplier((prev) => (prev === 1 ? 3 : 1));
                      gameAudio.playClick();
                    }}
                    className={`p-3 rounded-2xl border-4 border-black text-left flex flex-col justify-between h-20 shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer ${
                      adminSpeedMultiplier > 1
                        ? 'bg-green-600 text-white shadow-[0_4px_0_#15803d]'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    <Zap className="w-5 h-5" />
                    <span className="font-black text-[11px] uppercase">
                      SUPER VELOCIDAD: {adminSpeedMultiplier > 1 ? 'ON (3X)' : 'OFF (1X)'}
                    </span>
                  </button>

                  {/* Freeze Bots Button */}
                  <button
                    onClick={() => {
                      setBotsFrozen((prev) => !prev);
                      gameAudio.playClick();
                    }}
                    className={`p-3 rounded-2xl border-4 border-black text-left flex flex-col justify-between h-20 shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer ${
                      botsFrozen
                        ? 'bg-blue-600 text-white shadow-[0_4px_0_#1d4ed8]'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    <Pause className="w-5 h-5" />
                    <span className="font-black text-[11px] uppercase">
                      CONGELAR NPCs: {botsFrozen ? 'SÍ (CONGELADOS)' : 'NO'}
                    </span>
                  </button>
                </div>
              </div>

              {/* TROLL ACTIONS GRID */}
              <div className="space-y-3">
                <span className="text-purple-300 text-[11px] font-black uppercase tracking-wider block text-left">
                  🤡 ACCIONES DE TROLEO DIRECTO
                </span>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Rename Everyone */}
                  <button
                    onClick={() => {
                      const trollNames = ['CONO', 'CHORIZO', 'NOOB', 'PATO', 'PAYASO', 'PATO CLON', 'SOPAIPILLA'];
                      playersRef.current = playersRef.current.map((p) => {
                        if (p.id === myId) return p;
                        const randomName = trollNames[Math.floor(Math.random() * trollNames.length)];
                        return { ...p, name: randomName };
                      });
                      gameAudio.playClick();
                    }}
                    className="p-3 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl border-4 border-black text-left flex flex-col justify-between h-20 shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer"
                  >
                    <Terminal className="w-5 h-5" />
                    <span className="font-black text-[11px] uppercase">
                      CAMBIAR NOMBRES
                    </span>
                  </button>

                  {/* Random Teleport */}
                  <button
                    onClick={() => {
                      playersRef.current = playersRef.current.map((p) => {
                        const rx = 100 + Math.random() * (mapObj.width - 200);
                        const ry = 100 + Math.random() * (mapObj.height - 200);
                        return { ...p, x: rx, y: ry };
                      });
                      gameAudio.playClick();
                    }}
                    className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl border-4 border-black text-left flex flex-col justify-between h-20 shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer"
                  >
                    <RefreshCw className="w-5 h-5" />
                    <span className="font-black text-[11px] uppercase">
                      TELETRANSPORTAR TODOS
                    </span>
                  </button>

                  {/* Mass Slaughter */}
                  <button
                    onClick={() => {
                      playersRef.current = playersRef.current.map((p) => {
                        if (p.id === myId) return p;
                        return { ...p, isAlive: false };
                      });
                      gameAudio.playKill();
                      gameAudio.playError();
                    }}
                    className="p-3 bg-red-700 hover:bg-red-600 text-white rounded-2xl border-4 border-black text-left flex flex-col justify-between h-20 shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer col-span-2"
                  >
                    <Skull className="w-5 h-5 text-red-300" />
                    <span className="font-black text-[11px] uppercase">
                      💀 EXTERMINAR TODOS LOS TRIPULANTES/BOTS
                    </span>
                  </button>
                </div>
              </div>

              {/* GAME STATE MANIPULATION */}
              <div className="space-y-3">
                <span className="text-purple-300 text-[11px] font-black uppercase tracking-wider block text-left">
                  🏆 CONTROLES DE PARTIDA E INSTA-VICTORIA
                </span>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* Crew Win */}
                  <button
                    onClick={() => {
                      triggerAdminWin('crewmate');
                      setShowAdminPanel(false);
                    }}
                    className="p-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl border-4 border-black font-black text-xs uppercase shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer"
                  >
                    GANAR (TRIPULACIÓN)
                  </button>

                  {/* Impostor Win */}
                  <button
                    onClick={() => {
                      triggerAdminWin('impostor');
                      setShowAdminPanel(false);
                    }}
                    className="p-3 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl border-4 border-black font-black text-xs uppercase shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer"
                  >
                    GANAR (IMPOSTOR)
                  </button>

                  {/* Force Meeting */}
                  <button
                    onClick={() => {
                      triggerMeeting(localName, '');
                      setShowAdminPanel(false);
                    }}
                    className="p-3 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl border-4 border-black font-black text-xs uppercase shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition cursor-pointer col-span-2"
                  >
                    📢 EXIGIR REUNIÓN DE EMERGENCIA INMEDIATA
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 8. INTERACTIVE DYNAMIC MULTI-TASK SWITCHER */}
      {showTaskModal && activeTask && (
        activeTask.type === 'download' ? (
          <DownloadTask onComplete={completeTaskSuccess} onClose={() => { setShowTaskModal(false); setActiveTask(null); }} />
        ) : activeTask.type === 'memory' ? (
          <MemoryTask onComplete={completeTaskSuccess} onClose={() => { setShowTaskModal(false); setActiveTask(null); }} />
        ) : (
          <CablesTask onComplete={completeTaskSuccess} onClose={() => { setShowTaskModal(false); setActiveTask(null); }} />
        )
      )}

      {/* SABOTAGE MENU MODAL (Impostor Only) */}
      {showSabotageModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 select-none animate-fade-in">
          <div className="relative bg-[#2D2D44] border-[8px] border-black rounded-[36px] w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-[#1E293B] px-6 py-4 flex items-center justify-between border-b-[6px] border-black">
              <div className="flex flex-col text-left">
                <span className="text-red-500 font-black tracking-tighter text-2xl uppercase italic text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
                  TABLA DE SABOTAJES
                </span>
                <span className="text-slate-300 text-xs font-black uppercase tracking-widest">
                  SELECCIONA OBJETIVO DE CORRUPCIÓN
                </span>
              </div>
              <button
                onClick={() => setShowSabotageModal(false)}
                className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[4]" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {mapObj.type === 'polus' ? (
                <>
                  {/* Polus Sabotages */}
                  <button
                    onClick={() => triggerSabotageAction('reactor')}
                    className="w-full p-4 bg-[#EF4444] hover:bg-[#F87171] border-4 border-black rounded-2xl flex items-center justify-between shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition group cursor-pointer text-white"
                  >
                    <div className="flex items-center gap-3">
                      <Flame className="w-8 h-8 group-hover:animate-bounce" />
                      <div className="text-left">
                        <div className="font-black uppercase text-sm">FUSIÓN DE REACTOR</div>
                        <div className="text-[10px] text-red-200 uppercase font-black">Límite de tiempo: 35s. Impostor gana si no se repara.</div>
                      </div>
                    </div>
                    <span className="bg-black/40 px-3 py-1.5 rounded-xl border-2 border-black font-black text-xs">CD: 40s</span>
                  </button>

                  <button
                    onClick={() => triggerSabotageAction('o2')}
                    className="w-full p-4 bg-[#FF6321] hover:bg-[#FF7D42] border-4 border-black rounded-2xl flex items-center justify-between shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition group cursor-pointer text-white"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldAlert className="w-8 h-8 group-hover:animate-bounce" />
                      <div className="text-left">
                        <div className="font-black uppercase text-sm">CORTAR VENTILACIÓN O2</div>
                        <div className="text-[10px] text-amber-200 uppercase font-black">Límite de tiempo: 35s. Impostor gana si no se repara.</div>
                      </div>
                    </div>
                    <span className="bg-black/40 px-3 py-1.5 rounded-xl border-2 border-black font-black text-xs">CD: 40s</span>
                  </button>
                </>
              ) : (
                <>
                  {/* Airship Sabotages */}
                  <button
                    onClick={() => triggerSabotageAction('lights')}
                    className="w-full p-4 bg-[#2196F3] hover:bg-[#42A5F5] border-4 border-black rounded-2xl flex items-center justify-between shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition group cursor-pointer text-white"
                  >
                    <div className="flex items-center gap-3">
                      <EyeOff className="w-8 h-8 group-hover:animate-bounce" />
                      <div className="text-left">
                        <div className="font-black uppercase text-sm">CORTAR CORRIENTE LUCES</div>
                        <div className="text-[10px] text-sky-100 uppercase font-black">Ciega a los tripulantes reduciendo drásticamente su visión.</div>
                      </div>
                    </div>
                    <span className="bg-black/40 px-3 py-1.5 rounded-xl border-2 border-black font-black text-xs">CD: 30s</span>
                  </button>

                  <button
                    onClick={() => triggerSabotageAction('doors')}
                    className="w-full p-4 bg-[#4CAF50] hover:bg-[#5ED162] border-4 border-black rounded-2xl flex items-center justify-between shadow-[0_4px_0_black] active:translate-y-1 active:shadow-none transition group cursor-pointer text-white"
                  >
                    <div className="flex items-center gap-3">
                      <Wrench className="w-8 h-8 group-hover:animate-bounce" />
                      <div className="text-left">
                        <div className="font-black uppercase text-sm">BLOQUEAR COMPARTIMIENTOS</div>
                        <div className="text-[10px] text-emerald-100 uppercase font-black">Sella todas las puertas metálicas durante 12 segundos.</div>
                      </div>
                    </div>
                    <span className="bg-black/40 px-3 py-1.5 rounded-xl border-2 border-black font-black text-xs">CD: 30s</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SABOTAGE REPAIR MODAL OVERLAYS */}
      {sabotageFixStep && (
        <div className="fixed inset-0 bg-black/85 flex items-center justify-center z-50 p-4 select-none animate-fade-in">
          <div className="relative bg-[#1E293B] border-[8px] border-black rounded-[36px] w-full max-w-md overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-[#0F172A] px-6 py-4 flex items-center justify-between border-b-[6px] border-black">
              <div className="flex flex-col text-left">
                <span className="text-red-500 font-black tracking-tighter text-2xl uppercase italic text-stroke-sm drop-shadow-[0_2px_0_rgba(0,0,0,0.5)]">
                  REPARACIÓN CRÍTICA
                </span>
                <span className="text-slate-300 text-xs font-black uppercase tracking-widest">
                  {sabotageFixStep === 'reactor' ? 'REACTOR TERMONUCLEAR' : sabotageFixStep === 'o2' ? 'SISTEMA DE OXÍGENO' : 'INTERRUPTORES DE ENERGÍA'}
                </span>
              </div>
              <button
                onClick={() => setSabotageFixStep(null)}
                className="bg-[#EF4444] hover:bg-[#F87171] border-4 border-black text-white p-1.5 rounded-xl shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[4]" />
              </button>
            </div>

            <div className="p-8 flex flex-col items-center justify-center space-y-6">
              {sabotageFixStep === 'reactor' && (
                <div className="w-full flex flex-col items-center space-y-6 text-center">
                  <p className="text-slate-300 text-xs font-bold uppercase tracking-wide leading-relaxed">
                    MANTÉN PRESIONADO EL ESCÁNER DE ENERGÍA PARA ESTABILIZAR EL NÚCLEO
                  </p>
                  
                  {/* Scanner area */}
                  <button
                    onMouseDown={() => setHoldingReactor(true)}
                    onMouseUp={() => setHoldingReactor(false)}
                    onMouseLeave={() => setHoldingReactor(false)}
                    onTouchStart={() => setHoldingReactor(true)}
                    onTouchEnd={() => setHoldingReactor(false)}
                    className={`w-32 h-32 rounded-full border-[8px] border-black flex flex-col items-center justify-center transition-transform transform active:scale-95 ${
                      holdingReactor ? 'bg-red-500/30 border-red-500 shadow-[0_0_20px_#EF4444]' : 'bg-[#EF4444] hover:bg-[#F87171] border-black shadow-[0_6px_0_#991B1B]'
                    } cursor-pointer`}
                  >
                    <Flame className={`w-14 h-14 text-white ${holdingReactor ? 'animate-pulse' : ''}`} />
                  </button>

                  {/* Progress bar */}
                  <div className="w-full bg-black/50 border-4 border-black rounded-xl h-8 overflow-hidden relative">
                    <div
                      className="h-full bg-[#EF4444] transition-all duration-75"
                      style={{ width: `${reactorProgress}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-black text-sm text-white drop-shadow-[0_2px_0_black]">
                      {reactorProgress}% ESTABILIZADO
                    </span>
                  </div>
                </div>
              )}

              {sabotageFixStep === 'o2' && (
                <div className="w-full flex flex-col items-center space-y-5">
                  <div className="text-center">
                    <p className="text-slate-300 text-xs font-bold uppercase tracking-wide">
                      INTRODUCE CÓDIGO DE REESTABLECIMIENTO
                    </p>
                    <div className="mt-2 text-[#FFC107] font-mono text-xl font-black bg-black/60 px-4 py-2 border-2 border-black rounded-xl">
                      CÓDIGO: {o2Code}
                    </div>
                  </div>

                  {/* Keypad Display */}
                  <div className="w-full bg-slate-900 border-4 border-black p-4 rounded-2xl text-center">
                    <span className="font-mono text-3xl font-black text-[#EF4444] tracking-widest block min-h-[40px]">
                      {o2Input || '------'}
                    </span>
                  </div>

                  {/* 3x3 Keypad buttons */}
                  <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((val) => (
                      <button
                        key={val}
                        onClick={() => handleO2KeypadPress(val)}
                        className={`py-3 rounded-xl border-4 border-black font-black uppercase text-sm shadow-[0_3px_0_black] active:translate-y-0.5 active:shadow-none transition ${
                          val === 'C'
                            ? 'bg-amber-500 hover:bg-amber-400 text-white shadow-[0_3px_0_#975A16]'
                            : val === 'OK'
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-[0_3px_0_#22543D]'
                            : 'bg-slate-700 hover:bg-slate-600 text-white'
                        } cursor-pointer`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sabotageFixStep === 'lights' && (
                <div className="w-full flex flex-col items-center space-y-6">
                  <p className="text-slate-300 text-xs font-bold uppercase tracking-wide text-center">
                    ENCIENDE TODOS LOS FUSIBLES AUXILIARES DE LA NAVE
                  </p>

                  <div className="flex justify-around w-full max-w-sm bg-black/40 border-4 border-black p-6 rounded-3xl">
                    {lightsSwitches.map((isOn, idx) => (
                      <div key={idx} className="flex flex-col items-center space-y-3">
                        <span className="text-[10px] font-black text-slate-400 uppercase">FUSIBLE {idx + 1}</span>
                        <button
                          onClick={() => toggleLightSwitch(idx)}
                          className={`w-12 h-24 border-4 border-black rounded-xl relative transition-colors ${
                            isOn ? 'bg-emerald-500 shadow-[0_0_15px_#10B981]' : 'bg-red-500/30'
                          } cursor-pointer`}
                        >
                          <div
                            className={`w-10 h-10 bg-slate-200 border-2 border-black rounded-md absolute left-0 right-0 mx-auto transition-all ${
                              isOn ? 'top-1 bg-white' : 'bottom-1 bg-slate-400'
                            }`}
                          />
                        </button>
                        <span className={`text-[10px] font-black uppercase ${isOn ? 'text-emerald-400' : 'text-red-500'}`}>
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 9. VOTING EMERGENCY MEETING OVERLAY */}
      {meetingActive && (
        <div id="meeting-overlay" className="fixed inset-0 bg-[#141527] flex flex-col z-40 p-6 overflow-y-auto" style={{ background: 'radial-gradient(circle at center, #1B1E4B 0%, #0A0B1E 100%)' }}>
          {/* Alarm screen flash if newly reported */}
          {!ejectionText && (
            <div className="bg-[#B91C1C] border-[6px] border-black rounded-[28px] p-6 text-center max-w-2xl mx-auto w-full mb-6 flex flex-col items-center shadow-lg">
              <ShieldAlert className="w-16 h-16 text-white animate-bounce mb-2 drop-shadow-[0_3px_0_rgba(0,0,0,1)]" />
              <h2 className="text-3xl md:text-4xl font-black text-white italic tracking-tighter text-stroke-sm drop-shadow-[0_3px_0_rgba(0,0,0,0.5)] uppercase">¡REUNIÓN DE EMERGENCIA!</h2>
              <p className="text-yellow-300 text-xs font-black uppercase tracking-widest mt-1">
                Reportado por: <span className="text-white font-black bg-black/40 px-3 py-1 rounded-full">{meetingReporter}</span>
              </p>
              <p className="text-slate-100 text-xs mt-2 uppercase font-bold">
                Cuerpo de <span className="text-yellow-400 font-black">{meetingDeadBody}</span> encontrado.
              </p>
            </div>
          )}

          {/* Voting profiles list */}
          {!ejectionText ? (
            <div className="max-w-2xl mx-auto w-full flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-slate-300 font-black text-center text-xs uppercase tracking-widest mb-2">
                  ¿QUIÉN ES EL IMPOSTOR? VOTA A CONTINUACIÓN
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {playersRef.current.map((p) => {
                    const isVoterLocal = p.id === myId;
                    const isSelfVoted = votes[myId] === p.id;

                    return (
                      <div
                        key={p.id}
                        className={`bg-[#2D2D44] border-4 rounded-2xl p-4 flex items-center justify-between transition ${
                          !p.isAlive
                            ? 'opacity-40 border-slate-800 bg-black/30'
                            : isSelfVoted
                            ? 'border-[#FFC107] bg-[#FFC107]/10'
                            : 'border-black hover:border-[#FFC107]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className="w-7 h-7 rounded-full border-2 border-black"
                            style={{ backgroundColor: COLOR_HEXMAP[p.color] }}
                          />
                          <span className="font-black text-md text-white uppercase tracking-wide">
                            {p.name} {isVoterLocal ? '(Tú)' : ''}
                          </span>
                        </div>

                        <div>
                          {p.isAlive ? (
                            <button
                              disabled={hasVoted}
                              onClick={() => castVote(p.id)}
                              className={`px-4 py-2 rounded-xl text-xs font-black uppercase border-2 border-black tracking-wide shadow-[0_3px_0_black] active:shadow-none active:translate-y-0.5 transition select-none cursor-pointer ${
                                hasVoted
                                  ? isSelfVoted
                                    ? 'bg-[#FFC107] text-black shadow-none translate-y-0.5'
                                    : 'bg-zinc-700 text-zinc-400 border-none shadow-none'
                                  : 'bg-[#EF4444] hover:bg-[#F87171] text-white'
                              }`}
                            >
                              {isSelfVoted ? 'Votado' : 'Acusar'}
                            </button>
                          ) : (
                            <span className="text-red-500 text-xs font-black uppercase bg-black/40 px-2 py-1 rounded-md border-2 border-black">ELIMINADO</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Skip Vote option */}
              <div className="mt-6 flex flex-col items-center">
                <button
                  disabled={hasVoted}
                  onClick={() => castVote('skip')}
                  className={`w-full max-w-sm font-black py-3 px-6 rounded-2xl border-4 border-black uppercase transition shadow-lg text-sm cursor-pointer ${
                    hasVoted
                      ? votes[myId] === 'skip'
                        ? 'bg-[#FFC107] text-black'
                        : 'bg-slate-800 text-slate-500 border-black/50'
                      : 'bg-[#FF6321] hover:bg-[#FF7D42] text-white shadow-[0_4px_0_black] active:shadow-none active:translate-y-1'
                  }`}
                >
                  OMITIR VOTO (SKIP VOTE)
                </button>
                <div className="mt-4 text-slate-300 font-black text-xs uppercase tracking-widest">
                  VOTOS CASADOS: {Object.keys(votes).length} /{' '}
                  {playersRef.current.filter((p) => p.isAlive).length}
                </div>
              </div>
            </div>
          ) : (
            /* Ejection animation overlay text */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-950/80">
              {/* Star background decoration */}
              <div className="animate-pulse flex flex-col items-center space-y-6">
                <div className="w-24 h-24 rounded-full border-4 border-dashed border-[#EF4444] animate-spin flex items-center justify-center font-black text-3xl text-white">
                  ☼
                </div>
                <h1 className="text-4xl md:text-5xl font-black text-[#FFC107] tracking-tighter uppercase italic text-stroke-sm drop-shadow-[0_4px_0_rgba(0,0,0,1)]">
                  {ejectionText}
                </h1>
                <p className="text-slate-300 font-black text-xs uppercase tracking-widest bg-black/40 px-4 py-2 border-2 border-black rounded-xl">
                  Volviendo al mapa espacial en unos segundos...
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 10. MATCH END / WINNER TEAM DISPLAY BANNER */}
      {winnerTeam && (
        <div id="winner-overlay" className="fixed inset-0 bg-black/95 z-50 flex flex-col items-center justify-center p-6">
          <div className="animate-fade-in flex flex-col items-center space-y-6 text-center max-w-md w-full">
            <h1
              className={`text-6xl font-black tracking-widest uppercase font-mono ${
                winnerTeam === 'crewmate' ? 'text-emerald-400' : 'text-red-500'
              }`}
            >
              {winnerTeam === 'crewmate' ? '¡VICTORIA!' : '¡DERROTA!'}
            </h1>

            <p className="text-white text-xl font-bold italic font-mono uppercase">{victoryMessage}</p>

            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full">
              <h4 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">ROLES ASIGNADOS</h4>
              <div className="space-y-2">
                {playersRef.current.map((p) => (
                  <div key={p.id} className="flex justify-between text-sm">
                    <span className="font-bold text-white">{p.name}</span>
                    <span
                      className={`font-mono text-xs uppercase font-bold ${
                        p.role === 'impostor' ? 'text-red-500' : 'text-emerald-400'
                      }`}
                    >
                      {p.role === 'impostor' ? 'IMPOSTOR' : 'TRIPULANTE'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              id="lobby-return-btn"
              onClick={onExit}
              className="w-full bg-amber-500 hover:bg-amber-400 font-bold py-4 rounded-xl border-b-4 border-amber-700 text-black active:border-b-0 active:translate-y-1 transition transform"
            >
              Regresar al Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

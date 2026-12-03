import type { Match, MatchEvent } from '../../../types';
import { buildSlots, type Formation, type PitchSlot, type Side } from './formationLayout';

export interface PlayerStats {
  goals: number;
  ownGoals: number;
  assists: number;
  penScored: number;
  penMissed: number;
  yellow: number;
  red: number;
  /** 被换下分钟（原始 eventTime 字符串，如 "55" / "中场"） */
  subOutMin: string | null;
}

export interface PitchPlayer {
  slot: PitchSlot;
  playerId: string;
  jerseyNumber: string;
  name: string;
  stats: PlayerStats;
}

export interface PitchTeam {
  formation: Formation;
  players: PitchPlayer[];
}

export interface PitchModel {
  home: PitchTeam;
  away: PitchTeam;
}

function emptyStats(): PlayerStats {
  return {
    goals: 0,
    ownGoals: 0,
    assists: 0,
    penScored: 0,
    penMissed: 0,
    yellow: 0,
    red: 0,
    subOutMin: null,
  };
}

function applyEvent(stats: PlayerStats, event: MatchEvent) {
  switch (event.eventType) {
    case 'goal':
      stats.goals += 1;
      break;
    case 'own_goal':
      stats.ownGoals += 1;
      break;
    case 'penalty':
      stats.penScored += 1;
      break;
    case 'penalty_miss':
      stats.penMissed += 1;
      break;
    case 'yellow_card':
      stats.yellow += 1;
      break;
    case 'red_card':
      stats.red += 1;
      break;
    case 'yellow_to_red':
      stats.red += 1;
      break;
    default:
      // penalty_shootout_goal / penalty_shootout_miss / substitution 在别处处理或忽略
      break;
  }
}

function buildTeam(
  side: Side,
  match: Match,
  formation: Formation,
  events: MatchEvent[],
): PitchTeam {
  const slots = buildSlots(formation, side);
  const starters = (match.lineups ?? [])
    .filter(entry => entry.teamType === side && entry.lineupType === 'starting')
    .slice(0, slots.length);

  const players: PitchPlayer[] = starters.map((entry, index) => ({
    slot: slots[index],
    playerId: entry.playerId,
    jerseyNumber: String(entry.player?.jerseyNumber ?? '').trim(),
    name: entry.player?.name?.trim() || '未知球员',
    stats: emptyStats(),
  }));

  const byPlayerId = new Map(players.map(player => [player.playerId, player]));

  events.forEach(event => {
    if (event.teamType !== side) return;

    if (event.eventType === 'substitution') {
      // playerId = 换上的球员，subPlayerId = 被换下的球员
      const outgoing = event.subPlayerId ? byPlayerId.get(event.subPlayerId) : undefined;
      if (outgoing && outgoing.stats.subOutMin == null) {
        outgoing.stats.subOutMin = event.eventTime;
      }
      return;
    }

    const scorer = event.playerId ? byPlayerId.get(event.playerId) : undefined;
    if (!scorer) return;
    applyEvent(scorer.stats, event);

    if (event.eventType === 'goal' && event.assistPlayerId) {
      const assister = byPlayerId.get(event.assistPlayerId);
      if (assister) assister.stats.assists += 1;
    }
  });

  return { formation, players };
}

/**
 * 由比赛数据组装球场模型。
 * 说明：首发名单按接口返回顺序依次填入阵型槽位（后端暂无球员位置字段）；
 * 替补球员的事件不上场显示，交由时间轴展示。
 */
export function buildPitchData(
  match: Match,
  homeFormation: Formation,
  awayFormation: Formation,
): PitchModel {
  const events = match.events ?? [];
  return {
    home: buildTeam('home', match, homeFormation, events),
    away: buildTeam('away', match, awayFormation, events),
  };
}

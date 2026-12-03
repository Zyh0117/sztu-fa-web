import { describe, expect, it } from 'vitest';
import type { Match, MatchEvent } from '../../../types';
import { buildPitchData } from './matchPitchData';

function starter(playerId: string, jerseyNumber: string) {
  return {
    playerId,
    teamType: 'home' as const,
    lineupType: 'starting' as const,
    player: { id: playerId, name: `球员${jerseyNumber}`, jerseyNumber, photo: '' },
  };
}

function event(partial: Partial<MatchEvent>): MatchEvent {
  return {
    id: partial.id ?? 'event',
    matchId: 'match-1',
    eventTime: '10',
    eventType: 'goal',
    teamType: 'home',
    description: '',
    createdAt: '',
    ...partial,
  } as MatchEvent;
}

const baseMatch = {
  id: 'match-1',
  homeTeam: { teamName: '主队' },
  awayTeam: { teamName: '客队' },
  lineups: Array.from({ length: 11 }, (_, index) => starter(`p${index + 1}`, String(index + 1))),
  events: [] as MatchEvent[],
} as unknown as Match;

describe('buildPitchData', () => {
  it('把首发按顺序填入阵型槽位', () => {
    const model = buildPitchData(baseMatch, '4-3-3', '4-4-2');
    expect(model.home.players).toHaveLength(11);
    expect(model.home.players[0].slot.pos).toBe('GK');
    expect(model.home.players[0].jerseyNumber).toBe('1');
    expect(model.home.formation).toBe('4-3-3');
    expect(model.away.formation).toBe('4-4-2');
  });

  it('聚合进球、助攻与点球事件', () => {
    const match = {
      ...baseMatch,
      events: [
        event({ id: 'e1', playerId: 'p3', assistPlayerId: 'p4' }),
        event({ id: 'e2', playerId: 'p3' }),
        event({ id: 'e3', eventType: 'penalty', playerId: 'p5' }),
        event({ id: 'e4', eventType: 'penalty_miss', playerId: 'p6' }),
      ],
    } as Match;

    const model = buildPitchData(match, '4-3-3', '4-4-2');
    const p3 = model.home.players.find(player => player.playerId === 'p3');
    const p4 = model.home.players.find(player => player.playerId === 'p4');
    const p5 = model.home.players.find(player => player.playerId === 'p5');
    const p6 = model.home.players.find(player => player.playerId === 'p6');

    expect(p3?.stats.goals).toBe(2);
    expect(p4?.stats.assists).toBe(1);
    expect(p5?.stats.penScored).toBe(1);
    expect(p6?.stats.penMissed).toBe(1);
  });

  it('聚合红黄牌与被换下时间', () => {
    const match = {
      ...baseMatch,
      events: [
        event({ id: 'e1', eventType: 'yellow_card', playerId: 'p2' }),
        event({ id: 'e2', eventType: 'yellow_card', playerId: 'p2' }),
        event({ id: 'e3', eventType: 'yellow_to_red', playerId: 'p7' }),
        event({ id: 'e4', eventType: 'substitution', eventTime: '55', playerId: 'sub-1', subPlayerId: 'p5' }),
      ],
    } as Match;

    const model = buildPitchData(match, '4-3-3', '4-4-2');
    expect(model.home.players.find(player => player.playerId === 'p2')?.stats.yellow).toBe(2);
    expect(model.home.players.find(player => player.playerId === 'p7')?.stats.red).toBe(1);
    expect(model.home.players.find(player => player.playerId === 'p5')?.stats.subOutMin).toBe('55');
  });

  it('点球大战事件不计入球场角标', () => {
    const match = {
      ...baseMatch,
      events: [
        event({ id: 'e1', eventType: 'penalty_shootout_goal', playerId: 'p3' }),
        event({ id: 'e2', eventType: 'penalty_shootout_miss', playerId: 'p4' }),
      ],
    } as Match;

    const model = buildPitchData(match, '4-3-3', '4-4-2');
    model.home.players.forEach(player => {
      expect(player.stats.goals).toBe(0);
      expect(player.stats.penScored).toBe(0);
      expect(player.stats.penMissed).toBe(0);
    });
  });

  it('首发不足 11 人时只渲染实际球员', () => {
    const match = {
      ...baseMatch,
      lineups: [starter('p1', '1'), starter('p2', '2')],
      events: [],
    } as Match;

    const model = buildPitchData(match, '4-3-3', '4-4-2');
    expect(model.home.players).toHaveLength(2);
    expect(model.home.players[0].slot.pos).toBe('GK');
  });
});

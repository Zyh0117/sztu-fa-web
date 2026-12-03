import type { Match } from '../../types';
import { MatchPitchPanel } from './formation/MatchPitchPanel';

const lineupGroups = [
  { type: 'starting', label: '首发球员', empty: '未公布首发' },
  { type: 'substitute', label: '替补席', empty: '未公布替补' },
] as const;

export function MatchLineups({ match }: { match: Match }) {
  const lineups = match.lineups ?? [];

  return (
    <section className="match-lineups" aria-labelledby="lineups-heading">
      <h2 id="lineups-heading" className="visually-hidden">比赛阵容</h2>
      <MatchPitchPanel match={match} />
      <div className="lineup-grid">
        {([
          { side: 'home', label: '主', team: match.homeTeam },
          { side: 'away', label: '客', team: match.awayTeam },
        ] as const).map(({ side, label, team }) => (
          <article className="lineup-team" key={side} aria-labelledby={`lineup-${side}`}>
            <h3 className="lineup-team-title" id={`lineup-${side}`}>
              {team.teamName} ({label})
            </h3>
            <div className="lineup-groups">
              {lineupGroups.map(group => {
                const players = lineups.filter(
                  entry => entry.teamType === side && entry.lineupType === group.type,
                );
                return (
                  <div className="lineup-group" key={group.type} data-group={group.type}>
                    <h4>{group.label}</h4>
                    {players.length > 0 ? (
                      <ul className="lineup-players" role="list">
                        {players.map(entry => (
                          <li key={entry.id ?? entry.playerId}>
                            <span className="lineup-number">
                              #{String(entry.player?.jerseyNumber ?? '').trim()}
                            </span>
                            <strong className="lineup-name">{entry.player?.name?.trim() || '未知球员'}</strong>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="lineup-empty">{group.empty}</p>}
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import type { Match } from '../../../types';
import { FORMATIONS, isFormation, type Formation } from './formationLayout';
import { buildPitchData } from './matchPitchData';
import { renderPitchSvg } from './renderPitchSvg';
import './MatchPitchPanel.css';

type Side = 'home' | 'away';
type FormationChoice = Record<Side, Formation>;

const STORAGE_PREFIX = 'sztufa:match-formation:';
const DEFAULT_FORMATIONS: FormationChoice = { home: '4-3-3', away: '4-4-2' };

function readFormations(matchId: string): FormationChoice {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + matchId);
    if (!raw) return { ...DEFAULT_FORMATIONS };
    const parsed = JSON.parse(raw) as Partial<Record<Side, unknown>>;
    return {
      home: typeof parsed.home === 'string' && isFormation(parsed.home) ? parsed.home : DEFAULT_FORMATIONS.home,
      away: typeof parsed.away === 'string' && isFormation(parsed.away) ? parsed.away : DEFAULT_FORMATIONS.away,
    };
  } catch {
    return { ...DEFAULT_FORMATIONS };
  }
}

function downloadPng(svg: string, filename: string) {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const image = new Image();
  image.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = 600 * scale;
    canvas.height = 920 * scale;
    const context = canvas.getContext('2d');
    if (!context) {
      URL.revokeObjectURL(url);
      return;
    }
    context.fillStyle = '#2e7d32';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    canvas.toBlob(blob => {
      if (!blob) return;
      const downloadUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1500);
    });
  };
  image.onerror = () => URL.revokeObjectURL(url);
  image.src = url;
}

export function MatchPitchPanel({ match }: { match: Match }) {
  const matchId = match.id ?? '';
  const [formations, setFormations] = useState<FormationChoice>(() => readFormations(matchId));

  useEffect(() => {
    setFormations(readFormations(matchId));
  }, [matchId]);

  const startingCount = (match.lineups ?? []).filter(entry => entry.lineupType === 'starting').length;

  const model = useMemo(
    () => buildPitchData(match, formations.home, formations.away),
    [match, formations.home, formations.away],
  );

  const svg = useMemo(
    () => renderPitchSvg(model, {
      homeTeamName: match.homeTeam.teamName,
      awayTeamName: match.awayTeam.teamName,
    }),
    [model, match.homeTeam.teamName, match.awayTeam.teamName],
  );

  function updateFormation(side: Side, value: string) {
    if (!isFormation(value)) return;
    setFormations(previous => {
      const next: FormationChoice = { ...previous, [side]: value };
      try {
        window.localStorage.setItem(STORAGE_PREFIX + matchId, JSON.stringify(next));
      } catch {
        // 忽略隐私模式等场景下的存储失败
      }
      return next;
    });
  }

  return (
    <section className="match-pitch" aria-label="双方阵型图">
      <div className="match-pitch-toolbar">
        <label className="match-pitch-field">
          <span>主队阵型</span>
          <select
            aria-label="主队阵型"
            value={formations.home}
            onChange={event => updateFormation('home', event.target.value)}
          >
            {FORMATIONS.map(formation => <option key={formation} value={formation}>{formation}</option>)}
          </select>
        </label>
        <label className="match-pitch-field">
          <span>客队阵型</span>
          <select
            aria-label="客队阵型"
            value={formations.away}
            onChange={event => updateFormation('away', event.target.value)}
          >
            {FORMATIONS.map(formation => <option key={formation} value={formation}>{formation}</option>)}
          </select>
        </label>
        <button
          type="button"
          className="match-pitch-export"
          onClick={() => downloadPng(svg, `formation-${matchId || 'match'}.png`)}
          disabled={startingCount === 0}
        >
          导出图片
        </button>
      </div>

      {startingCount === 0 ? (
        <p className="match-pitch-empty">未公布首发，暂无阵型图</p>
      ) : (
        <div className="match-pitch-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
      )}

      <ul className="match-pitch-legend">
        <li><i className="legend-dot legend-goal" />进球</li>
        <li><i className="legend-dot legend-own" />乌龙</li>
        <li><i className="legend-dot legend-assist" />助攻</li>
        <li><i className="legend-dot legend-pen" />点球进</li>
        <li><i className="legend-dot legend-penmiss" />点球失</li>
        <li><i className="legend-card legend-yellow" />黄牌</li>
        <li><i className="legend-card legend-red" />红牌</li>
        <li><i className="legend-dot legend-sub" />换下</li>
      </ul>
    </section>
  );
}

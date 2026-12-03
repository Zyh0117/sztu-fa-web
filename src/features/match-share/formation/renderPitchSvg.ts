import type { PitchModel, PitchPlayer } from './matchPitchData';

const W = 600;
const H = 920;

const LINE_COLOR = 'rgba(255,255,255,0.82)';
const FONT = '-apple-system,"Segoe UI","Microsoft YaHei",sans-serif';

function escXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function roundBadge(
  x: number,
  y: number,
  radius: number,
  fill: string,
  label: string,
): string {
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="#fff" stroke-width="1.5"/>`
    + `<text class="badge" x="${x}" y="${y + 3}" text-anchor="middle">${escXml(label)}</text>`;
}

function cardBadge(x: number, y: number, fill: string, count: number, darkText: boolean): string {
  const rect = `<rect x="${x - 5}" y="${y - 7}" width="10" height="14" rx="1" fill="${fill}" stroke="#fff" stroke-width="1"/>`;
  if (count <= 1) return rect;
  return rect
    + `<text class="badge" x="${x}" y="${y + 3}" text-anchor="middle"${darkText ? ' fill="#4e342e"' : ''}>${count}</text>`;
}

function renderPlayer(player: PitchPlayer, isHome: boolean): string {
  const cx = Math.round(player.slot.x * W);
  const cy = Math.round(player.slot.y * H);
  const parts: string[] = [];

  if (player.slot.pos) {
    parts.push(`<text class="pos" x="${cx}" y="${cy - 24}" text-anchor="middle">${escXml(player.slot.pos)}</text>`);
  }

  parts.push(`<circle cx="${cx}" cy="${cy}" r="18" fill="${isHome ? '#2979ff' : '#ffffff'}" stroke="${isHome ? '#fff' : '#90a4ae'}" stroke-width="2"/>`);
  parts.push(`<text class="${isHome ? 'numw' : 'numb'}" x="${cx}" y="${cy + 6}" text-anchor="middle">${escXml(player.jerseyNumber)}</text>`);

  if (player.stats.subOutMin != null) {
    parts.push(
      `<g><rect x="${cx - 24}" y="${cy + 42}" width="48" height="16" rx="3" fill="#e53935"/>`
      + `<text class="subtag" x="${cx}" y="${cy + 54}" text-anchor="middle">↓${escXml(player.stats.subOutMin)}'</text></g>`,
    );
  }

  const bx = cx + 16;
  let by = cy - 16;
  const { stats } = player;

  if (stats.goals) {
    parts.push(roundBadge(bx, by, 9, '#e53935', String(stats.goals)));
    by += 20;
  }
  if (stats.ownGoals) {
    parts.push(roundBadge(bx, by, 8, '#ab47bc', stats.ownGoals > 1 ? String(stats.ownGoals) : '乌'));
    by += 18;
  }
  if (stats.assists) {
    parts.push(roundBadge(bx, by, 8, '#43a047', stats.assists > 1 ? String(stats.assists) : 'A'));
    by += 18;
  }
  if (stats.penScored) {
    parts.push(roundBadge(bx, by, 8, '#1976d2', stats.penScored > 1 ? String(stats.penScored) : '点'));
    by += 18;
  }
  if (stats.penMissed) {
    parts.push(roundBadge(bx, by, 8, '#616161', stats.penMissed > 1 ? String(stats.penMissed) : '失'));
    by += 18;
  }
  if (stats.yellow) {
    parts.push(cardBadge(bx, by, '#fbc02d', stats.yellow, true));
    by += 18;
  }
  if (stats.red) {
    parts.push(cardBadge(bx, by, '#e53935', stats.red, false));
  }

  return parts.join('');
}

function renderTeamStrip(
  y: number,
  height: number,
  fill: string,
  textFill: string,
  textY: number,
  teamName: string,
  formation: string,
): string {
  return `<rect x="0" y="${y}" width="${W}" height="${height}" fill="${fill}"/>`
    + `<text class="strip" x="300" y="${textY}" text-anchor="middle" fill="${textFill}">${escXml(`${teamName} · ${formation}`)}</text>`;
}

/**
 * 生成自包含 SVG（不引用任何外部字体/图片），同时用于页面展示与 PNG 导出。
 */
export function renderPitchSvg(
  model: PitchModel,
  meta: { homeTeamName: string; awayTeamName: string },
): string {
  const parts: string[] = [];

  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="双方阵型图">`);
  parts.push(
    '<style>'
    + `.pos{font:700 12px ${FONT};fill:#fff;stroke:rgba(0,0,0,.7);stroke-width:3px;paint-order:stroke;stroke-linejoin:round;}`
    + `.numw{font:800 18px ${FONT};fill:#fff;}`
    + `.numb{font:800 18px ${FONT};fill:#263238;}`
    + `.strip{font:700 13px ${FONT};}`
    + `.badge{font:800 10px ${FONT};fill:#fff;}`
    + `.subtag{font:700 11px ${FONT};fill:#fff;}`
    + '</style>',
  );

  parts.push(
    `<defs><pattern id="grass" patternUnits="userSpaceOnUse" width="600" height="68">`
    + '<rect width="600" height="34" fill="#2e7d32"/><rect y="34" width="600" height="34" fill="#3c8c40"/></pattern></defs>',
  );
  parts.push(`<rect width="${W}" height="${H}" fill="url(#grass)"/>`);
  parts.push(`<rect x="0" y="0" width="${W}" height="460" fill="rgba(41,121,255,0.06)"/>`);
  parts.push(`<rect x="0" y="460" width="${W}" height="460" fill="rgba(255,255,255,0.06)"/>`);

  parts.push(`<g fill="none" stroke="${LINE_COLOR}" stroke-width="5" stroke-linejoin="round">`);
  parts.push('<rect x="20" y="20" width="560" height="880" rx="16"/>');
  parts.push('<line x1="20" y1="460" x2="580" y2="460"/>');
  parts.push('<circle cx="300" cy="460" r="68"/>');
  parts.push('<rect x="120" y="20" width="360" height="104"/>');
  parts.push('<rect x="210" y="20" width="180" height="44"/>');
  parts.push('<rect x="120" y="796" width="360" height="104"/>');
  parts.push('<rect x="210" y="856" width="180" height="44"/>');
  parts.push('</g>');
  parts.push(`<g fill="${LINE_COLOR}"><circle cx="300" cy="460" r="5"/><circle cx="300" cy="88" r="5"/><circle cx="300" cy="832" r="5"/></g>`);

  parts.push(renderTeamStrip(0, 24, '#1565c0', '#fff', 17, meta.homeTeamName, model.home.formation));
  parts.push(renderTeamStrip(896, 24, '#eceff1', '#263238', 913, meta.awayTeamName, model.away.formation));

  model.home.players.forEach(player => parts.push(renderPlayer(player, true)));
  model.away.players.forEach(player => parts.push(renderPlayer(player, false)));

  parts.push('</svg>');
  return parts.join('');
}

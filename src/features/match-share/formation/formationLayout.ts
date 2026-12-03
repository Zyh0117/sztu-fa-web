export const FORMATIONS = [
  '4-4-2',
  '4-3-3',
  '3-5-2',
  '4-2-3-1',
  '3-4-3',
  '5-4-1',
  '4-5-1',
  '4-1-4-1',
  '3-4-1-2',
  '5-3-2',
] as const;

export type Formation = typeof FORMATIONS[number];
export type Side = 'home' | 'away';

export interface PitchSlot {
  /** -1 表示门将，其余为阵型行号（从后场到前场） */
  line: number;
  idx: number;
  /** 归一化坐标 0~1 */
  x: number;
  y: number;
  pos: string;
}

const POSITION_MAP: Record<Formation, readonly (readonly string[])[]> = {
  '4-4-2': [
    ['LB', 'CB', 'CB', 'RB'],
    ['LM', 'CM', 'CM', 'RM'],
    ['ST', 'ST'],
  ],
  '4-3-3': [
    ['LB', 'CB', 'CB', 'RB'],
    ['CM', 'CM', 'CM'],
    ['LW', 'ST', 'RW'],
  ],
  '3-5-2': [
    ['CB', 'CB', 'CB'],
    ['LM', 'CM', 'CM', 'CM', 'RM'],
    ['ST', 'ST'],
  ],
  '4-2-3-1': [
    ['LB', 'CB', 'CB', 'RB'],
    ['DM', 'DM'],
    ['LM', 'AM', 'RM'],
    ['ST'],
  ],
  '3-4-3': [
    ['CB', 'CB', 'CB'],
    ['LM', 'CM', 'CM', 'RM'],
    ['LW', 'ST', 'RW'],
  ],
  '5-4-1': [
    ['LWB', 'CB', 'CB', 'CB', 'RWB'],
    ['LM', 'CM', 'CM', 'RM'],
    ['ST'],
  ],
  '4-5-1': [
    ['LB', 'CB', 'CB', 'RB'],
    ['LM', 'CM', 'CM', 'CM', 'RM'],
    ['ST'],
  ],
  '4-1-4-1': [
    ['LB', 'CB', 'CB', 'RB'],
    ['DM'],
    ['LM', 'CM', 'CM', 'RM'],
    ['ST'],
  ],
  '3-4-1-2': [
    ['CB', 'CB', 'CB'],
    ['LM', 'CM', 'CM', 'RM'],
    ['AM'],
    ['ST', 'ST'],
  ],
  '5-3-2': [
    ['LWB', 'CB', 'CB', 'CB', 'RWB'],
    ['CM', 'CM', 'CM'],
    ['ST', 'ST'],
  ],
};

export function isFormation(value: string): value is Formation {
  return (FORMATIONS as readonly string[]).includes(value);
}

export function formationLines(formation: Formation): number[] {
  return formation
    .split('-')
    .map(Number)
    .filter(n => n > 0);
}

function positionLabel(formation: Formation, line: number, idx: number): string {
  if (line === -1) return 'GK';
  const rows = POSITION_MAP[formation];
  const row = rows?.[line];
  return row?.[idx] ?? '';
}

/**
 * 阵型 -> 槽位坐标（不含球员）。
 * 主队严格在上半场（y < 0.5），客队严格在下半场（y > 0.5），双方不穿插。
 */
export function buildSlots(formation: Formation, side: Side): PitchSlot[] {
  const lines = formationLines(formation);
  const slots: PitchSlot[] = [{ line: -1, idx: 0, x: 0.5, y: 0, pos: 'GK' }];

  lines.forEach((count, lineIndex) => {
    for (let i = 0; i < count; i += 1) {
      slots.push({ line: lineIndex, idx: i, x: 0, y: 0, pos: '' });
    }
  });

  const denominators = Math.max(1, lines.length - 1);
  return slots.map(slot => {
    if (slot.line === -1) {
      return { ...slot, y: side === 'home' ? 0.06 : 0.94 };
    }
    const lineY = side === 'home'
      ? 0.16 + (slot.line / denominators) * 0.3
      : 0.84 - (slot.line / denominators) * 0.3;
    const count = lines[slot.line];
    return {
      ...slot,
      x: (slot.idx + 1) / (count + 1),
      y: lineY,
      pos: positionLabel(formation, slot.line, slot.idx),
    };
  });
}

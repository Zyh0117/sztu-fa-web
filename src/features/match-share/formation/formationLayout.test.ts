import { describe, expect, it } from 'vitest';
import { FORMATIONS, buildSlots, formationLines, isFormation } from './formationLayout';

describe('formationLayout', () => {
  it('每种阵型都生成 11 个槽位', () => {
    FORMATIONS.forEach(formation => {
      expect(buildSlots(formation, 'home')).toHaveLength(11);
      expect(buildSlots(formation, 'away')).toHaveLength(11);
    });
  });

  it('阵型行数与字符串一致', () => {
    expect(formationLines('4-3-3')).toEqual([4, 3, 3]);
    expect(formationLines('4-2-3-1')).toEqual([4, 2, 3, 1]);
  });

  it('门将位于本方半场，双方不越中线', () => {
    const home = buildSlots('4-3-3', 'home');
    const away = buildSlots('4-3-3', 'away');
    expect(home[0].pos).toBe('GK');
    expect(home[0].y).toBeLessThan(0.5);
    expect(away[0].y).toBeGreaterThan(0.5);
    expect(home.every(slot => slot.y < 0.5)).toBe(true);
    expect(away.every(slot => slot.y > 0.5)).toBe(true);
  });

  it('4-3-3 位置缩写正确且坐标归一化', () => {
    const slots = buildSlots('4-3-3', 'home');
    expect(slots.slice(0, 5).map(slot => slot.pos)).toEqual(['GK', 'LB', 'CB', 'CB', 'RB']);
    expect(slots.slice(5, 8).map(slot => slot.pos)).toEqual(['CM', 'CM', 'CM']);
    expect(slots.slice(8).map(slot => slot.pos)).toEqual(['LW', 'ST', 'RW']);
    slots.forEach(slot => {
      expect(slot.x).toBeGreaterThan(0);
      expect(slot.x).toBeLessThan(1);
    });
  });

  it('isFormation 只接受已知阵型', () => {
    expect(isFormation('4-3-3')).toBe(true);
    expect(isFormation('9-9-9')).toBe(false);
  });
});

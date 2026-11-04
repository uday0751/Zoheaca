import { describe, it } from 'node:test';
import assert from 'node:assert';
import { colors, radii } from '../theme/colors';

describe('Design Tokens Integrity', () => {
  it('should define the authentic Zoheaca primary green color palette', () => {
    assert.strictEqual(colors.primary, '#16A34A', 'Primary brand color must be #16A34A');
    assert.strictEqual(colors.primaryHover, '#15803D', 'Primary hover should be #15803D');
    assert.strictEqual(colors.surfaceAlt, '#F0FDF4', 'Surface alternate green should be #F0FDF4');
    assert.strictEqual(colors.primaryForeground, '#FFFFFF');
  });

  it('should define medical accent and clinical warning colors', () => {
    assert.strictEqual(colors.accent, '#0EA5E9', 'Medical sky blue accent must be #0EA5E9');
    assert.strictEqual(colors.destructive, '#EF4444', 'Destructive red must be #EF4444');
    assert.strictEqual(colors.warning, '#F59E0B', 'Clinical warning amber must be #F59E0B');
    assert.strictEqual(colors.success, '#16A34A', 'Success green must be #16A34A');
  });

  it('should define consistent border radii scale', () => {
    assert.strictEqual(radii.sm, 6);
    assert.strictEqual(radii.md, 12);
    assert.strictEqual(radii.lg, 20);
    assert.strictEqual(radii.full, 9999);
  });
});

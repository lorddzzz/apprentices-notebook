import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

/** UF-4d: letter badges stay only where the plan keeps them; the rest draw a MemberBadge. */

const UI = join(__dirname, '../../src/ui');
const src = (file: string) => readFileSync(join(UI, file), 'utf8');

describe('UF-4d badge sweep', () => {
  test.each([
    'components/codex/CodexHousehold.svelte',
    'components/study/HouseholdShelf.svelte',
    'components/trip/LootMark.svelte',
    'components/lab/LabKits.svelte',
    'components/lab/Palette.svelte',
    'components/lab/LabLineup.svelte',
    'components/recruits/WelcomeSheet.svelte',
    'districts/cards/RecruitCard.svelte',
    'components/bench/SubjectSwatches.svelte',
  ])('%s draws a MemberBadge, not a letter token', (file) => {
    const s = src(file);
    expect(s).toContain('MemberBadge');
    expect(s).not.toContain('ApprenticeToken');
  });
});

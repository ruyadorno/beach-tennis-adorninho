import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('licenses', () => {
  it('ships the notices of the packages that are installed', () => {
    // A license asks for its notice with every copy. After changing what ships: node tools/licenses/notices.mjs
    const now = execFileSync('node', ['tools/licenses/notices.mjs', '--print'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
    expect(read('public/THIRD-PARTY-NOTICES.txt')).toBe(now);
  });
});

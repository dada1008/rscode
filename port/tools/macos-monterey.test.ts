import { expect, test } from 'bun:test';
import { macOSMinimums, supportsMonterey } from './macos-monterey.ts';

const build = (minos: string, platform = 'macos') => `example:
Load command 0
      cmd LC_BUILD_VERSION
  cmdsize 32
 platform ${platform}
    minos ${minos}
      sdk 26.0
Load command 1
      cmd LC_SYMTAB
`;
test('allows Monterey and older targets with a new SDK', () => {
	expect(supportsMonterey(build('12.0'))).toBe(true);
	expect(supportsMonterey(build('11.0', '1'))).toBe(true);
});
test('rejects official Node 24 targets and later Monterey point targets', () => {
	expect(supportsMonterey(build('13.5'))).toBe(false);
	expect(supportsMonterey(build('12.3'))).toBe(false);
});
test('recognizes legacy deployment commands and rejects missing or non-macOS targets', () => {
	expect(macOSMinimums('Load command 0\n cmd LC_VERSION_MIN_MACOSX\n version 10.15\n sdk 12.0')).toEqual(['10.15']);
	expect(() => macOSMinimums('Load command 0\n cmd LC_SYMTAB')).toThrow();
	expect(() => macOSMinimums(build('12.0', 'ios'))).toThrow();
});

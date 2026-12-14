// Validate the actual load commands rather than changing the bundle's Info.plist alone.
// A modern SDK is allowed; an actual minimum OS above Monterey is not.
export function macOSMinimums(loadCommands: string): string[] {
	const minimums: string[] = [];
	for (const block of loadCommands.split(/\n\s*Load command \d+\s*\n/)) {
		if (/^\s*cmd LC_BUILD_VERSION\s*$/m.test(block)) {
			const platform = block.match(/^\s*platform (\S+)\s*$/m)?.[1];
			if (platform !== 'macos' && platform !== 'MACOS' && platform !== '1') throw new Error(`unexpected Mach-O platform: ${platform}`);
			const version = block.match(/^\s*minos (\d+(?:\.\d+)*)\s*$/m)?.[1];
			if (!version) throw new Error('LC_BUILD_VERSION has no minos');
			minimums.push(version);
		} else if (/^\s*cmd LC_VERSION_MIN_MACOSX\s*$/m.test(block)) {
			const version = block.match(/^\s*version (\d+(?:\.\d+)*)\s*$/m)?.[1];
			if (!version) throw new Error('LC_VERSION_MIN_MACOSX has no version');
			minimums.push(version);
		}
	}
	if (!minimums.length) throw new Error('no macOS deployment target load command');
	return minimums;
}

export function supportsMonterey(loadCommands: string): boolean {
	return macOSMinimums(loadCommands).every(version => {
		const [major, minor = 0, patch = 0] = version.split('.').map(Number);
		return major < 12 || (major === 12 && minor === 0 && patch === 0);
	});
}

export async function assertMontereyMachO(file: string, expectedArch: string) {
	const arch = (await Bun.$`lipo -archs ${file}`.text()).trim();
	if (arch !== expectedArch) throw new Error(`${file}: expected ${expectedArch}, got ${arch}`);
	const commands = await Bun.$`otool -l ${file}`.text();
	if (!supportsMonterey(commands)) throw new Error(`${file}: minimum macOS ${macOSMinimums(commands).join(', ')} exceeds 12.0; rebuild, do not rewrite Mach-O metadata`);
}

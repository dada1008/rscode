# Experimental macOS Monterey (12.7.6) build with Node.js 24

This is an opt-in fork build, not yet verified support. The ordinary macOS 13+ Bun package and other platforms are unchanged. Node.js 24's official binaries target macOS 13.5 ([migration guide](https://nodejs.org/en/blog/migrations/v22-to-v24)); do not download one, change Mach-O metadata, or use Node 22 as a substitute. The source build below is experimental and may still need V8/libc++ or native API fixes. macOS 12 no longer receives regular security updates.

## Build

Use a modern macOS host with Xcode 26, Rust stable, cargo-gc 0.2.0, Zig 0.17, Bun 1.4.5, Node 24 for build tooling, Python 3 and make. Build natively for the desired architecture (Intel or Apple Silicon); cross-architecture legacy packaging is not supported by this first change. Follow the README to clone VS Code 1.150.0, install dependencies and build the extension host. Follow packaging.md for the reference app and built extensions expected by the packager.

```sh
port/tools/macos-monterey-build
MONTEREY=1 MONTEREY_NODE_SOURCE="$PWD/native/target/monterey-sources/node" port/tools/package-app
```

Use the usual REF and VSCODE_GPUI_EXTENSIONS environment variables as needed. The build script pins Node v24.24.0 and the existing Ghostty VT revision, backports [Ghostty's VT-only deployment fix](https://github.com/ghostty-org/ghostty/commit/0283f0337b0aaf1eb6ebadd85a9bf9b2e2484f49), preserves the binding's VS16 behavior and uses a 12.0 deployment target. The Node common.gypi change follows the deployment-target approach in [MacPorts nodejs24](https://github.com/macports/macports-ports/blob/master/lang/nodejs24/files/patch-common.gypi.diff) without depending on MacPorts dylibs. The package requires a self-contained Node executable and rebuilds native addons against the locally built Node headers. Rebuilding can expose additional native dependency incompatibilities; fail rather than silently package them. The source pin must be maintained for future Node 24 security releases.

The package selects Node automatically from its own MacOS directory; --node remains available. The Monterey package is named with a -monterey-node24 suffix, does not contain Bun and has no update URL or feed. Normal packages retain the existing update behavior. Ad-hoc signing is useful for local testing; the existing Gatekeeper/notarization checks still apply. Keep any older installed app separate.

## GitHub Actions artifacts

The fork's [Monterey build workflow](../.github/workflows/macos-monterey.yml) uses modern native Intel and Apple Silicon runners. In GitHub Actions, enable workflows for the fork if necessary, select **Monterey Build (Experimental)**, choose **Run workflow** and select the branch and architecture. The workflow also runs on changes to the compatibility pipeline in a pull request or on main. It builds the same pinned runtime and app, rebuilds addons, checks the package's Mach-O metadata, verifies the ad-hoc signature, tests the bundled Node encoding worker and runs the packaged extension-host smoke test on the modern runner. The workflow saves separate ZIP and SHA-256 artifacts for each architecture; it never publishes a release or changes Gatekeeper settings.

On the run's Summary page, download the successful artifact matching `uname -m` on the target Mac: `x86_64` means x64 and `arm64` means arm64. Unzip the outer Actions artifact and verify the inner ZIP with `shasum -a 256 -c SHA256SUMS`, then extract the app using Archive Utility. The artifact is ad-hoc signed, not notarized; macOS may block it. Do not disable system-wide security controls. Review the build logs and provenance and use the normal macOS per-app approval process if appropriate. A successful CI run on macOS 26 is not a test on Monterey.

The workflow caches toolchain and Rust dependencies separately by architecture, but does not cache the modified Node source or the trimmed VS Code test tree for packaging. A cold build may exhaust hosted runner disk, memory or time; inspect the failing step and do not assume an artifact exists unless the run uploaded it.

## Acceptance gates (pending)

Run `bun test port/tools/macos-monterey.test.ts` on the build host. The packager rejects wrong architectures, missing deployment commands and any embedded Mach-O minimum newer than 12.0. Those checks do not prove API compatibility or native addon loadability. Test on a real macOS 12.7.6 machine of the matching architecture before merging/releasing.

- Launch from Finder and Terminal, verify the extension host starts and logs eager extension activation; confirm the bundled node reports v24 and loads native modules. Check the full process tree and startup logs for dyld or unavailable selector errors.
- Open a Java Maven/Gradle project (e.g. Apache Ozone); install a Monterey-compatible Java language extension and JDK, test completion, diagnostics, go to definition, Maven build, debug and Git.
- Open a Python project; use a supported local Python interpreter and compatible Open VSX language/debug extensions; test venv selection, completion, pytest and debugging.
- Open a Rust Cargo project; use a Monterey-compatible rust-analyzer/toolchain and test completion, navigation, cargo check and tests.
- Open Markdown files; test syntax highlighting, links, fenced code, preview/webview rendering and scrolling.
- Run an integrated terminal with Unicode/emoji, resize and scrollback; test workspace search, rename, file watchers and git. Run existing API/extension regression suites with Node and normal Bun, and compare native process-tree footprint and startup latency.

Extension distribution, native language servers, debugger binaries and system WebKit can impose separate minimum OS versions. No feature removals or performance optimizations are part of this change. If a compatibility check fails, fix or document the exact dependency before advertising support.

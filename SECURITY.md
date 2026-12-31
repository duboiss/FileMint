# Security Policy

## Supported Versions

Security fixes are released on the latest published version of FileMint. Users are encouraged to stay on the most recent release to receive integrity verification, dependency updates, and security improvements.

| Version | Supported |
| --- | --- |
| Latest (`1.7.x`) | :white_check_mark: |
| Older releases | :x: |

## Security & Privacy Model

FileMint is designed to process files strictly locally on your machine:

- **100% Local Processing:** Images and PDFs are never uploaded to external servers.
- **No Telemetry / No Accounts:** Zero tracking, cookies, analytics, or user accounts.
- **Minimal Network Access:** The only outbound network request is an optional read-only check against the official GitHub Releases API (`https://api.github.com/repos/duboiss/FileMint/releases/latest`) at startup and every 3 hours while the app remains open, which can be disabled in Settings.
- **Verified Updates:**
  - Update downloads are restricted strictly to `https://github.com/duboiss/FileMint/releases/`.
  - Downloaded assets are verified via streaming **SHA-256** against the release's `checksums.txt` (both on download and again before installation). Any mismatch causes the file to be deleted immediately and aborts installation.
  - Note: GitHub Releases currently use SHA-256 checksums rather than asymmetric signatures (`minisign`). Full offline asymmetric verification may be considered in the future.
- **Path & Filesystem Safety:**
  - Destination directories and watched folders are validated to reject path traversal (`..`), null bytes, and system-critical roots.
  - File outputs are written atomically using temporary files and overwrite protection is enabled by default.
  - Updater helper scripts pass paths via environment variables (Windows) or positional arguments (macOS) to prevent command injection.
- **Code Scanning:** Automated static analysis runs continuously via **CodeQL**, **Clippy (`-D warnings`)**, and **ESLint (`react-hooks/rules-of-hooks`)**.

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately via one of the following channels:

1. **GitHub Security Advisories (preferred):** [Report a vulnerability](https://github.com/duboiss/FileMint/security/advisories/new)
2. **Email:** `git@duboiss.fr`
3. Include as much detail as possible:
   - Affected FileMint version and operating system (Windows / macOS / Linux)
   - Steps to reproduce or a minimal proof of concept
   - Potential impact and suggested remediation (if any)

You can expect an initial acknowledgment within 48 hours, followed by investigation and a coordinated fix in a patch release when confirmed.

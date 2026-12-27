#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const REPO_URL = 'https://github.com/duboiss/FileMint';

const VERSION_FILES = [
  'package.json',
  'src-tauri/Cargo.toml',
  'src-tauri/crates/filemint-shell-ext/Cargo.toml',
  'src-tauri/tauri.conf.json',
];

const CHANGELOG_PATH = path.join(ROOT, 'CHANGELOG.md');

function parseArgs(argv) {
  const opts = {
    target: 'patch',
    dryRun: false,
    noPush: false,
    skipTests: false,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--no-push') opts.noPush = true;
    else if (arg === '--skip-tests') opts.skipTests = true;
    else if (arg === '-h' || arg === '--help') {
      console.log(`Usage: npm run release -- [patch|minor|major|X.Y.Z] [options]

Options:
  --dry-run      Simulate version bump and changelog generation without modifying files
  --no-push      Commit and tag locally without pushing to origin
  --skip-tests   Skip frontend and cargo tests (still runs lint, build, fmt and clippy)
  -h, --help     Show this help message`);
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      opts.target = arg.replace(/^v/, '');
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  return opts;
}

function run(cmd, args, options = {}) {
  const display = `${cmd} ${args.join(' ')}`;
  console.log(`\n> ${display}`);
  const isWinNpm = process.platform === 'win32' && cmd === 'npm';
  const executable = isWinNpm ? 'cmd.exe' : cmd;
  const execArgs = isWinNpm ? ['/d', '/s', '/c', 'npm', ...args] : args;
  return execFileSync(executable, execArgs, {
    cwd: ROOT,
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: 'utf8',
    shell: false,
  });
}

function readCurrentVersion() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  return pkg.version;
}

function computeNextVersion(current, target) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (!match) {
    throw new Error(`Invalid current version in package.json: "${current}"`);
  }
  let [major, minor, patch] = match.slice(1).map(Number);

  if (target === 'patch') {
    patch += 1;
    return `${major}.${minor}.${patch}`;
  }
  if (target === 'minor') {
    minor += 1;
    patch = 0;
    return `${major}.${minor}.${patch}`;
  }
  if (target === 'major') {
    major += 1;
    minor = 0;
    patch = 0;
    return `${major}.${minor}.${patch}`;
  }
  if (/^\d+\.\d+\.\d+$/.test(target)) {
    return target;
  }
  throw new Error(`Invalid release target "${target}" (expected patch, minor, major, or X.Y.Z)`);
}

function updateJsonVersion(relPath, nextVersion) {
  const abs = path.join(ROOT, relPath);
  const content = fs.readFileSync(abs, 'utf8');
  const updated = content.replace(/("version"\s*:\s*")([^"]+)(")/, `$1${nextVersion}$3`);
  if (updated === content) {
    throw new Error(`Could not find "version" field in ${relPath}`);
  }
  fs.writeFileSync(abs, updated, 'utf8');
}

function updateCargoTomlVersion(relPath, nextVersion) {
  const abs = path.join(ROOT, relPath);
  const content = fs.readFileSync(abs, 'utf8');
  // Replace only the first version field inside [package]
  const updated = content.replace(/(\[package\][\s\S]*?\r?\nversion\s*=\s*")([^"]+)(")/, `$1${nextVersion}$3`);
  if (updated === content) {
    throw new Error(`Could not find [package] version field in ${relPath}`);
  }
  fs.writeFileSync(abs, updated, 'utf8');
}

function updateVersionFiles(nextVersion) {
  for (const rel of VERSION_FILES) {
    if (rel.endsWith('.json')) {
      updateJsonVersion(rel, nextVersion);
    } else if (rel.endsWith('.toml')) {
      updateCargoTomlVersion(rel, nextVersion);
    }
    console.log(`  Updated ${rel} -> ${nextVersion}`);
  }
}

function getPreviousTag() {
  try {
    return run('git', ['describe', '--tags', '--abbrev=0'], { capture: true }).trim();
  } catch {
    return '';
  }
}

function collectCommitsSince(prevTag) {
  const range = prevTag ? `${prevTag}..HEAD` : 'HEAD';
  const raw = run(
    'git',
    ['log', range, '--no-merges', '--pretty=format:%H%x1f%s'],
    { capture: true }
  ).trim();
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => {
      const [hash, subject] = line.split('\x1f');
      return { hash, shortHash: hash.slice(0, 7), subject: (subject || '').trim() };
    })
    .filter((c) => c.subject && !/^chore\(release\):/i.test(c.subject));
}

function categorizeCommits(commits) {
  const groups = {
    Added: [],
    Fixed: [],
    Performance: [],
    Documentation: [],
    Security: [],
    Changed: [],
  };

  for (const c of commits) {
    const line = `- [${c.subject}](${REPO_URL}/commit/${c.hash})`;
    if (/^feat(\([^)]*\))?:/i.test(c.subject)) groups.Added.push(line);
    else if (/^fix(\([^)]*\))?:/i.test(c.subject)) groups.Fixed.push(line);
    else if (/^perf(\([^)]*\))?:/i.test(c.subject)) groups.Performance.push(line);
    else if (/^docs(\([^)]*\))?:/i.test(c.subject)) groups.Documentation.push(line);
    else if (/^sec(urity)?(\([^)]*\))?:/i.test(c.subject)) groups.Security.push(line);
    else groups.Changed.push(line);
  }
  return groups;
}

function buildChangelogSection(version, prevTag, commits) {
  const date = new Date().toISOString().slice(0, 10);
  const tag = `v${version}`;
  const header = prevTag
    ? `## [${version}](${REPO_URL}/compare/${prevTag}...${tag}) - ${date}`
    : `## [${version}] - ${date}`;

  const sections = [header];
  if (commits.length === 0) {
    sections.push('', '### Changed', '', `- Maintenance release ${tag}.`);
    return sections.join('\n');
  }

  const groups = categorizeCommits(commits);
  for (const [title, items] of Object.entries(groups)) {
    if (items.length === 0) continue;
    sections.push('', `### ${title}`, '', ...items);
  }
  return sections.join('\n');
}

function writeChangelog(section) {
  const preamble = `# Changelog\n\nAll notable changes to FileMint are documented in this file.\n\nThe format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).\n`;
  if (!fs.existsSync(CHANGELOG_PATH)) {
    fs.writeFileSync(CHANGELOG_PATH, `${preamble}\n${section}\n`, 'utf8');
    return;
  }

  const existing = fs.readFileSync(CHANGELOG_PATH, 'utf8');
  const firstHeadingIdx = existing.indexOf('\n## [');
  if (firstHeadingIdx >= 0) {
    const head = existing.slice(0, firstHeadingIdx).trimEnd();
    const tail = existing.slice(firstHeadingIdx + 1);
    fs.writeFileSync(CHANGELOG_PATH, `${head}\n\n${section}\n\n${tail}`, 'utf8');
  } else {
    fs.writeFileSync(CHANGELOG_PATH, `${existing.trimEnd()}\n\n${section}\n`, 'utf8');
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const currentVersion = readCurrentVersion();
  const nextVersion = computeNextVersion(currentVersion, opts.target);
  const tag = `v${nextVersion}`;

  console.log(`FileMint Release: ${currentVersion} -> ${nextVersion}${opts.dryRun ? ' (DRY RUN)' : ''}`);

  if (!opts.dryRun) {
    const status = run('git', ['status', '--porcelain'], { capture: true }).trim();
    if (status) {
      throw new Error(`Working tree is not clean. Commit or stash changes first:\n${status}`);
    }
  }

  // Ensure target tag does not already exist
  const existingTag = run('git', ['tag', '-l', tag], { capture: true }).trim();
  if (existingTag) {
    throw new Error(`Git tag "${tag}" already exists.`);
  }

  const prevTag = getPreviousTag();
  const commits = collectCommitsSince(prevTag);
  const section = buildChangelogSection(nextVersion, prevTag, commits);

  if (opts.dryRun) {
    console.log('\n--- Files that would be updated ---');
    for (const f of [...VERSION_FILES, 'src-tauri/Cargo.lock', 'CHANGELOG.md']) {
      console.log(`  - ${f}`);
    }
    console.log('\n--- Proposed CHANGELOG.md entry ---');
    console.log(section);
    console.log('\n--- Checks that would run ---');
    console.log('  - npm run lint');
    if (!opts.skipTests) {
      console.log('  - npm test');
    }
    console.log('  - npm run build');
    console.log('  - cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check');
    console.log('  - cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings');
    if (!opts.skipTests) {
      console.log('  - cargo test --manifest-path src-tauri/Cargo.toml');
    }
    console.log(`\nDry run complete. No files were modified.`);
    return;
  }

  // 1. Run quality checks before mutating any version files
  run('npm', ['run', 'lint']);
  if (!opts.skipTests) {
    run('npm', ['test']);
  }
  run('npm', ['run', 'build']);
  run('cargo', ['fmt', '--manifest-path', 'src-tauri/Cargo.toml', '--all', '--', '--check']);
  run('cargo', [
    'clippy',
    '--manifest-path',
    'src-tauri/Cargo.toml',
    '--all-targets',
    '--',
    '-D',
    'warnings',
  ]);
  if (!opts.skipTests) {
    run('cargo', ['test', '--manifest-path', 'src-tauri/Cargo.toml']);
  }

  // 2. Bump all 4 version files and update Cargo.lock
  console.log('\nUpdating version files...');
  updateVersionFiles(nextVersion);
  run('cargo', ['check', '--manifest-path', 'src-tauri/Cargo.toml']);

  // 3. Update CHANGELOG.md
  console.log('Updating CHANGELOG.md...');
  writeChangelog(section);

  // 4. Commit and tag
  run('git', [
    'add',
    ...VERSION_FILES,
    'src-tauri/Cargo.lock',
    'CHANGELOG.md',
  ]);
  run('git', ['commit', '-m', `chore(release): ${tag}`]);
  run('git', ['tag', '-a', tag, '-m', `Release ${tag}`]);

  // 5. Push unless --no-push
  if (!opts.noPush) {
    run('git', ['push', 'origin', 'HEAD']);
    run('git', ['push', 'origin', tag]);
    console.log(`\nRelease ${tag} pushed successfully!`);
  } else {
    console.log(`\nRelease ${tag} committed and tagged locally (--no-push).`);
  }
}

try {
  main();
} catch (err) {
  console.error(`\nRelease failed: ${err.message}`);
  process.exit(1);
}

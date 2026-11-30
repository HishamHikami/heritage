#!/usr/bin/env node
// Fails if ANY installed copy of an Expo-managed package (including transitive ones,
// e.g. react-native-reanimated pulled in by expo-router) is outside the version range
// this Expo SDK supports. A mismatched native module can crash the app on launch,
// and `expo-doctor` only checks direct dependencies.
const fs = require('fs');
const path = require('path');

const expected = require('expo/bundledNativeModules.json');
const semver = require(require.resolve('semver', { paths: [require.resolve('expo/package.json')] }));

const found = {};
(function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const p = path.join(dir, name);
    if (name.startsWith('@')) { walk(p); continue; }
    const pj = path.join(p, 'package.json');
    if (fs.existsSync(pj)) {
      try {
        const { name: pkg, version } = JSON.parse(fs.readFileSync(pj, 'utf8'));
        if (expected[pkg]) (found[pkg] ??= new Set()).add(version);
      } catch {}
    }
    walk(path.join(p, 'node_modules'));
  }
})(path.join(__dirname, '..', 'node_modules'));

let bad = 0;
for (const [pkg, versions] of Object.entries(found)) {
  for (const v of versions) {
    if (!semver.satisfies(v, expected[pkg])) {
      bad++;
      console.error(`✗ ${pkg}@${v} — this Expo SDK expects ${expected[pkg]} (fix: npx expo install ${pkg})`);
    }
  }
}
console.log(`${Object.keys(found).length} Expo-managed packages checked, ${bad} mismatch(es).`);
process.exit(bad ? 1 : 0);

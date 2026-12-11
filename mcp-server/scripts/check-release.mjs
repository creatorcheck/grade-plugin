#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const serverJson = JSON.parse(await readFile(new URL('../server.json', import.meta.url), 'utf8'));
const registryPackage = serverJson.packages?.find(
  (candidate) => candidate.registryType === 'npm' && candidate.identifier === packageJson.name,
);

assert.match(packageJson.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, 'package version must be semantic');
assert.equal(packageJson.mcpName, serverJson.name, 'package mcpName must match server.json name');
assert.equal(serverJson.version, packageJson.version, 'server.json version must match package version');
assert.ok(registryPackage, 'server.json must describe the npm package');
assert.equal(registryPackage.version, packageJson.version, 'registry package version must match package version');
assert.ok(serverJson.description.length <= 100, 'registry description must be at most 100 characters');

const requiredEnvironmentVariables = new Map(
  registryPackage.environmentVariables?.map((variable) => [variable.name, variable]) || [],
);
assert.equal(requiredEnvironmentVariables.get('GRADE_APPLICATION_ID')?.isRequired, true);
assert.equal(requiredEnvironmentVariables.get('GRADE_API_KEY')?.isRequired, true);
assert.equal(requiredEnvironmentVariables.get('GRADE_API_KEY')?.isSecret, true);

if (process.env.GITHUB_REF_TYPE === 'tag') {
  assert.equal(
    process.env.GITHUB_REF_NAME,
    `mcp-server-v${packageJson.version}`,
    'release tag must match package version',
  );
}

console.log(`Release metadata is consistent for ${packageJson.name}@${packageJson.version}.`);

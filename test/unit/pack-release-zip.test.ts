import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseModuleCatalog } from '@springfield/ham-radio-registry';
import { describe, expect, it } from 'vitest';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import {
  highestPublishedConfigVersions,
  packRadioModuleReleases,
  publishedConfigVersionsByModel,
  releaseAssetModelVersion,
} from '../../scripts/pack-release-zip.mjs';

const rootDirectory = join(import.meta.dirname, '../..');

function zipEntries(zipPath: string): string[] {
  const result = spawnSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || 'unzip failed');
  }

  return result.stdout
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function zipForModel(
  zips: Array<{ zipName: string; zipPath: string; modelId: string }>,
  modelId: string,
) {
  const match = zips.find((zip) => zip.modelId === modelId);
  expect(match).toBeDefined();
  return match!;
}

describe('packRadioModuleReleases', () => {
  it('packs the UV-5R config, ref closure, and catalog entries', () => {
    const result = packRadioModuleReleases(rootDirectory, { forceAll: true, releaseVersion: '9.9.9' });

    const uv5rZip = zipForModel(result.zips, 'baofeng-uv5r');
    expect(uv5rZip.zipName).toBe('radio-module-baofeng-uv5r-3.8.1.zip');

    const entries = zipEntries(uv5rZip.zipPath);

    expect(entries).toEqual([
      'configs/baofeng-uv5r.json',
      'src/shared/memory-maps/uv5r-settings.json',
      'src/shared/schemas/channel-schema.json',
      'src/shared/schemas/settings-schema.json',
    ]);

    expect(zipEntries(zipForModel(result.zips, 'baofeng-dm32uv').zipPath)).toEqual([
      'configs/baofeng-dm32uv.json',
      'src/shared/memory-maps/dm32uv-channels.json',
    ]);

    expect(result.zips.map((zip) => zip.modelId).sort()).toEqual(['baofeng-dm32uv', 'baofeng-uv5r']);
    expect(result.catalogEntries.map((entry) => entry.id).sort()).toEqual(['baofeng-dm32uv', 'baofeng-uv5r']);
    const uv5rCatalog = result.catalogEntries.find((entry) => entry.id === 'baofeng-uv5r');
    expect(uv5rCatalog).toMatchObject({
      id: 'baofeng-uv5r',
      package: '@springfield/radio-module-baofeng-uv5r',
      manufacturer: 'Baofeng',
      name: 'Baofeng UV-5R / UV-5R Plus',
      version: '3.8.1',
      config: 'configs/baofeng-uv5r.json',
      minApiVersion: '18.0.1',
      downloadUrl:
        'https://github.com/springfield-ham-radio/radio-module-baofeng/releases/download/v9.9.9/radio-module-baofeng-uv5r-3.8.1.zip',
    });

    const onDisk = JSON.parse(readFileSync(result.catalogEntriesPath, 'utf8')) as unknown[];
    const catalog = parseModuleCatalog(
      JSON.stringify({
        schemaVersion: 3,
        modules: onDisk,
      }),
    );

    const uv5rModule = catalog.modules.find((module) => module.id === 'baofeng-uv5r');
    expect(uv5rModule?.integrity).toBe(uv5rZip.integrity);

    const expectedIntegrity = `sha256:${createHash('sha256')
      .update(readFileSync(uv5rZip.zipPath))
      .digest('hex')}`;
    expect(uv5rZip.integrity).toBe(expectedIntegrity);
  });

  it('skips radios whose config version is already on a release asset', () => {
    const result = packRadioModuleReleases(rootDirectory, {
      releaseVersion: '3.7.2',
      publishedVersionsByModel: { 'baofeng-uv5r': '3.8.1', 'baofeng-dm32uv': '1.2.0' },
    });

    expect(result.zips).toHaveLength(0);
    expect(result.catalogEntries).toHaveLength(0);
  });

  it('requires minApiVersion on configs', () => {
    const root = mkdtempSync(join(tmpdir(), 'pack-release-'));

    try {
      mkdirSync(join(root, 'configs'), { recursive: true });
      mkdirSync(join(root, 'src/shared/schemas'), { recursive: true });
      writeFileSync(join(root, 'src/shared/schemas/settings.json'), '{}\n');
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({
          name: '@springfield/radio-module-example',
          version: '1.0.0',
          repository: 'https://github.com/springfield-ham-radio/radio-module-example',
          springfield: { manufacturer: 'Example' },
        }),
      );
      writeFileSync(
        join(root, 'configs/example-radio.json'),
        JSON.stringify({
          id: { model: 'example-radio', name: 'Example Radio', manufacturer: 'Example' },
          version: '1.0.0',
          settingsSchema: { settingsSchema: { $ref: '../src/shared/schemas/settings.json' } },
        }),
      );

      expect(() => packRadioModuleReleases(root, { forceAll: true })).toThrow('minApiVersion');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('does not treat manufacturer bundle zips as a published UV-5R', () => {
    const publishedNames = [
      'radio-module-baofeng-3.7.2.zip',
      'radio-module-baofeng-3.6.1.zip',
      'radio-module-baofeng-3.5.0.zip',
    ];

    expect(releaseAssetModelVersion('radio-module-baofeng-3.7.2.zip')).toBeUndefined();
    expect(releaseAssetModelVersion('radio-module-baofeng-uv5r-3.7.0.zip')).toEqual({
      modelId: 'baofeng-uv5r',
      configVersion: '3.7.0',
    });
    expect(highestPublishedConfigVersions(publishedNames)).toEqual({});

    const result = packRadioModuleReleases(rootDirectory, {
      releaseVersion: '4.0.0',
      publishedVersionsByModel: highestPublishedConfigVersions(publishedNames),
    });

    expect(result.zips.map((zip) => zip.zipName).sort()).toEqual(
      ['radio-module-baofeng-dm32uv-1.2.0.zip', 'radio-module-baofeng-uv5r-3.8.1.zip'].sort(),
    );
    const uv5rCatalog = result.catalogEntries.find((entry) => entry.id === 'baofeng-uv5r');
    expect(uv5rCatalog?.downloadUrl).toBe(
      'https://github.com/springfield-ham-radio/radio-module-baofeng/releases/download/v4.0.0/radio-module-baofeng-uv5r-3.8.1.zip',
    );
  });

  it('follows nested $ref files into the zip', () => {
    const root = mkdtempSync(join(tmpdir(), 'pack-release-'));

    try {
      mkdirSync(join(root, 'configs'), { recursive: true });
      mkdirSync(join(root, 'src/shared/schemas'), { recursive: true });
      writeFileSync(join(root, 'src/shared/schemas/extra.json'), '{ "type": "object" }\n');
      writeFileSync(
        join(root, 'src/shared/schemas/settings.json'),
        '{ "properties": { "extra": { "$ref": "./extra.json" } } }\n',
      );
      writeFileSync(
        join(root, 'package.json'),
        JSON.stringify({
          name: '@springfield/radio-module-example',
          version: '1.0.0',
          repository: 'https://github.com/springfield-ham-radio/radio-module-example',
          springfield: { manufacturer: 'Example' },
        }),
      );
      writeFileSync(
        join(root, 'configs/example-radio.json'),
        JSON.stringify({
          id: { model: 'example-radio', name: 'Example Radio', manufacturer: 'Example' },
          version: '1.2.0',
          minApiVersion: '18.0.1',
          settingsSchema: { settingsSchema: { $ref: '../src/shared/schemas/settings.json' } },
        }),
      );

      const result = packRadioModuleReleases(root, { forceAll: true, releaseVersion: '2.0.0' });
      const entries = zipEntries(result.zips[0]!.zipPath);

      expect(entries).toEqual([
        'configs/example-radio.json',
        'src/shared/schemas/extra.json',
        'src/shared/schemas/settings.json',
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('returns no published versions when the GitHub slug is missing', () => {
    expect(publishedConfigVersionsByModel(undefined)).toEqual({});
  });
});

const adr0009SquashMessage = `feat!: publish one module zip per radio (#28)

BREAKING CHANGE: releases publish radio-module-<modelId>-<version>.zip per radio instead of one manufacturer zip. Implements ADR 0009.`;

async function analyzeReleaseType(commitMessages: string[]) {
  const commits = commitMessages.map((message) => ({ message }));

  return analyzeCommits(
    { preset: 'conventionalcommits' },
    { commits, logger: { log() {}, error() {} } },
  );
}

describe('semantic-release', () => {
  it('classifies the ADR 0009 commit as a major release', async () => {
    const log = spawnSync('git', ['log', '563b6f2^..HEAD', '--format=%B%x00'], {
      cwd: rootDirectory,
      encoding: 'utf8',
    });

    if (log.status !== 0) {
      throw new Error(log.stderr || 'git log failed');
    }

    const commitMessages = log.stdout
      .split('\0')
      .map((message) => message.trim())
      .filter((message) => message.length > 0);

    expect(await analyzeReleaseType(commitMessages)).toBe('major');

    expect(
      await analyzeReleaseType([
        adr0009SquashMessage,
        'fix: treat the unreleased per-radio major commit as major on main',
      ]),
    ).toBe('major');
  });
});

import { validateRadioDialogMessage } from '@springfield/ham-radio-api';
import { validateConfiguration } from '@springfield/ham-radio-registry';
import { SchemaValidator } from '@springfield/ham-radio-utils';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '../..');

type ProtocolStep = {
  send?: unknown;
  expect?: unknown;
  extract?: unknown;
  read?: { send?: unknown };
};

const WRITE_COMMAND = 0x57;

function readJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(join(rootDirectory, relativePath), 'utf8'));
}

function collectByKey(value: unknown, key: string, into: unknown[] = []): unknown[] {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectByKey(item, key, into);
    }
    return into;
  }

  if (!value || typeof value !== 'object') {
    return into;
  }

  for (const [childKey, child] of Object.entries(value)) {
    if (childKey === key) {
      into.push(child);
    }
    collectByKey(child, key, into);
  }

  return into;
}

function literalByte(token: unknown): number | undefined {
  if (typeof token === 'number') {
    return token;
  }
  if (typeof token !== 'string' || token.startsWith('$')) {
    return undefined;
  }
  if (/^0x[0-9a-f]{1,2}$/i.test(token)) {
    return Number.parseInt(token.slice(2), 16);
  }
  return token.length === 1 ? token.charCodeAt(0) : undefined;
}

function protocolSections(config: Record<string, unknown>): unknown[] {
  return [config.readMemory, config.writeMemory, config.onError];
}

function startsWithWriteCommand(config: Record<string, unknown>): boolean {
  return collectByKey(protocolSections(config), 'send').some(
    (send) => Array.isArray(send) && literalByte(send[0]) === WRITE_COMMAND,
  );
}

function hasWriteStep(config: Record<string, unknown>): boolean {
  return collectByKey(protocolSections(config), 'write').length > 0;
}

describe('Baofeng DM-32UV read-only config', () => {
  const config = readJson('configs/baofeng-dm32uv.json') as {
    id: { model: string };
    version: string;
    minApiVersion: string;
    capabilities: {
      memoryRead: boolean;
      memoryWrite: boolean;
      channelProgramming: boolean;
      settingsProgramming: boolean;
    };
    serialConfig: { baudRate: number; baudRates?: number[]; dtr?: boolean; rts?: boolean };
    memoryConfig: {
      chunkSize: number;
      segments: { mainConfig: { startAddress: number; endAddress: number } };
    };
    firmware: { variable: string; match: { prefix: string } };
    readMemory: ProtocolStep[];
    writeMemory: ProtocolStep[];
    readMessage: { title: string; body: string };
    memoryMap?: unknown;
    codec?: unknown;
  };

  const packageJson = readJson('package.json') as {
    springfield: { supportedRadios: string[] };
  };

  it('passes schema and protocol lint', () => {
    const result = new SchemaValidator().validateRadioProtocol(config);
    expect(result.valid).toBe(true);
  });

  it('passes registry validateConfiguration with empty writeMemory', () => {
    const fromDisk = readJson('configs/baofeng-dm32uv.json');
    const validation = validateConfiguration(fromDisk);
    expect(validation).toEqual({ errors: [], isValid: true, warnings: [] });
    expect((fromDisk as { writeMemory: unknown[] }).writeMemory).toEqual([]);
  });

  it('fails registry validateConfiguration when writeMemory is missing', () => {
    const { writeMemory: _removed, ...withoutWriteMemory } = config as Record<string, unknown>;
    const validation = validateConfiguration(withoutWriteMemory);
    expect(validation.isValid).toBe(false);
    expect(validation.errors).toContain('Configuration must have write memory protocol');
  });

  it('declares read-only capabilities and an empty writeMemory', () => {
    expect(config.writeMemory).toEqual([]);
    expect(config.capabilities).toEqual({
      memoryRead: true,
      memoryWrite: false,
      channelProgramming: false,
      settingsProgramming: false,
    });
  });

  it('has no write steps and no outbound frames starting with W', () => {
    const raw = config as unknown as Record<string, unknown>;

    expect(collectByKey(protocolSections(raw), 'send').length).toBeGreaterThan(0);
    expect(hasWriteStep(raw)).toBe(false);
    expect(startsWithWriteCommand(raw)).toBe(false);
  });

  it('detects write steps and W frames at any nesting depth', () => {
    const readStep = { read: { segments: ['mainConfig'], send: ['R'], expect: { bytes: 1 } } };
    const cases: Array<Record<string, unknown>> = [
      { readMemory: [{ send: ['W', '0x00'] }] },
      { readMemory: [{ send: ['0X57'] }] },
      { readMemory: [{ send: [87] }] },
      { readMemory: [{ read: { send: ['0x57', '$address:u24le'] } }] },
      { readMemory: [{ read: { ...readStep.read, ack: { send: ['W'] } } }] },
      { readMemory: [], onError: { readMemory: [{ send: ['W'] }] } },
    ];

    for (const candidate of cases) {
      expect(startsWithWriteCommand(candidate)).toBe(true);
    }

    expect(hasWriteStep({ readMemory: [], writeMemory: [{ write: { segments: ['mainConfig'] } }] })).toBe(true);
    expect(startsWithWriteCommand({ readMemory: [readStep] })).toBe(false);
  });

  it('locks serial to 115200 with DTR and RTS', () => {
    expect(config.serialConfig.baudRate).toBe(115200);
    expect(config.serialConfig.baudRates).toBeUndefined();
    expect(config.serialConfig.dtr).toBe(true);
    expect(config.serialConfig.rts).toBe(true);
  });

  it('reads mainConfig 0x1000-0xC8FFF in 4096-byte chunks', () => {
    const segment = config.memoryConfig.segments.mainConfig;
    expect(segment.startAddress).toBe(0x1000);
    expect(segment.endAddress).toBe(0xc8fff);
    expect(segment.endAddress - segment.startAddress + 1).toBe(819_200);
    expect(config.memoryConfig.chunkSize).toBe(4096);

    const readStep = config.readMemory.find((step) => step.read);
    expect(readStep?.read?.send).toEqual(['R', '$address:u24le', '$length:u16le']);
  });

  it('references the DM-32UV channel map and memoryMap codec', () => {
    expect(config.codec).toEqual({ type: 'memoryMap' });
    expect(config.memoryMap).toEqual({ $ref: '../src/shared/memory-maps/dm32uv-channels.json' });

    const map = readJson('src/shared/memory-maps/dm32uv-channels.json');
    expect(new SchemaValidator().validateMemoryMap(map).valid).toBe(true);
  });

  it('extracts firmware from variable-length V 0x01 and gates on DM32 prefix', () => {
    const firmwareStep = config.readMemory.find(
      (step) => Array.isArray(step.send) && step.send.includes('0x01') && step.send[0] === 'V',
    );
    expect(firmwareStep?.expect).toEqual(['V', '0x01', '$length', '$data']);
    expect(firmwareStep?.extract).toEqual({
      firmwareVersion: { offset: 0, type: 'ascii', trim: 'nul' },
    });
    expect(config.firmware.variable).toBe('firmwareVersion');
    expect(config.firmware.match).toEqual({ prefix: 'DM32.' });
  });

  it('includes the V 0x0F handshake step', () => {
    const step = config.readMemory.find(
      (step) => Array.isArray(step.send) && step.send.at(-1) === '0x0F',
    );
    expect(step?.expect).toEqual({ bytes: 11 });
  });

  it('warns about CH340 cables in readMessage', () => {
    const validation = validateRadioDialogMessage('readMessage', config.readMessage);
    expect(validation.isValid).toBe(true);
    expect(config.readMessage.body).toMatch(/CH340/i);
  });

  it('is listed in package.json supportedRadios', () => {
    expect(packageJson.springfield.supportedRadios).toContain('baofeng-dm32uv');
    expect(config.id.model).toBe('baofeng-dm32uv');
    expect(config.version).toBe('1.0.0');
    expect(config.minApiVersion).toBe('18.15.0');
  });
});

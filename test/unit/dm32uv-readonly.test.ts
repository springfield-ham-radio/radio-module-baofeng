import { validateRadioDialogMessage } from '@springfield/ham-radio-api';
import { SchemaValidator } from '@springfield/ham-radio-utils';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '../..');

type ProtocolStep = {
  send?: unknown;
  write?: unknown;
  read?: { send?: unknown };
  ack?: { send?: unknown };
};

function readJson(relativePath: string): unknown {
  return JSON.parse(readFileSync(join(rootDirectory, relativePath), 'utf8'));
}

function collectSendArrays(step: ProtocolStep, into: unknown[][] = []): unknown[][] {
  if (Array.isArray(step.send)) {
    into.push(step.send);
  }
  if (step.read && Array.isArray(step.read.send)) {
    into.push(step.read.send);
  }
  if (step.ack && Array.isArray(step.ack.send)) {
    into.push(step.ack.send);
  }
  return into;
}

function firstSendToken(send: unknown[]): string | undefined {
  const first = send[0];
  if (typeof first === 'string') {
    return first;
  }
  if (typeof first === 'number') {
    return `0x${first.toString(16).padStart(2, '0')}`;
  }
  return undefined;
}

function sendsStartWithWriteCommand(sends: unknown[][]): boolean {
  return sends.some((send) => {
    const first = firstSendToken(send);
    return first === 'W' || first === '0x57' || first === '0x57'.toLowerCase();
  });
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
    const readSends = config.readMemory.flatMap((step) => collectSendArrays(step));
    const writeSends = config.writeMemory.flatMap((step) => collectSendArrays(step));

    for (const step of config.readMemory) {
      expect(step).not.toHaveProperty('write');
    }
    for (const step of config.writeMemory) {
      expect(step).not.toHaveProperty('write');
    }

    expect(sendsStartWithWriteCommand([...readSends, ...writeSends])).toBe(false);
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

  it('omits memoryMap and codec', () => {
    expect(config.memoryMap).toBeUndefined();
    expect(config.codec).toBeUndefined();
  });

  it('extracts firmware with a 17-byte V 0x01 reply and gates on DM32 prefix', () => {
    const firmwareStep = config.readMemory.find(
      (step) => Array.isArray(step.send) && step.send.includes('0x01') && step.send[0] === 'V',
    );
    expect(firmwareStep?.expect).toEqual({ bytes: 17 });
    expect(firmwareStep?.extract).toEqual({
      firmwareVersion: { offset: 3, type: 'ascii', trim: 'nul' },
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
    expect(config.minApiVersion).toBe('18.8.0');
  });
});
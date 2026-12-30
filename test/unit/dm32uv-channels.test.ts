import { RadioToneType, type RadioMemoryConfig, type RadioMemoryMap, type RadioModelId } from '@springfield/ham-radio-api';
import {
  createMemoryMapCodec,
  decodeMemoryMap,
  memoryMapChannelDisplayLabel,
  SchemaValidator,
} from '@springfield/ham-radio-utils';
import { MockLogLayer } from 'loglayer';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '../..');
const memoryMap = JSON.parse(
  readFileSync(join(rootDirectory, 'src/shared/memory-maps/dm32uv-channels.json'), 'utf8'),
) as RadioMemoryMap;
const radioConfig = JSON.parse(readFileSync(join(rootDirectory, 'configs/baofeng-dm32uv.json'), 'utf8')) as {
  memoryConfig: RadioMemoryConfig;
};
const memoryConfig = radioConfig.memoryConfig;
const modelId = 'baofeng-dm32uv' as RadioModelId;

const PAGE_SIZE = 4096;
const TAG_OFFSET = 4095;
const IMAGE_SIZE = 819_200;
const CHANNEL_HEADER_LOGICAL = 0x12_000;
const ZONE_HEADER_LOGICAL = 0x5c_000;
const MIN_PLAUSIBLE_HZ = 108_000_000;
const MAX_PLAUSIBLE_HZ = 520_000_000;
const MAX_ZONE_COUNT = 250;
const MAX_ZONE_MEMBERS = 64;

function createCodec() {
  return createMemoryMapCodec({
    radioModel: modelId,
    memoryMap,
    memoryConfig,
    logger: new MockLogLayer(),
  });
}

/** Logical zone index → byte offset in the logical mainConfig image. */
function zoneLogicalAddress(index: number): number {
  if (index < 28) {
    return 0x5c_010 + index * 145;
  }
  const rest = index - 28;
  return 0x5d_000 + Math.floor(rest / 28) * 0x1000 + (rest % 28) * 145;
}

type ZoneRecordOptions = { name: string; memberCount: number; members: number[] };

function writeZoneRecord(record: Uint8Array, options: ZoneRecordOptions): void {
  record.fill(0xff);
  record.set([...Buffer.from(options.name.padEnd(11, '\0').slice(0, 11), 'latin1')], 0);
  record[0x10] = options.memberCount;
  for (let index = 0; index < Math.min(64, options.members.length); index += 1) {
    const member = options.members[index]!;
    record[0x11 + index * 2] = member & 0xff;
    record[0x12 + index * 2] = member >> 8;
  }
}

/** Logical channel index → byte offset in the logical mainConfig image. */
function channelLogicalAddress(index: number): number {
  if (index < 84) {
    return 0x12_010 + index * 48;
  }
  const rest = index - 84;
  return 0x13_000 + Math.floor(rest / 85) * 0x1000 + (rest % 85) * 48;
}

function lbcdBytes(hz: number): number[] {
  const digits = String(Math.round(hz / 10)).padStart(8, '0');
  return [6, 4, 2, 0].map((key) => Number.parseInt(digits.slice(key, key + 2), 16));
}

function writeChannelRecord(
  record: Uint8Array,
  options: {
    name: string;
    rxHz: number;
    txHz: number;
    byte18?: number;
    byte19?: number;
    byte1d?: number;
    rxTone?: [number, number];
    txTone?: [number, number];
  },
): void {
  record.fill(0xff);
  record.set([...Buffer.from(options.name.padEnd(16, '\0').slice(0, 16), 'latin1')], 0);
  record.set(lbcdBytes(options.rxHz), 0x10);
  record.set(lbcdBytes(options.txHz), 0x14);
  record[0x18] = options.byte18 ?? 0;
  record[0x19] = options.byte19 ?? 0;
  record[0x1d] = options.byte1d ?? 0;
  record.set(options.rxTone ?? [0xff, 0xff], 0x21);
  record.set(options.txTone ?? [0xff, 0xff], 0x23);
}

type RecordOptions = Parameters<typeof writeChannelRecord>[1];

/**
 * Builds a physical image whose logical pages 0x12–0x41 sit on shuffled physical pages.
 * Every other page carries a decoy tag (0x00, 0xFE or 0xFF) that the channel struct never uses.
 */
type ZoneImageOptions = {
  headerCount: number;
  headerMetadata?: boolean;
  records: Array<[number, ZoneRecordOptions | 'fill00' | 'fillFF']>;
};

function buildPagedImage(
  channelHeaderCount: number,
  channelRecords: Array<[number, RecordOptions | 'fill00' | 'fillFF']>,
  zones?: ZoneImageOptions,
): Uint8Array {
  const image = new Uint8Array(IMAGE_SIZE).fill(0xff);
  const pageCount = IMAGE_SIZE / PAGE_SIZE;
  const decoyTags = [0x00, 0xfe, 0xff];
  for (let physical = 0; physical < pageCount; physical += 1) {
    image[physical * PAGE_SIZE + TAG_OFFSET] = decoyTags[physical % decoyTags.length]!;
  }

  const logicalTagToPhysical = new Map<number, number>();
  const mapTag = (tag: number, salt: number) => {
    const physical = (salt * 37 + 11) % pageCount;
    logicalTagToPhysical.set(tag, physical);
    image[physical * PAGE_SIZE + TAG_OFFSET] = tag;
  };
  for (let tag = 0x12; tag <= 0x41; tag += 1) {
    mapTag(tag, tag - 0x12);
  }
  for (let tag = 0x5c; tag <= 0x64; tag += 1) {
    mapTag(tag, tag - 0x5c + 100);
  }

  const physForLogical = (logical: number): number => {
    const physical = logicalTagToPhysical.get(logical >>> 12);
    if (physical === undefined) {
      throw new Error(`missing physical page for logical 0x${logical.toString(16)}`);
    }
    return physical * PAGE_SIZE + (logical & (PAGE_SIZE - 1));
  };

  image[physForLogical(CHANNEL_HEADER_LOGICAL)] = channelHeaderCount & 0xff;
  image[physForLogical(CHANNEL_HEADER_LOGICAL + 1)] = channelHeaderCount >> 8;

  for (const [index, options] of channelRecords) {
    const record = new Uint8Array(48);
    if (options === 'fill00') {
      record.fill(0x00);
    } else if (options === 'fillFF') {
      record.fill(0xff);
    } else {
      writeChannelRecord(record, options);
    }
    image.set(record, physForLogical(channelLogicalAddress(index)));
  }

  image[physForLogical(ZONE_HEADER_LOGICAL)] = zones?.headerCount ?? 0;
  if (zones?.headerMetadata) {
    for (let offset = 1; offset < 16; offset += 1) {
      image[physForLogical(ZONE_HEADER_LOGICAL + offset)] = 0x10 + offset;
    }
  }
  if (zones) {
    for (const [index, options] of zones.records) {
      const record = new Uint8Array(145);
      if (options === 'fill00') {
        record.fill(0x00);
      } else if (options === 'fillFF') {
        record.fill(0xff);
      } else {
        writeZoneRecord(record, options);
      }
      image.set(record, physForLogical(zoneLogicalAddress(index)));
    }
  }

  return image;
}

/**
 * Byte 0x18: mode bits 7-4, TX inhibit bit 3, power bits 2-1, reserved bit 0.
 * Byte 0x19: bandwidth bit 7, reserved bits 6-0.
 * Byte 0x1D: reserved bits 7-5, timeslot bit 4, color code bits 3-0.
 */
function buildShuffledPagedImage(): Uint8Array {
  return buildPagedImage(91, [
    [
      0,
      {
        name: 'TEST ALPHA',
        rxHz: 146_520_000,
        txHz: 146_520_000,
        byte18: 0b0000_0_10_0,
        byte19: 0b1_0000000,
        rxTone: [0x00, 0x10],
        txTone: [0x23, 0x80],
      },
    ],
    [
      1,
      {
        name: 'TEST BRAVO',
        rxHz: 439_500_000,
        txHz: 431_900_000,
        byte18: 0b0001_1_10_0,
        byte19: 0b0_0000000,
        byte1d: 0b000_1_1100,
      },
    ],
    [2, 'fill00'],
    [3, 'fillFF'],
    [
      83,
      {
        name: 'TEST CHARLIE',
        rxHz: 145_350_000,
        txHz: 144_750_000,
        byte18: 0b0010_1_01_1,
        byte19: 0b0_1111111,
        byte1d: 0b111_0_0111,
        rxTone: [0x73, 0x12],
      },
    ],
    [
      84,
      {
        name: 'TEST DELTA',
        rxHz: 446_006_250,
        txHz: 446_006_250,
        byte18: 0b0011_0_00_0,
        byte19: 0b1_1111111,
        txTone: [0x54, 0xc7],
      },
    ],
    [90, { name: 'TEST ECHO', rxHz: 433_500_000, txHz: 433_500_000 }],
    [91, { name: 'TEST LEFTOVER', rxHz: 145_500_000, txHz: 145_500_000 }],
  ]);
}

function logicalTagToPhysicalPage(contents: Uint8Array, tag: number): number | undefined {
  const pageCount = Math.floor(contents.length / PAGE_SIZE);
  for (let physical = 0; physical < pageCount; physical += 1) {
    if (contents[physical * PAGE_SIZE + TAG_OFFSET] === tag) {
      return physical;
    }
  }
  return undefined;
}

function readLogicalByte(contents: Uint8Array, logicalAddress: number): number {
  const physical = logicalTagToPhysicalPage(contents, logicalAddress >>> 12);
  if (physical === undefined) {
    return 0;
  }
  const offset = physical * PAGE_SIZE + (logicalAddress & (PAGE_SIZE - 1));
  return contents[offset] ?? 0;
}

function readLogicalU16(contents: Uint8Array, logicalAddress: number): number {
  return readLogicalByte(contents, logicalAddress) | (readLogicalByte(contents, logicalAddress + 1) << 8);
}

function headerChannelCount(contents: Uint8Array): number {
  return Math.min(4000, readLogicalU16(contents, CHANNEL_HEADER_LOGICAL));
}

function headerZoneCount(contents: Uint8Array): number {
  return Math.min(MAX_ZONE_COUNT, readLogicalByte(contents, ZONE_HEADER_LOGICAL));
}

function minimalChannel(name: string): RecordOptions {
  return { name, rxHz: 146_520_000, txHz: 146_520_000 };
}

describe('Baofeng DM-32UV memory map', () => {
  it('passes memory-map schema validation', () => {
    const result = new SchemaValidator().validateMemoryMap(memoryMap);
    expect(result.valid).toBe(true);
  });

  it('decodes synthetic channels across paging, gaps, and the 84/85 boundary', () => {
    const image = buildShuffledPagedImage();
    const settings = decodeMemoryMap(memoryMap, image, memoryConfig);
    const channels = settings.channels as Array<Record<string, unknown> | null>;

    expect(channels).toHaveLength(4000);
    expect(channels.filter((channel) => channel !== null)).toHaveLength(5);
    expect(channels[2]).toBeNull();
    expect(channels[3]).toBeNull();
    expect(channels[91]).toBeNull();

    expect(channels[0]).toMatchObject({
      name: 'TEST ALPHA',
      rxFreq: 146_520_000,
      txFreq: 146_520_000,
      channelMode: 'Analog',
      txForbid: false,
      powerLevel: 'High',
      bandwidth: '25 kHz',
      rxTone: { mode: 'ctcss', value: 1000 },
      txTone: { mode: 'dcs', code: 23, polarity: 'N' },
    });
    expect(channels[1]).toMatchObject({
      name: 'TEST BRAVO',
      rxFreq: 439_500_000,
      txFreq: 431_900_000,
      channelMode: 'Digital',
      txForbid: true,
      powerLevel: 'High',
      bandwidth: '12.5 kHz',
      timeslot: 'TS2',
      colorCode: 12,
      rxTone: { mode: 'none' },
      txTone: { mode: 'none' },
    });
    expect(channels[83]).toMatchObject({
      name: 'TEST CHARLIE',
      rxFreq: 145_350_000,
      txFreq: 144_750_000,
      channelMode: 'Fixed Analog',
      txForbid: true,
      powerLevel: 'Medium',
      bandwidth: '12.5 kHz',
      timeslot: 'TS1',
      colorCode: 7,
      rxTone: { mode: 'ctcss', value: 1273 },
    });
    expect(channels[84]).toMatchObject({
      name: 'TEST DELTA',
      rxFreq: 446_006_250,
      channelMode: 'Fixed Digital',
      txForbid: false,
      powerLevel: 'Low',
      bandwidth: '25 kHz',
      txTone: { mode: 'dcs', code: 754, polarity: 'R' },
    });
    expect(channels[90]?.name).toBe('TEST ECHO');
  });

  it('decodes the last slot of page 0x13, the first slot of page 0x14, and slot 3999 on page 0x41', () => {
    const image = buildPagedImage(4000, [
      [168, { name: 'TEST FOXTROT', rxHz: 145_000_000, txHz: 145_000_000 }],
      [169, { name: 'TEST GOLF', rxHz: 435_000_000, txHz: 435_000_000 }],
      [3999, { name: 'TEST HOTEL', rxHz: 438_000_000, txHz: 430_400_000 }],
    ]);
    const channels = decodeMemoryMap(memoryMap, image, memoryConfig).channels as Array<Record<string, unknown> | null>;

    const used = channels.flatMap((channel, index) => (channel ? [index] : []));
    expect(used).toEqual([168, 169, 3999]);
    expect(channels[168]).toMatchObject({ name: 'TEST FOXTROT', rxFreq: 145_000_000 });
    expect(channels[169]).toMatchObject({ name: 'TEST GOLF', rxFreq: 435_000_000 });
    expect(channels[3999]).toMatchObject({ name: 'TEST HOTEL', rxFreq: 438_000_000, txFreq: 430_400_000 });
  });

  it('maps decoded rows through the program codec without re-encoding the image', () => {
    const image = buildShuffledPagedImage();
    const codec = createCodec();
    const before = Buffer.from(image);
    const program = codec.decode({ contents: image, radioModel: modelId });

    expect(program.channels).toHaveLength(5);
    expect(program.channels.map((row) => row.channelNumber).sort((a, b) => a - b)).toEqual([0, 1, 83, 84, 90]);
    expect(program.channels[0]?.radioChannel.receiveTone).toMatchObject({ type: RadioToneType.CTCSS, tone: 1000 });
    expect(program.channels[0]?.radioChannel.transmitTone).toMatchObject({ type: RadioToneType.DCS, tone: 23 });

    const encoded = codec.encode(program, { contents: image.slice(), radioModel: modelId });
    expect(Buffer.compare(Buffer.from(encoded.contents), before)).toBe(0);
  });

  it('computes channel and zone fixture addresses from the spec layout', () => {
    expect(channelLogicalAddress(83)).toBe(0x12_fa0);
    expect(channelLogicalAddress(84)).toBe(0x13_000);
    expect(channelLogicalAddress(168)).toBe(0x13_fc0);
    expect(channelLogicalAddress(169)).toBe(0x14_000);
    expect(channelLogicalAddress(3999)).toBe(0x41_0f0);
    expect(zoneLogicalAddress(27)).toBe(0x5c_f5b);
    expect(zoneLogicalAddress(27) + 145).toBe(0x5c_fec);
    expect(zoneLogicalAddress(28)).toBe(0x5d_000);
    expect(zoneLogicalAddress(55) + 145).toBe(0x5d_fdc);
    expect(zoneLogicalAddress(56)).toBe(0x5e_000);
    expect(zoneLogicalAddress(249) + 145).toBe(0x64_eba);
  });

  it('decodes zones with u8 count, 1-based members, and page 0x5E groupPad', () => {
    const image = buildPagedImage(
      4000,
      [
        [0, minimalChannel('TEST ALPHA')],
        [84, minimalChannel('TEST DELTA')],
        [3999, minimalChannel('TEST HOTEL')],
      ],
      {
        headerCount: 57,
        headerMetadata: true,
        records: [
          [0, { name: 'ZONE ONE', memberCount: 6, members: [1, 85, 0, 4001, 1, 4000, 2] }],
          [1, 'fill00'],
          [2, 'fillFF'],
          [3, { name: 'ZONE TWO', memberCount: 2, members: [85, 1, 4000] }],
          [27, { name: 'ZONE LAST', memberCount: 1, members: [4000] }],
          [28, { name: 'ZONE NEXT', memberCount: 1, members: [1] }],
          [55, { name: 'ZONE P5D', memberCount: 1, members: [1] }],
          [56, { name: 'ZONE P5E', memberCount: 1, members: [1] }],
          [57, { name: 'ZONE LEFTOVER', memberCount: 1, members: [1] }],
        ],
      },
    );
    const program = createCodec().decode({ contents: image, radioModel: modelId });

    expect(program.settings).toEqual({});
    expect(program.zones).toHaveLength(6);
    expect(program.zones?.map((zone) => zone.zoneNumber)).toEqual([0, 3, 27, 28, 55, 56]);
    expect(program.zones?.[0]).toMatchObject({
      name: 'ZONE ONE',
      channels: [0, 84, 3999],
    });
    expect(program.zones?.[1]).toMatchObject({ name: 'ZONE TWO', channels: [84, 0] });
    expect(program.zones?.[2]?.channels).toEqual([3999]);
    expect(program.zones?.[3]?.channels).toEqual([0]);
    expect(program.zones?.[4]?.channels).toEqual([0]);
    expect(program.zones?.[5]?.channels).toEqual([0]);
    expect(program.zones?.some((zone) => zone.zoneNumber === 57)).toBe(false);
  });

  it('uses displayNumberOffset 1 for slot labels while keeping channelNumber 0-based', () => {
    expect(memoryMap.channelBindings?.displayNumberOffset).toBe(1);
    expect(memoryMapChannelDisplayLabel(memoryMap, 0)).toBe('1');
    expect(memoryMapChannelDisplayLabel(memoryMap, 3999)).toBe('4000');

    const program = createCodec().decode({
      contents: buildPagedImage(1, [[0, minimalChannel('TEST ALPHA')]]),
      radioModel: modelId,
    });
    expect(program.channels[0]?.channelNumber).toBe(0);
  });

  const capturePath = process.env.DM32_CAPTURE_PATH;
  it.runIf(Boolean(capturePath))('decodes a local capture when DM32_CAPTURE_PATH is set', () => {
    const bytes = new Uint8Array(readFileSync(capturePath!, undefined));
    expect(bytes.length).toBe(IMAGE_SIZE);

    const codec = createCodec();
    const program = codec.decode({ contents: bytes, radioModel: modelId });
    const channelCount = headerChannelCount(bytes);
    const zoneCount = headerZoneCount(bytes);

    expect(program.channels.length).toBeLessThanOrEqual(channelCount);
    if (program.zones) {
      expect(program.zones.length).toBeLessThanOrEqual(zoneCount);
      for (const zone of program.zones) {
        expect(zone.channels.length).toBeLessThanOrEqual(MAX_ZONE_MEMBERS);
        for (const channelNumber of zone.channels) {
          expect(channelNumber).toBeGreaterThanOrEqual(0);
          expect(channelNumber).toBeLessThan(4000);
        }
      }
    }

    for (const row of program.channels) {
      const rx = row.radioChannel.receiveFrequency;
      const tx = row.radioChannel.transmitFrequency;
      for (const hz of [rx, tx]) {
        expect(hz).toBeGreaterThanOrEqual(MIN_PLAUSIBLE_HZ);
        expect(hz).toBeLessThanOrEqual(MAX_PLAUSIBLE_HZ);
      }
    }
  });
});
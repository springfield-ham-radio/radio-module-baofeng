import type { RadioMemoryConfig, RadioMemoryMap, RadioModelId } from '@springfield/ham-radio-api';
import {
  createMemoryMapCodec,
  decodeMemoryMap,
  encodeMemoryMap,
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
const SETTINGS_BASE = 0x4000;
const SETTINGS_TAG = 0x04;
/** Arbitrary physical page for tag 0x04 (not equal to logical tag index). */
const SETTINGS_PHYSICAL_PAGE = 117;
/** Decoy page: wrong place for tag 0x04. */
const DECOY_PHYSICAL_PAGE = 4;

const KEY_FUNCTION_FM_RADIO = 22;
const KEY_FUNCTION_VOLT = 2;

// Button-function labels: MIT DM32-Protocol-Spec 05-DATA-STRUCTURES.md (enum 0–42).
// Backlight duration labels: CHIRP/qdmr agree (12 values, 0 = Always On); verify on hardware.

const ON_RADIO_MENU: Array<{ id: string; number: number; code: string }> = [
  { id: 'powerOnDisplay', number: 3, code: '6-1-3 Display Func' },
  { id: 'autoPowerOff', number: 1, code: '6-1-4 Other Func' },
  { id: 'radioSilent', number: 1, code: '6-1-1 Voice Func' },
  { id: 'keyTone', number: 3, code: '6-1-1 Voice Func' },
  { id: 'smsPromptTone', number: 4, code: '6-1-1 Voice Func' },
  { id: 'groupCallTone', number: 5, code: '6-1-1 Voice Func' },
  { id: 'privateCallTone', number: 6, code: '6-1-1 Voice Func' },
  { id: 'callEndTone', number: 7, code: '6-1-1 Voice Func' },
  { id: 'talkPermitTone', number: 8, code: '6-1-1 Voice Func' },
  { id: 'lowBatteryTone', number: 2, code: '6-1-1 Voice Func' },
  { id: 'backlightBrightness', number: 1, code: '6-1-3 Display Func' },
  { id: 'backlightDuration', number: 2, code: '6-1-3 Display Func' },
  { id: 'menuExitTime', number: 14, code: '6-1-3 Display Func' },
  { id: 'dateFormat', number: 15, code: '6-1-3 Display Func → Time Set' },
  { id: 'showClock', number: 15, code: '6-1-3 Display Func → Time Set' },
  { id: 'callFontColor', number: 4, code: '6-1-3 Display Func' },
  { id: 'channelAColor', number: 5, code: '6-1-3 Display Func' },
  { id: 'channelBColor', number: 6, code: '6-1-3 Display Func' },
  { id: 'zoneAColor', number: 7, code: '6-1-3 Display Func' },
  { id: 'zoneBColor', number: 8, code: '6-1-3 Display Func' },
  { id: 'dualWatch', number: 10, code: '6-1-3 Display Func' },
  { id: 'displayModeB', number: 9, code: '6-1-3 Display Func' },
  { id: 'displayModeA', number: 9, code: '6-1-3 Display Func' },
  { id: 'vfoModeB', number: 9, code: '6-1-3 Display Func' },
  { id: 'vfoModeA', number: 9, code: '6-1-3 Display Func' },
  { id: 'gnssEnabled', number: 1, code: '9 GPS' },
  { id: 'gnssMode', number: 5, code: '9 GPS' },
  { id: 'positionFormat', number: 4, code: '9 GPS' },
  { id: 'timeZone', number: 3, code: '9 GPS' },
  { id: 'privateCallMatch', number: 18, code: '6-1-4 Other Func' },
  { id: 'groupCallMatch', number: 19, code: '6-1-4 Other Func' },
  { id: 'smsFormat', number: 17, code: '6-1-4 Other Func' },
  { id: 'txTimeout', number: 2, code: '6-1-4 Other Func' },
  { id: 'totPreAlert', number: 3, code: '6-1-4 Other Func' },
  { id: 'voxLevel', number: 4, code: '6-1-4 Other Func' },
  { id: 'voxDelay', number: 5, code: '6-1-4 Other Func' },
  { id: 'powerSave', number: 10, code: '6-1-4 Other Func' },
  { id: 'weatherAlarm', number: 13, code: '6-1-4 Other Func' },
  { id: 'disableLeds', number: 13, code: '6-1-3 Display Func' },
  { id: 'tbstFrequency', number: 14, code: '6-1-4 Other Func' },
  { id: 'steMode', number: 15, code: '6-1-4 Other Func' },
  { id: 'analogMicGain', number: 7, code: '6-1-4 Other Func' },
  { id: 'digitalMicGain', number: 8, code: '6-1-4 Other Func' },
  { id: 'aprsInterval', number: 5, code: '10 APRS' },
  { id: 'aprsUploadBeacon', number: 7, code: '10 APRS' },
];

const BOOLEAN_WALK: Array<[number, number, string]> = [
  [0x401d, 1 << 0, 'allowMcuReset'],
  [0x4020, 1 << 7, 'radioSilent'],
  [0x4020, 1 << 6, 'keyTone'],
  [0x4020, 1 << 5, 'smsPromptTone'],
  [0x4020, 1 << 4, 'groupCallTone'],
  [0x4020, 1 << 3, 'privateCallTone'],
  [0x4020, 1 << 2, 'callEndTone'],
  [0x4020, 1 << 1, 'talkPermitTone'],
  [0x4020, 1 << 0, 'bootTone'],
  [0x4021, 1 << 7, 'voicePrompt'],
  [0x4021, 1 << 6, 'lowBatteryTone'],
  [0x4033, 1 << 4, 'showVolumeChange'],
  [0x4033, 1 << 0, 'showClock'],
  [0x4040, 1 << 0, 'gnssEnabled'],
  [0x4060, 1 << 0, 'privateCallMatch'],
  [0x4060, 1 << 1, 'groupCallMatch'],
  [0x4080, 1 << 0, 'disableVfoMode'],
  [0x4085, 1 << 2, 'sideKeyLock'],
  [0x4085, 1 << 1, 'knobLock'],
  [0x40a4, 1 << 0, 'disableLeds'],
  [0x40a4, 1 << 2, 'weatherAlarm'],
];

function settingsStruct(): RadioMemoryMap['structs'][number] {
  const struct = memoryMap.structs.find((entry) => entry.id === 'radioSettings');
  if (!struct) {
    throw new Error('missing radioSettings struct');
  }
  return struct;
}

function settingsFieldIds(): string[] {
  return settingsStruct()
    .fields.filter((field) => !field.reserved)
    .map((field) => field.id);
}

function bufferIndex(logical: number): number {
  if (logical >>> 12 !== SETTINGS_TAG) {
    throw new Error(`logical 0x${logical.toString(16)} is not on settings page`);
  }
  return SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + (logical & (PAGE_SIZE - 1));
}

function writeByte(image: Uint8Array, logical: number, value: number): void {
  image[bufferIndex(logical)] = value & 0xff;
}

function writeAscii(image: Uint8Array, logical: number, text: string, length: number): void {
  const bytes = [...Buffer.from(text.padEnd(length, '\0').slice(0, length), 'latin1')];
  for (let index = 0; index < length; index += 1) {
    writeByte(image, logical + index, bytes[index] ?? 0);
  }
}

/** Independent fixture bytes for tag 0x04 (logical 0x4000+). */
function buildSettingsImage(): Uint8Array {
  const image = new Uint8Array(IMAGE_SIZE).fill(0xff);
  const pageCount = IMAGE_SIZE / PAGE_SIZE;
  for (let physical = 0; physical < pageCount; physical += 1) {
    image[physical * PAGE_SIZE + TAG_OFFSET] = 0xfe;
  }
  for (let offset = 0; offset < PAGE_SIZE - 1; offset += 1) {
    image[DECOY_PHYSICAL_PAGE * PAGE_SIZE + offset] = 0xa5;
  }
  image[DECOY_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = 0x03;
  image[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = SETTINGS_TAG;

  const pageStart = SETTINGS_PHYSICAL_PAGE * PAGE_SIZE;
  for (let offset = 0; offset < PAGE_SIZE - 1; offset += 1) {
    image[pageStart + offset] = 0x5a;
  }

  writeByte(image, SETTINGS_BASE + 0x000, 1);
  writeAscii(image, SETTINGS_BASE + 0x001, 'HAMBENCH-LINE1', 14);
  writeAscii(image, SETTINGS_BASE + 0x00f, 'TEST-32-LINE-2', 14);
  writeByte(image, SETTINGS_BASE + 0x01d, 0x01);
  writeByte(image, SETTINGS_BASE + 0x01e, 2);
  writeByte(image, SETTINGS_BASE + 0x020, 0x6d);
  writeByte(image, SETTINGS_BASE + 0x021, 0xc0);
  writeByte(image, SETTINGS_BASE + 0x030, 3);
  writeByte(image, SETTINGS_BASE + 0x031, 6);
  writeByte(image, SETTINGS_BASE + 0x032, 2);
  writeByte(image, SETTINGS_BASE + 0x033, 0x11);
  writeByte(image, SETTINGS_BASE + 0x034, 0x03);
  writeByte(image, SETTINGS_BASE + 0x035, 0x07);
  writeByte(image, SETTINGS_BASE + 0x038, 0x05);
  writeByte(image, SETTINGS_BASE + 0x039, 0x02);
  writeByte(image, SETTINGS_BASE + 0x03a, 0x06);
  writeByte(image, SETTINGS_BASE + 0x03b, 0x01);
  writeByte(image, SETTINGS_BASE + 0x040, 0x48);
  writeByte(image, SETTINGS_BASE + 0x041, 17);
  writeByte(image, SETTINGS_BASE + 0x042, 30);
  writeByte(image, SETTINGS_BASE + 0x060, 0x03);
  writeByte(image, SETTINGS_BASE + 0x065, 0x02);
  writeByte(image, SETTINGS_BASE + 0x080, 0xbe);
  writeByte(image, SETTINGS_BASE + 0x085, 0x07);
  writeByte(image, SETTINGS_BASE + 0x086, 25);
  writeByte(image, SETTINGS_BASE + 0x087, KEY_FUNCTION_FM_RADIO);
  writeByte(image, SETTINGS_BASE + 0x088, 24);
  writeByte(image, SETTINGS_BASE + 0x089, 25);
  writeByte(image, SETTINGS_BASE + 0x08a, 1);
  writeByte(image, SETTINGS_BASE + 0x08d, KEY_FUNCTION_VOLT);
  writeByte(image, SETTINGS_BASE + 0x08e, 15);
  writeByte(image, SETTINGS_BASE + 0x08f, 7);
  writeByte(image, SETTINGS_BASE + 0x090, 40);
  writeByte(image, SETTINGS_BASE + 0x0a0, 4);
  writeByte(image, SETTINGS_BASE + 0x0a1, 5);
  writeByte(image, SETTINGS_BASE + 0x0a2, 6);
  writeByte(image, SETTINGS_BASE + 0x0a3, 25);
  writeByte(image, SETTINGS_BASE + 0x0a4, 0x14);
  writeByte(image, SETTINGS_BASE + 0x0a5, 0x23);
  writeByte(image, SETTINGS_BASE + 0x0a6, 4);
  writeByte(image, SETTINGS_BASE + 0x0a7, 2);
  writeByte(image, SETTINGS_BASE + 0x301, 10);
  writeByte(image, SETTINGS_BASE + 0x302, 0x01);
  writeAscii(image, SETTINGS_BASE + 0x306, '00.000001', 9);
  writeByte(image, SETTINGS_BASE + 0x30f, 0x4e);
  writeAscii(image, SETTINGS_BASE + 0x310, '000.000002', 10);
  writeByte(image, SETTINGS_BASE + 0x31a, 0x45);

  return image;
}

/** Expected decode: derived from fixture bytes and published field encodings, not from the map. */
function expectedFromFixture(): Record<string, unknown> {
  return {
    powerOnDisplay: 'Character String',
    powerOnLine1: 'HAMBENCH-LINE1',
    powerOnLine2: 'TEST-32-LINE-2',
    allowMcuReset: true,
    autoPowerOff: '60 min',
    radioSilent: false,
    keyTone: true,
    smsPromptTone: true,
    groupCallTone: false,
    privateCallTone: true,
    callEndTone: true,
    talkPermitTone: false,
    bootTone: true,
    voicePrompt: true,
    lowBatteryTone: true,
    backlightBrightness: 3,
    backlightDuration: '30 s',
    menuExitTime: '10 s',
    showVolumeChange: true,
    dateFormat: 'YYYY/MM/DD',
    showClock: true,
    callFontColor: 'Red',
    standbyFontColor: 'Blue',
    channelAColor: 'Green',
    channelBColor: 'Orange',
    zoneAColor: 'Cyan',
    zoneBColor: 'Black',
    gnssEnabled: false,
    distanceUnit: 'Metric',
    gnssMode: 'BeiDou',
    speedUnit: 'km/h',
    positionFormat: 'DMS',
    timeZone: 'UTC+05:00',
    gpsReportInterval: 30,
    privateCallMatch: true,
    groupCallMatch: true,
    smsFormat: 'M-SMS',
    dualWatch: 'Double Wait',
    mainBand: 'Band B',
    displayModeB: 'Frequency',
    displayModeA: 'Frequency',
    vfoModeB: 'VFO',
    vfoModeA: 'VFO',
    disableVfoMode: false,
    keyLockMode: 'Auto',
    knobLock: true,
    sideKeyLock: true,
    autoLockDelay: 25,
    sk1Short: 'FM Radio',
    sk1Long: 'GPS Information',
    sk2Short: 'Monitor',
    sk2Long: 'Power Select',
    p1Short: 'Volt',
    p1Long: 'CSV Contacts',
    p2Short: 'V/M',
    p2Long: 'One Key Scan Freq',
    txTimeout: '60 s',
    totPreAlert: 5,
    voxLevel: 6,
    voxDelay: 25,
    disableLeds: false,
    weatherAlarm: true,
    powerSave: '1:1',
    steMode: '240°',
    tbstFrequency: '1750 Hz',
    analogMicGain: 4,
    digitalMicGain: 2,
    aprsInterval: 300,
    aprsUploadBeacon: 'Fixed Beacon',
    aprsFixedLat: '00.000001',
    aprsFixedLatDir: 'N',
    aprsFixedLon: '000.000002',
    aprsFixedLonDir: 'E',
  };
}

function createCodec() {
  return createMemoryMapCodec({
    radioModel: modelId,
    memoryMap,
    memoryConfig,
    logger: new MockLogLayer(),
  });
}

describe('Baofeng DM-32UV radio settings (tag 0x04)', () => {
  it('passes memory-map schema validation', () => {
    expect(new SchemaValidator().validateMemoryMap(memoryMap).valid).toBe(true);
  });

  it('decodes all 73 settings fields from a synthetic tag 0x04 page', () => {
    const image = buildSettingsImage();
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
    expect(decoded).toEqual(expectedFromFixture());
  });

  it('marks every field read-only and maps menu metadata', () => {
    const struct = settingsStruct();
    const fields = struct.fields.filter((field) => !field.reserved);
    expect(fields).toHaveLength(73);
    expect(fields.every((field) => field.ui?.writable === false)).toBe(true);
    expect(struct.ui).toEqual({ label: 'Radio Settings', group: 'radio' });

    const fieldById = new Map(fields.map((field) => [field.id, field]));
    for (const { id, number, code } of ON_RADIO_MENU) {
      expect(fieldById.get(id)?.ui?.menu).toEqual({ number, code });
    }
    for (const field of fields) {
      if (field.ui?.description?.includes('CPS-only')) {
        expect(field.ui.menu).toBeUndefined();
      }
    }
    expect(fieldById.get('keyLockMode')?.ui?.menu).toBeUndefined();
    expect(fieldById.get('autoLockDelay')?.ui?.menu).toBeUndefined();
    expect(fieldById.get('_reserved093')).toBeUndefined();
    expect(settingsFieldIds()).toHaveLength(73);
  });

  it('walks each boolean bit in isolation', () => {
    for (const [logical, mask, fieldId] of BOOLEAN_WALK) {
      const imageOn = new Uint8Array(IMAGE_SIZE).fill(0xff);
      imageOn[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = SETTINGS_TAG;
      writeByte(imageOn, logical, mask);
      const on = decodeMemoryMap(memoryMap, imageOn, memoryConfig).radioSettings as Record<string, unknown>;
      expect(on[fieldId]).toBe(true);

      const imageOff = new Uint8Array(IMAGE_SIZE).fill(0xff);
      imageOff[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = SETTINGS_TAG;
      writeByte(imageOff, logical, 0x00);
      const off = decodeMemoryMap(memoryMap, imageOff, memoryConfig).radioSettings as Record<string, unknown>;
      expect(off[fieldId]).toBe(false);
    }
  });

  it('returns the image unchanged from encodeMemoryMap and the program codec', () => {
    const image = buildSettingsImage();
    const before = Buffer.from(image);
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig);
    expect(encodeMemoryMap(memoryMap, decoded, image, memoryConfig)).toBe(image);
    expect(Buffer.compare(Buffer.from(image), before)).toBe(0);

    const codec = createCodec();
    const program = codec.decode({ contents: image, radioModel: modelId });
    expect(program.settings.radioSettings).toBeDefined();
    const encoded = codec.encode(program, { contents: image.slice(), radioModel: modelId });
    expect(Buffer.compare(Buffer.from(encoded.contents), before)).toBe(0);
  });

  it('uses independent fixture layout so a wrong page tag fails decode', () => {
    const image = buildSettingsImage();
    image[SETTINGS_PHYSICAL_PAGE * PAGE_SIZE + TAG_OFFSET] = 0xff;
    const decoded = decodeMemoryMap(memoryMap, image, memoryConfig).radioSettings as Record<string, unknown>;
    expect(decoded.powerOnLine1).not.toBe('HAMBENCH-LINE1');
  });
});
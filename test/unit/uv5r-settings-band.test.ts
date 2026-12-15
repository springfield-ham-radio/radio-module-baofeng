import { type RadioMemoryConfig, type RadioMemoryMap, type RadioModelId } from '@springfield/ham-radio-api';
import { createMemoryMapCodec } from '@springfield/ham-radio-utils';
import { MockLogLayer } from 'loglayer';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDirectory = join(dirname(fileURLToPath(import.meta.url)), '../..');
const memoryMap = JSON.parse(
  readFileSync(join(rootDirectory, 'src/shared/memory-maps/uv5r-settings.json'), 'utf8'),
) as RadioMemoryMap;
const radioConfig = JSON.parse(readFileSync(join(rootDirectory, 'configs/baofeng-uv5r.json'), 'utf8')) as {
  memoryConfig: RadioMemoryConfig;
};
const modelId = 'baofeng-uv5r' as RadioModelId;

/** settings.band byte offset from CHIRP chirp/drivers/uv5r.py settings struct at #seekto 0x0E28. */
const SETTINGS_BAND_OFFSET = 0x0e41;

function createCodec() {
  return createMemoryMapCodec({
    radioModel: modelId,
    memoryMap,
    memoryConfig: radioConfig.memoryConfig,
    logger: new MockLogLayer(),
  });
}

describe('UV-5R settings band (menu 33, BAND)', () => {
  it('decodes raw 0 as VHF and raw 1 as UHF, and encodes back to the same byte', () => {
    const codec = createCodec();
    const contents = new Uint8Array(8192).fill(0xff);

    contents[SETTINGS_BAND_OFFSET] = 0;
    const vhfDecoded = codec.decode({ contents, radioModel: modelId });
    expect((vhfDecoded.settings.settings as { band: string }).band).toBe('VHF');

    contents[SETTINGS_BAND_OFFSET] = 1;
    const uhfDecoded = codec.decode({ contents, radioModel: modelId });
    expect((uhfDecoded.settings.settings as { band: string }).band).toBe('UHF');

    (vhfDecoded.settings.settings as { band: string }).band = 'UHF';
    const encodedFromVhf = codec.encode(vhfDecoded, { contents, radioModel: modelId });
    expect(encodedFromVhf.contents[SETTINGS_BAND_OFFSET]).toBe(1);

    (uhfDecoded.settings.settings as { band: string }).band = 'VHF';
    const encodedFromUhf = codec.encode(uhfDecoded, { contents, radioModel: modelId });
    expect(encodedFromUhf.contents[SETTINGS_BAND_OFFSET]).toBe(0);
  });
});

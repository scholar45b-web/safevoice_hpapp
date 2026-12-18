/**
 * whisper.rn imports safe-buffer only for Buffer.from(base64). safe-buffer needs Node's "buffer" module, which the
 * phone's JavaScript engine doesn't have, so metro.config.js points whisper.rn here instead. Hermes has atob.
 */
export const Buffer = {
  from(data: string, encoding: string): Uint8Array {
    if (encoding !== 'base64') throw new Error(`safe-buffer shim: only base64 is supported, got ${encoding}`);
    const bin = atob(data);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  },
};

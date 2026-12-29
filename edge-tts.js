/* Minimal Edge Read Aloud (Edge TTS) client with zero dependencies.
 * Protocol reverse-engineering follows the open-source edge-tts /
 * node-edge-tts projects (Apache-2.0 / MIT); Sec-MS-GEC v2 token generation
 * is adapted from node-edge-tts (MIT).
 */
import crypto from 'node:crypto';
import https from 'node:https';

export const EDGE_TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const CHROMIUM_MAJOR = CHROMIUM_FULL_VERSION.split('.')[0];
const SEC_MS_GEC_VERSION_V2 = `2-${CHROMIUM_FULL_VERSION}`;
const WINDOWS_FILE_TIME_EPOCH = 11644473600n;
const WSS_PATH = '/consumer/speech/synthesize/readaloud/edge/v1';
const USER_AGENT = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROMIUM_MAJOR}.0.0.0 Safari/537.36 Edg/${CHROMIUM_MAJOR}.0.0.0`;
const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

const PREFIX = Buffer.from(
  'Q29weXJpZ2h0IChDKSBNaWNyb3NvZnQgQ29ycG9yYXRpb24uIEFsbCByaWdodHMgcmVzZXJ2ZWQu',
  'base64'
);
const COEFFICIENTS = [
  [0xe82e91b1, 0xb32700d0],
  [0x44de24c6, 0x88dff51d],
  [0x3beb65bc, 0x29514038],
  [0xc89c5933, 0xb328cbdf],
  [0x8d1ec211, 0xd405b4d5],
  [0x314ef5d5, 0x26e55f3c],
  [0xe92491b1, 0x607801c6],
  [0xf0a5b9d5, 0x82b2c1fb],
  [0x06064cf3, 0xfa51a3da],
  [0xda79fa60, 0x207cc464],
  [0xbed20560, 0x3c3c74f3],
  [0x89f9c9f8, 0xd2d14b61],
  [0x35fa38c6, 0xbb04a2c1],
  [0xcb49e3c6, 0xc5626167],
];
const mul = Math.imul;
const rol16 = (x) => ((x << 16) | (x >>> 16)) >>> 0;

function cs64Digest(data, shaDigest) {
  const keyA = (shaDigest.readUInt32LE(0) | 1) >>> 0;
  const keyB = (shaDigest.readUInt32LE(4) | 1) >>> 0;
  const factors = [mul(keyA, 0x82893933) >>> 0, mul(keyB, 0x82893933) >>> 0];
  const terms = COEFFICIENTS.map(([coefficient], i) => mul(coefficient, factors[i % 2]) >>> 0);
  const offsets = COEFFICIENTS.map(([, offset]) => offset);
  const padded = Buffer.alloc(Math.ceil((data.length + 1) / 8) * 8);
  padded.set(data, 1);
  for (let i = 0; i < padded.length / 4; i++) {
    const word = padded.readUInt32LE(i * 4);
    let term = mul(word, i % 2 === 0 ? keyA : keyB);
    let offset = mul(rol16(word), i % 2 === 0 ? 0xef0569fb : 0xc31713db);
    if (i === 0) {
      term = (term + mul(0xf2f90b1a, factors[0])) >>> 0;
      offset = (offset + 0x0b1a0000) >>> 0;
    }
    terms.push(term >>> 0);
    offsets.push(offset >>> 0);
  }
  let swapAcc = 0;
  let swapLast = 0;
  let state = 0;
  let acc = 0;
  for (let i = 0; i < terms.length; i += 2) {
    const x = terms[i];
    const y = terms[i + 1];
    let t = rol16((offsets[i] + x) >>> 0);
    let q = mul(t, 0x76f50f34);
    swapAcc += (mul(rol16(q), 0xc3efea97) + q) >>> 0;
    t = rol16((offsets[i + 1] + y) >>> 0);
    q = mul(t, 0x1881ce3c);
    swapLast = (mul(rol16(q), 0x35bd1ec9) + q) >>> 0;
    swapAcc = (swapAcc + swapLast) >>> 0;
    state = (mul(state, keyA) + x) >>> 0;
    for (const k of [0xcf98b111, 0x87085b9f, 0x12ceb96d, 0x257e1d83]) {
      state = mul(rol16(state), k) >>> 0;
    }
    acc += state;
    t = (mul(state, keyB) + y) >>> 0;
    t = mul(rol16(t), 0xa27416f5) >>> 0;
    t = mul(rol16(t), 0xd38396ff) >>> 0;
    state = mul(rol16(mul(rol16(t), 0x7c932b89)), 0xbfa49f69) >>> 0;
    acc = (acc + state) >>> 0;
  }
  const result = Buffer.allocUnsafe(8);
  result.writeUInt32LE((swapLast ^ state) >>> 0, 0);
  result.writeUInt32LE((swapAcc ^ acc) >>> 0, 4);
  return result;
}

export function generateSecMsGecTokenV2(unixSeconds = Date.now() / 1000) {
  const epochSeconds = BigInt(Math.floor(unixSeconds)) + WINDOWS_FILE_TIME_EPOCH;
  const roundedSeconds = epochSeconds - (epochSeconds % 300n);
  const ticks = roundedSeconds * 10000000n;
  const data = Buffer.from(`${ticks}${EDGE_TRUSTED_CLIENT_TOKEN}`, 'ascii');
  const sha = crypto.createHash('sha256').update(new Uint8Array(PREFIX)).update(new Uint8Array(data)).digest();
  const cs64 = cs64Digest(data, sha);
  return `${cs64.toString('hex').toUpperCase()}-${sha.toString('hex').toUpperCase()}`;
}

function dateToEdgeString() {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  return `${days[d.getUTCDay()]} ${months[d.getUTCMonth()]} ${p2(d.getUTCDate())} ${d.getUTCFullYear()} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} GMT+0000 (Coordinated Universal Time)`;
}

function escapeXml(text) {
  return String(text).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
}

function encodeFrame(opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(6);
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | len;
    crypto.randomFillSync(header, 2, 4);
  } else if (len < 65536) {
    header = Buffer.alloc(8);
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
    crypto.randomFillSync(header, 4, 4);
  } else {
    header = Buffer.alloc(14);
    header[0] = 0x80 | opcode;
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
    crypto.randomFillSync(header, 10, 4);
  }
  const mask = header.subarray(header.length - 4);
  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i++) masked[i] = payload[i] ^ mask[i & 3];
  return Buffer.concat([header, masked]);
}

/**
 * Synthesize text with Microsoft Edge's online Read Aloud neural voices.
 * @param {{ text: string, voice?: string, rate?: string, pitch?: string, volume?: string, timeoutMs?: number }} opts
 * @returns {Promise<Buffer>} MP3 audio
 */
export function synthesizeEdgeTts({
  text,
  voice = 'en-US-EmmaMultilingualNeural',
  rate = '+0%',
  pitch = '+0Hz',
  volume = '+0%',
  timeoutMs = 15000,
} = {}) {
  return new Promise((resolve, reject) => {
    if (!text || typeof text !== 'string') {
      reject(new Error('Empty text'));
      return;
    }
    const lang = voice.split('-').slice(0, 2).join('-') || 'en-US';
    const query = new URLSearchParams({
      TrustedClientToken: EDGE_TRUSTED_CLIENT_TOKEN,
      ConnectionId: crypto.randomBytes(16).toString('hex'),
      'Sec-MS-GEC': generateSecMsGecTokenV2(),
      'Sec-MS-GEC-Version': SEC_MS_GEC_VERSION_V2,
    });
    const key = crypto.randomBytes(16).toString('base64');
    const req = https.request({
      hostname: 'speech.platform.bing.com',
      port: 443,
      path: `${WSS_PATH}?${query.toString()}`,
      method: 'GET',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': key,
        Pragma: 'no-cache',
        'Cache-Control': 'no-cache',
        Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'User-Agent': USER_AGENT,
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        Cookie: `muid=${crypto.randomBytes(16).toString('hex').toUpperCase()};`,
      },
    });

    let settled = false;
    let socket = null;
    let frameBuf = Buffer.alloc(0);
    let frag = null;
    const audioChunks = [];
    let audioBytes = 0;
    let timer = null;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      timer = null;
    };
    const finish = (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (socket) {
        socket.removeAllListeners();
        socket.on('error', () => {});
        try {
          socket.end();
          socket.destroy();
        } catch {}
      }
      if (err) reject(err);
      else if (!audioBytes) reject(new Error('Edge TTS returned no audio'));
      else resolve(Buffer.concat(audioChunks));
    };

    const sendFrame = (opcode, data) => {
      if (!socket || socket.destroyed) return;
      socket.write(encodeFrame(opcode, Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'utf8')));
    };
    const sendText = (textData) => sendFrame(0x1, textData);

    const handleMessage = (opcode, payload) => {
      if (opcode === 0x1) {
        const message = payload.toString('utf8');
        if (message.includes('Path:turn.end')) {
          finish(null);
        }
        return;
      }
      if (opcode === 0x2) {
        if (payload.length < 2) return;
        const headerLen = payload.readUInt16BE(0);
        const start = 2 + headerLen;
        if (start > payload.length) return;
        const header = payload.subarray(2, start).toString('utf8');
        if (!/Path:audio\b/i.test(header)) return;
        const audio = payload.subarray(start);
        if (audio.length) {
          audioChunks.push(audio);
          audioBytes += audio.length;
          if (audioBytes > 5 * 1024 * 1024) finish(new Error('Edge TTS audio too large'));
        }
      }
    };

    const handleFrame = (fin, opcode, payload) => {
      if (opcode === 0x8) {
        const code = payload.length >= 2 ? payload.readUInt16BE(0) : 1006;
        finish(new Error(`Edge TTS closed early (code ${code})`));
        return;
      }
      if (opcode === 0x9) {
        sendFrame(0xa, payload);
        return;
      }
      if (opcode === 0xa) return;
      if (opcode === 0x0) {
        if (!frag) return;
        frag.chunks.push(payload);
        if (fin) {
          const full = Buffer.concat(frag.chunks);
          const op = frag.opcode;
          frag = null;
          handleMessage(op, full);
        }
        return;
      }
      if (!fin) {
        frag = { opcode, chunks: [payload] };
        return;
      }
      handleMessage(opcode, payload);
    };

    const onData = (chunk) => {
      frameBuf = frameBuf.length ? Buffer.concat([frameBuf, chunk]) : chunk;
      while (frameBuf.length >= 2) {
        const b0 = frameBuf[0];
        const b1 = frameBuf[1];
        const fin = Boolean(b0 & 0x80);
        const opcode = b0 & 0x0f;
        const masked = Boolean(b1 & 0x80);
        let len = b1 & 0x7f;
        let offset = 2;
        if (len === 126) {
          if (frameBuf.length < 4) return;
          len = frameBuf.readUInt16BE(2);
          offset = 4;
        } else if (len === 127) {
          if (frameBuf.length < 10) return;
          const big = frameBuf.readBigUInt64BE(2);
          if (big > 8n * 1024n * 1024n) {
            finish(new Error('Edge TTS frame too large'));
            return;
          }
          len = Number(big);
          offset = 10;
        }
        let maskKey = null;
        if (masked) {
          if (frameBuf.length < offset + 4) return;
          maskKey = frameBuf.subarray(offset, offset + 4);
          offset += 4;
        }
        if (frameBuf.length < offset + len) return;
        let payload = frameBuf.subarray(offset, offset + len);
        if (masked) {
          const unmasked = Buffer.allocUnsafe(len);
          for (let i = 0; i < len; i++) unmasked[i] = payload[i] ^ maskKey[i & 3];
          payload = unmasked;
        }
        frameBuf = frameBuf.subarray(offset + len);
        handleFrame(fin, opcode, payload);
        if (settled) return;
      }
    };

    req.on('upgrade', (res, upSocket, head) => {
      if (settled) {
        upSocket.destroy();
        return;
      }
      const expected = crypto
        .createHash('sha1')
        .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
        .digest('base64');
      if (res.headers['sec-websocket-accept'] && res.headers['sec-websocket-accept'] !== expected) {
        finish(new Error('Edge TTS handshake mismatch'));
        upSocket.destroy();
        return;
      }
      socket = upSocket;
      socket.setNoDelay(true);
      socket.on('data', onData);
      socket.on('error', (err) => finish(err));
      socket.on('close', () => finish(new Error('Edge TTS connection closed')));
      if (head && head.length) onData(head);

      const ts = dateToEdgeString();
      const config =
        `X-Timestamp:${ts}\r\n` +
        'Content-Type:application/json; charset=utf-8\r\n' +
        'Path:speech.config\r\n\r\n' +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
                outputFormat: OUTPUT_FORMAT,
              },
            },
          },
        }) +
        '\r\n';
      sendText(config);
      const requestId = crypto.randomBytes(16).toString('hex');
      const ssml =
        `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${lang}">` +
        `<voice name="${voice}"><prosody pitch="${pitch}" rate="${rate}" volume="${volume}">` +
        `${escapeXml(text)}</prosody></voice></speak>`;
      const ssmlMessage =
        `X-RequestId:${requestId}\r\n` +
        'Content-Type:application/ssml+xml\r\n' +
        `X-Timestamp:${ts}Z\r\n` +
        'Path:ssml\r\n\r\n' +
        ssml;
      sendText(ssmlMessage);
      timer = setTimeout(() => finish(new Error('Edge TTS timed out')), timeoutMs);
    });
    req.on('response', (res) => {
      res.resume();
      finish(new Error(`Edge TTS upgrade failed (HTTP ${res.statusCode})`));
    });
    req.on('error', (err) => finish(err));
    timer = setTimeout(() => finish(new Error('Edge TTS connect timed out')), timeoutMs);
    req.end();
  });
}

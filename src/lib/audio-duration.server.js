// Duração real do áudio, derivada dos bytes do arquivo no servidor.
// O campo durationSeconds enviado pelo cliente nunca é usado para liberar limites.

const u8 = (b, o) => (o >= 0 && o < b.length ? b[o] : 0);
const le32 = (b, o) => (u8(b, o) | (u8(b, o + 1) << 8) | (u8(b, o + 2) << 16) | (u8(b, o + 3) << 24)) >>> 0;
const be32 = (b, o) => ((u8(b, o) << 24) >>> 0) + (u8(b, o + 1) << 16) + (u8(b, o + 2) << 8) + u8(b, o + 3);
const be64 = (b, o) => be32(b, o) * 2 ** 32 + be32(b, o + 4);
const le64 = (b, o) => le32(b, o) + le32(b, o + 4) * 2 ** 32;

const text = (b, o, n) => {
  let s = "";
  for (let i = 0; i < n; i++) s += String.fromCharCode(u8(b, o + i));
  return s;
};

const find = (b, seq, from = 0, to = b.length) => {
  outer: for (let i = from; i + seq.length <= to && i + seq.length <= b.length; i++) {
    for (let j = 0; j < seq.length; j++) if (b[i + j] !== seq[j]) continue outer;
    return i;
  }
  return -1;
};

const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);

// WAV / RIFF: duração exata pelo byteRate do bloco fmt.
function wavDuration(b) {
  if (text(b, 0, 4) !== "RIFF" || text(b, 8, 4) !== "WAVE") return null;
  let o = 12;
  let byteRate = 0;
  while (o + 8 <= b.length) {
    const id = text(b, o, 4);
    const size = le32(b, o + 4);
    if (id === "fmt ") byteRate = le32(b, o + 16);
    if (id === "data") {
      const dataSize = size || b.length - (o + 8);
      return byteRate > 0 && dataSize > 0 ? dataSize / byteRate : null;
    }
    o += 8 + size + (size % 2);
  }
  return null;
}

const MP3_BITRATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const MP3_RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

// MP3 (Layer III): conta quadros quando há cabeçalho Xing/Info, senão usa o bitrate do primeiro quadro.
function mp3Duration(b) {
  let o = 0;
  if (text(b, 0, 3) === "ID3") o = 10 + (((u8(b, 6) & 0x7f) << 21) | ((u8(b, 7) & 0x7f) << 14) | ((u8(b, 8) & 0x7f) << 7) | (u8(b, 9) & 0x7f));
  let start = -1;
  for (let i = o; i + 4 < b.length && i < o + 65536; i++) {
    if (u8(b, i) === 0xff && (u8(b, i + 1) & 0xe0) === 0xe0) {
      start = i;
      break;
    }
  }
  if (start < 0) return null;
  const h1 = u8(b, start + 1);
  const h2 = u8(b, start + 2);
  const h3 = u8(b, start + 3);
  const version = (h1 >> 3) & 3; // 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5
  const layer = (h1 >> 1) & 3; // 1 = Layer III
  const bitrateIndex = (h2 >> 4) & 15;
  const rateIndex = (h2 >> 2) & 3;
  if (layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) return null;
  const bitrate = (version === 3 ? MP3_BITRATES[1] : MP3_BITRATES[2])[bitrateIndex] * 1000;
  const sampleRate = MP3_RATES[version][rateIndex];
  if (!bitrate || !sampleRate) return null;
  const samplesPerFrame = version === 3 ? 1152 : 576;
  const mono = ((h3 >> 6) & 3) === 3;
  const sideInfo = version === 3 ? (mono ? 17 : 32) : mono ? 9 : 17;
  const marker = text(b, start + 4 + sideInfo, 4);
  if (marker === "Xing" || marker === "Info") {
    const flags = be32(b, start + 4 + sideInfo + 4);
    if (flags & 1) {
      const frames = be32(b, start + 4 + sideInfo + 8);
      if (frames > 0) return (frames * samplesPerFrame) / sampleRate;
    }
  }
  return ((b.length - start) * 8) / bitrate;
}

// MP4 / M4A / MP4 de vídeo: duração do mvhd dentro do moov.
function mvhdDuration(b, from, to) {
  let o = from;
  while (o + 8 <= to) {
    const size = be32(b, o);
    if (size < 8) return null;
    if (text(b, o + 4, 4) === "mvhd") {
      if (u8(b, o + 8) === 1) {
        const timescale = be32(b, o + 20);
        const duration = be64(b, o + 24);
        return timescale > 0 ? duration / timescale : null;
      }
      const timescale = be32(b, o + 12);
      const duration = be32(b, o + 16);
      return timescale > 0 ? duration / timescale : null;
    }
    o += size;
  }
  return null;
}

function mp4Duration(b) {
  let o = 0;
  while (o + 8 <= b.length) {
    const size = be32(b, o);
    if (size < 8) return null;
    if (text(b, o + 4, 4) === "moov") return mvhdDuration(b, o + 8, o + size);
    o += size;
  }
  return null;
}

// OGG (Opus/Vorbis): granule position da última página.
function oggDuration(b) {
  let sampleRate = find(b, [0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64]) >= 0 ? 48000 : 0; // OpusHead
  let last = 0;
  let o = 0;
  while (o + 27 <= b.length) {
    if (text(b, o, 4) !== "OggS") {
      o++;
      continue;
    }
    const granule = le64(b, o + 6);
    const segments = u8(b, o + 26);
    let size = 27 + segments;
    for (let i = 0; i < segments; i++) size += u8(b, o + 27 + i);
    if (granule > 0) last = granule;
    if (!sampleRate) {
      const vorbis = find(b, [0x76, 0x6f, 0x72, 0x62, 0x69, 0x73]);
      if (vorbis > 0) sampleRate = le32(b, vorbis + 11);
    }
    o += Math.max(size, 27);
  }
  return last > 0 && sampleRate > 0 ? last / sampleRate : null;
}

// EBML: id ou tamanho de tamanho variável.
const vint = (b, o, keepMarker = false) => {
  const first = u8(b, o);
  if (!first) return null;
  let length = 1;
  while (length <= 8 && !(first & (0x80 >> (length - 1)))) length++;
  if (length > 8) return null;
  let value = keepMarker ? first : first & (0xff >> length);
  for (let i = 1; i < length; i++) value = value * 256 + u8(b, o + i);
  return { value, length };
};

const uint = (b, o, length) => {
  let v = 0;
  for (let i = 0; i < length; i++) v = v * 256 + u8(b, o + i);
  return v;
};

// WebM/Matroska (MediaRecorder): Duration do Info quando existe; senão o maior
// timecode de bloco, que é o limite inferior da duração real.
function webmDuration(b) {
  const durationAt = find(b, [0x44, 0x89], 0, Math.min(b.length, 8192));
  if (durationAt >= 0) {
    const size = vint(b, durationAt + 2);
    if (size && (size.value === 4 || size.value === 8)) {
      const dv = view(b);
      const at = durationAt + 2 + size.length;
      const ms = size.value === 4 ? dv.getFloat32(at) : dv.getFloat64(at);
      if (ms > 0) return ms / 1000;
    }
  }
  let max = 0;
  for (let i = 0; i + 8 < b.length; i++) {
    if (b[i] !== 0x1f || b[i + 1] !== 0x43 || b[i + 2] !== 0xb6 || b[i + 3] !== 0x75) continue;
    const size = vint(b, i + 4, true);
    if (!size) continue;
    const o = i + 4 + size.length;
    if (u8(b, o) !== 0xe7) continue; // Timecode do Cluster
    const len = vint(b, o + 1);
    if (!len) continue;
    max = Math.max(max, uint(b, o + 1, len.length));
  }
  return max > 0 ? max / 1000 : null;
}

// Segundos de áudio, ou null quando o formato não pôde ser lido.
export function probeAudioDuration(bytes, mimeType = "") {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b.length < 64) return null;
  if (text(b, 0, 4) === "RIFF") return wavDuration(b);
  if (text(b, 0, 4) === "OggS") return oggDuration(b);
  if (text(b, 4, 4) === "ftyp") return mp4Duration(b);
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return webmDuration(b);
  if (text(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return mp3Duration(b);
  if (String(mimeType || "").includes("webm")) return webmDuration(b);
  return null;
}
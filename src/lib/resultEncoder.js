// The score order is part of the link format. Keep older versions readable.
const legacyDimensions = [
  "energy", "social", "order", "courage", "dreamy", "cool", "foodie", "charisma",
];
export const resultDimensions = [...legacyDimensions, "curiosity", "adaptability"];

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const toB64 = (bytes) => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
};
const fromB64 = (value) => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(
    normalized + "=".repeat((4 - (normalized.length % 4)) % 4),
  );
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
};
export function createResultId(result) {
  const username = encoder.encode(String(result.username || "").slice(0, 32));
  const breedId = encoder.encode(String(result.breed?.id || ""));
  const version = resultDimensions.every(key => Number.isFinite(result.scores?.[key])) ? 3 : 2;
  const dimensions = version === 3 ? resultDimensions : legacyDimensions;
  const scores = dimensions.map((key) =>
    Math.max(0, Math.min(100, Math.round(result.scores?.[key] ?? 0))),
  );
  const day = Math.floor(
    new Date(result.completedAt || Date.now()).getTime() / 86400000,
  );
  const bytes = new Uint8Array(
    1 + 1 + username.length + 1 + breedId.length + scores.length + 1 + 4,
  );
  let i = 0;
  bytes[i++] = version;
  bytes[i++] = username.length;
  bytes.set(username, i);
  i += username.length;
  bytes[i++] = breedId.length;
  bytes.set(breedId, i);
  i += breedId.length;
  bytes.set(scores, i);
  i += scores.length;
  bytes[i++] = Math.max(0, Math.min(100, Math.round(result.match || 0)));
  bytes[i++] = (day >>> 24) & 255;
  bytes[i++] = (day >>> 16) & 255;
  bytes[i++] = (day >>> 8) & 255;
  bytes[i++] = day & 255;
  return toB64(bytes);
}
export function readResultId(id) {
  try {
    const bytes = fromB64(id);
    const version = bytes[0];
    if (version !== 2 && version !== 3) {
      // Backward compatibility with previously shared v1 JSON links.
      const legacy = JSON.parse(decoder.decode(bytes));
      if (legacy.v !== 1 || !legacy.username || !legacy.breed?.id) return null;
      return { ...legacy, resultId: id };
    }
    const dimensions = version === 3 ? resultDimensions : legacyDimensions;
    let i = 1;
    const nameLength = bytes[i++];
    const username = decoder.decode(bytes.slice(i, i + nameLength));
    i += nameLength;
    const breedLength = bytes[i++];
    const breedId = decoder.decode(bytes.slice(i, i + breedLength));
    i += breedLength;
    if (!username || !breedId || bytes.length !== i + dimensions.length + 5) return null;
    const values = bytes.slice(i, i + dimensions.length);
    i += dimensions.length;
    const match = bytes[i++];
    const day =
      (((bytes[i++] << 24) >>> 0) +
        (bytes[i++] << 16) +
        (bytes[i++] << 8) +
        bytes[i++]) >>>
      0;
    return {
      v: version,
      username,
      breed: { id: breedId },
      scores: Object.fromEntries(
        dimensions.map((key, index) => [key, values[index]]),
      ),
      match,
      completedAt: new Date(day * 86400000).toISOString(),
      resultId: id,
    };
  } catch {
    return null;
  }
}
export function makeShareUrl(id) {
  return `${window.location.origin}${window.location.pathname}#/result/${id}`;
}

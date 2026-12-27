// Hands a finished picture to the player. On a claude.ai page only the host may do that, and only for some visitors. Everywhere else a link does it.
const hosted = () => !!window.claude?.use, downloads = () => window.claude.use('downloads').catch(() => null);

/** Resolves to whether this player can get files at all. */
export const canSave = async () => !hosted() || !!(await downloads());

export async function savePicture(blob) {
  const filename = `komorebi-${Date.now()}.png`;
  if (hosted()) { const d = await downloads(); if (!d) throw new Error('no downloads here'); return d.save({ filename, data: blob }); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

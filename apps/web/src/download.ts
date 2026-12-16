interface HostDownloads { save(file: { filename: string; data: Blob }): Promise<unknown> }
interface Host { use(name: 'downloads'): Promise<HostDownloads | null> }

/** Speichert eine Datei. In einer eingebetteten Vorschau muss die umgebende Seite das übernehmen. */
export async function saveFile(filename: string, bytes: Uint8Array): Promise<void> {
  const data = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/vnd.sqlite3' });
  const host = (window as { claude?: Host }).claude;
  if (host) {
    const downloads = await Promise.race([host.use('downloads'), new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))]);
    if (!downloads) throw new Error('Diese Vorschau erlaubt keine Downloads.');
    await downloads.save({ filename, data });
    return;
  }
  const url = URL.createObjectURL(data);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

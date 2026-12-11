export type SaveLocation = {
  stream: FileSystemWritableFileStream;
  savedSize: () => Promise<number>; // the file's size on disk once writing is done
};

// Asks the user where to save a big file, so it can be written to disk bit by bit
// instead of being held in memory. Only Chrome and Edge support this; others get null.
export async function askSaveLocation(name: string): Promise<SaveLocation | null> {
  const picker = (window as any).showSaveFilePicker;
  if (!picker) return null;
  const handle = await picker({
    suggestedName: name,
    types: [{ description: 'MP4 video', accept: { 'video/mp4': ['.mp4'] } }],
  });
  return {
    stream: await handle.createWritable(),
    savedSize: async () => (await handle.getFile()).size,
  };
}

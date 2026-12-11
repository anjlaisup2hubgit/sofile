import { zip, type Zippable } from 'fflate';

// Packs files into one .zip file using the strongest compression.
export async function zipFiles(files: File[]): Promise<Blob> {
  const contents: Zippable = {};
  for (const file of files) {
    contents[uniqueName(contents, file.name)] = new Uint8Array(await file.arrayBuffer());
  }
  return new Promise((resolve, reject) =>
    zip(contents, { level: 9 }, (err, data) => (err ? reject(err) : resolve(new Blob([data as BlobPart], { type: 'application/zip' })))),
  );
}

// Two files with the same name would overwrite each other, so add (2), (3)...
function uniqueName(existing: Zippable, name: string): string {
  let candidate = name;
  for (let n = 2; candidate in existing; n++) candidate = `(${n}) ${name}`;
  return candidate;
}

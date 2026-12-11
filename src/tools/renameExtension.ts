// Swaps a file's extension, e.g. ("photo.png", "jpg") -> "photo.jpg".
export function renameExtension(name: string, extension: string): string {
  const base = name.includes('.') ? name.slice(0, name.lastIndexOf('.')) : name;
  return `${base}.${extension}`;
}

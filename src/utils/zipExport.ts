import JSZip from 'jszip';
import { GeneratedFile } from '../types/scraper';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadRepositoryZip(
  repoName: string,
  files: GeneratedFile[]
): Promise<{ zipName: string; totalBytes: number }> {
  const zip = new JSZip();
  const folderName = repoName.trim() || 'airbnb-scraper';
  const rootFolder = zip.folder(folderName);

  if (!rootFolder) {
    throw new Error('Could not initialize ZIP folder.');
  }

  for (const file of files) {
    rootFolder.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const zipName = `${folderName}.zip`;
  triggerDownload(blob, zipName);
  return { zipName, totalBytes: blob.size };
}

export function downloadSingleFile(file: GeneratedFile): void {
  const filename = file.path.split('/').pop() || file.path;
  const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, filename);
}

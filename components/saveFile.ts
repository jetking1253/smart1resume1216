type FilePickerHandle = {
  createWritable: () => Promise<{
    write: (data: Blob) => Promise<void>;
    close: () => Promise<void>;
  }>;
};

type FilePickerOptions = {
  suggestedName: string;
  types: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
};

type WindowWithFilePicker = Window & {
  showSaveFilePicker?: (options: FilePickerOptions) => Promise<FilePickerHandle>;
};

interface SaveGeneratedFileOptions {
  fileName: string;
  mimeType: string;
  extensions: string[];
  description: string;
  generateBlob: () => Promise<Blob>;
}

const fallbackDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const saveGeneratedFile = async ({
  fileName,
  mimeType,
  extensions,
  description,
  generateBlob,
}: SaveGeneratedFileOptions) => {
  const picker = (window as WindowWithFilePicker).showSaveFilePicker;

  if (picker) {
    try {
      const handle = await picker({
        suggestedName: fileName,
        types: [
          {
            description,
            accept: {
              [mimeType]: extensions,
            },
          },
        ],
      });
      const blob = await generateBlob();
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') throw error;
      // Async document generation can outlive transient browser activation.
      // Fall back to a normal download instead of dropping the user's click.
    }
  }

  fallbackDownload(await generateBlob(), fileName);
};

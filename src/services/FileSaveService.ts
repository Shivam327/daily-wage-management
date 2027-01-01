import { Directory, File } from "expo-file-system";

export type DeliverMode = "share" | "save";

// Copies a file into a folder the user picks (Android SAF / iOS Files). Returns the folder name, or null if they cancelled.
export const saveToDevice = async (srcUri: string, fileName: string, mimeType: string): Promise<string | null> => {
  let dir: Directory;
  try {
    dir = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (/cancel/i.test(String((error as Error)?.message ?? error))) return null;
    throw error;
  }
  const dest = dir.createFile(fileName, mimeType);
  await dest.write(await new File(srcUri).bytes());
  return dir.name;
};

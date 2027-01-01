import { Directory, File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { saveToDevice, type DeliverMode } from "./FileSaveService";

// Renders HTML to a PDF file inside `folder` (under the app document dir) and returns its uri.
export const htmlToPdfFile = async (html: string, folder: string, fileName: string): Promise<string> => {
  // base64 avoids moving the print cache file, which Expo Go denies read access to.
  const { base64 } = await Print.printToFileAsync({ html, base64: true });
  if (!base64) throw new Error("PDF engine returned no data.");
  const dir = new Directory(Paths.document, folder);
  dir.create({ intermediates: true, idempotent: true });
  const dest = new File(dir, fileName);
  dest.create({ overwrite: true });
  await dest.write(base64, { encoding: "base64" });
  return dest.uri;
};

export const sharePdf = async (uri: string, dialogTitle: string): Promise<void> => {
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Sharing is not available on this device.");
  }
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle, UTI: "com.adobe.pdf" });
};

// Shares or saves an existing PDF. Returns the folder name when saved, null otherwise (shared or save cancelled).
export const deliverPdf = async (uri: string, fileName: string, dialogTitle: string, mode: DeliverMode): Promise<string | null> => {
  if (mode === "share") {
    await sharePdf(uri, dialogTitle);
    return null;
  }
  return saveToDevice(uri, fileName, "application/pdf");
};

export const deletePdf = async (uri: string): Promise<void> => {
  const f = new File(uri);
  if (f.exists) f.delete();
};

export const PdfService = { htmlToPdfFile, sharePdf, deliverPdf, deletePdf };

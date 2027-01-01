const mockWrite = jest.fn(async () => {});
const mockCreateFile = jest.fn(() => ({ write: mockWrite }));
const mockPick = jest.fn();
jest.mock("expo-file-system", () => ({
  Directory: { pickDirectoryAsync: (...a: unknown[]) => mockPick(...a) },
  File: class {
    bytes = async () => new Uint8Array([1, 2, 3]);
  },
}));

import { saveToDevice } from "@/services/FileSaveService";

describe("saveToDevice", () => {
  beforeEach(() => jest.clearAllMocks());

  it("writes the source bytes into the picked folder with the given name and mime type", async () => {
    mockPick.mockResolvedValue({ name: "Documents", createFile: mockCreateFile });
    expect(await saveToDevice("file:///a.pdf", "Bill.pdf", "application/pdf")).toBe("Documents");
    expect(mockCreateFile).toHaveBeenCalledWith("Bill.pdf", "application/pdf");
    expect(mockWrite).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]));
  });

  it("returns null and writes nothing when the picker is cancelled; other errors propagate", async () => {
    mockPick.mockRejectedValue(new Error("User cancelled directory picking"));
    expect(await saveToDevice("file:///a.pdf", "Bill.pdf", "application/pdf")).toBeNull();
    expect(mockCreateFile).not.toHaveBeenCalled();
    mockPick.mockRejectedValue(new Error("disk full"));
    await expect(saveToDevice("file:///a.pdf", "Bill.pdf", "application/pdf")).rejects.toThrow("disk full");
  });
});

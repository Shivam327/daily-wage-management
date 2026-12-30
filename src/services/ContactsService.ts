import { Contact, ContactField, requestPermissionsAsync } from "expo-contacts";

export interface SimpleContact {
  id: string;
  name: string;
  phone: string;
}

/**
 * Normalizes a phone number for matching/deduplication.
 * Removes all non-digit characters, keeping only digits.
 * This is simpler than WhatsApp normalization - just for matching purposes.
 */
export function normalizePhoneForMatching(phone: string): string {
  if (!phone) return "";
  // Remove all non-digit characters
  return phone.replace(/\D/g, "");
}

/**
 * Fetches contacts from device with phone numbers.
 * Requests permission if needed.
 * @throws Error with message "PERMISSION_DENIED" if permission is denied
 */
export async function getPhoneContacts(): Promise<SimpleContact[]> {
  const { status } = await requestPermissionsAsync();

  if (status !== "granted") {
    throw new Error("PERMISSION_DENIED");
  }

  // One bulk call for just the fields we need (SDK 58 API; no per-contact round trips).
  const rows = await Contact.getAllDetails([
    ContactField.FULL_NAME,
    ContactField.PHONES,
  ]);

  // Map to SimpleContact; skip contacts without a name or a phone number.
  const contacts: SimpleContact[] = [];

  for (const row of rows) {
    const name = (row.fullName ?? "").trim();
    if (!name) continue;

    const phone = (row.phones?.[0]?.number ?? "").trim();
    if (!phone) continue;

    contacts.push({ id: row.id, name, phone });
  }

  return contacts;
}

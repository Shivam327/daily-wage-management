import * as Contacts from "expo-contacts";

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
  // Request permission
  const { status } = await Contacts.requestPermissionsAsync();

  if (status !== "granted") {
    throw new Error("PERMISSION_DENIED");
  }

  // Fetch contacts with name and phone numbers
  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers],
  });

  // Map to SimpleContact and filter out contacts without phones
  const contacts: SimpleContact[] = [];

  for (const contact of data) {
    // Extract name
    let name = "";
    if (contact.name) {
      name = contact.name.trim();
    } else if (contact.firstName || contact.lastName) {
      name = `${contact.firstName || ""} ${contact.lastName || ""}`.trim();
    }

    // Skip if no name
    if (!name) continue;

    // Extract first phone number
    if (contact.phoneNumbers && contact.phoneNumbers.length > 0) {
      const phone = contact.phoneNumbers[0].number || "";
      const normalizedPhone = phone.trim();

      // Skip if no phone
      if (!normalizedPhone) continue;

      contacts.push({
        id: contact.id || "",
        name,
        phone: normalizedPhone,
      });
    }
  }

  return contacts;
}

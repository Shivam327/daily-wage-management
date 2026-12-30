export const validateAmountIsPositive = (value: number): string | null => {
  if (Number.isNaN(value)) return "Amount must be a number";
  if (value <= 0) return "Amount must be greater than 0";
  return null;
};

export const validateRequiredName = (name: string): string | null => {
  if (!name || !name.trim()) return "Name is required";
  return null;
};

export const validatePhoneRequired = (phone: string): string | null => {
  if (!phone || !phone.trim()) return "Phone number is required";
  return null;
};

export const validatePhoneFormat = (phone: string): string | null => {
  if (!phone || !phone.trim()) return "Phone number is required";
  // Basic validation: non-empty, reasonable length (5-20 characters)
  const trimmed = phone.trim();
  if (trimmed.length < 5) return "Phone number is too short";
  if (trimmed.length > 20) return "Phone number is too long";
  return null;
};
export const validateRequiredField = (value: string, fieldName: string): string | null => {
  if (!value.trim()) {
    return `${fieldName} is required`;
  }
  return null;
};
export const validateDateFormat = (value: string): string | null => {
  const trimmedValue = value.trim();
  if (!trimmedValue) {
    return "Date is required";
  }
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(trimmedValue)) {
    return "Date must be in YYYY-MM-DD format.";
  }
  const parsedDate = new Date(trimmedValue);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Date is invalid.";
  }
  const normalizedDate = parsedDate.toISOString().slice(0, 10);
  if (normalizedDate !== trimmedValue) {
    return "Date is invalid.";
  }
  return null;
};

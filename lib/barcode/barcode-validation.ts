import type {
  BarcodeValidationResult,
  SupportedBarcodeFormat,
} from "./barcode.types";

/**
 * Computes the GS1 Mod-10 check digit for EAN-13, EAN-8, or UPC-A payloads.
 */
export function computeGs1CheckDigit(
  digitsWithoutCheck: string,
  oddWeightFromRight = true
): number {
  let sum = 0;
  const len = digitsWithoutCheck.length;
  for (let i = 0; i < len; i++) {
    const digit = Number(digitsWithoutCheck[len - 1 - i]);
    const isWeightedThree = oddWeightFromRight ? i % 2 === 0 : i % 2 === 1;
    sum += digit * (isWeightedThree ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

export function validateBarcodeValue(
  rawValue: string,
  format: SupportedBarcodeFormat = "CODE128"
): BarcodeValidationResult {
  // Preserve leading zeros; only strip surrounding whitespace.
  const value = rawValue.trim();

  if (!value) {
    return {
      valid: false,
      normalized: "",
      format,
      error: "Barcode value cannot be empty.",
    };
  }

  switch (format) {
    case "EAN13": {
      if (!/^\d{12,13}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          format,
          error: "EAN-13 requires 12 or 13 digits.",
        };
      }
      const body = value.slice(0, 12);
      const expectedCheck = computeGs1CheckDigit(body, true);
      if (value.length === 12) {
        return {
          valid: true,
          normalized: `${body}${expectedCheck}`,
          format,
        };
      }
      const actualCheck = Number(value[12]);
      if (actualCheck !== expectedCheck) {
        return {
          valid: false,
          normalized: value,
          format,
          error: `Invalid EAN-13 check digit (expected ${expectedCheck}, got ${actualCheck}).`,
        };
      }
      return { valid: true, normalized: value, format };
    }

    case "EAN8": {
      if (!/^\d{7,8}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          format,
          error: "EAN-8 requires 7 or 8 digits.",
        };
      }
      const body = value.slice(0, 7);
      const expectedCheck = computeGs1CheckDigit(body, true);
      if (value.length === 7) {
        return {
          valid: true,
          normalized: `${body}${expectedCheck}`,
          format,
        };
      }
      const actualCheck = Number(value[7]);
      if (actualCheck !== expectedCheck) {
        return {
          valid: false,
          normalized: value,
          format,
          error: `Invalid EAN-8 check digit (expected ${expectedCheck}, got ${actualCheck}).`,
        };
      }
      return { valid: true, normalized: value, format };
    }

    case "UPCA": {
      if (!/^\d{11,12}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          format,
          error: "UPC-A requires 11 or 12 digits.",
        };
      }
      const body = value.slice(0, 11);
      const expectedCheck = computeGs1CheckDigit(body, true);
      if (value.length === 11) {
        return {
          valid: true,
          normalized: `${body}${expectedCheck}`,
          format,
        };
      }
      const actualCheck = Number(value[11]);
      if (actualCheck !== expectedCheck) {
        return {
          valid: false,
          normalized: value,
          format,
          error: `Invalid UPC-A check digit (expected ${expectedCheck}, got ${actualCheck}).`,
        };
      }
      return { valid: true, normalized: value, format };
    }

    case "CODE39": {
      const upper = value.toUpperCase();
      if (!/^[0-9A-Z\-. $/+%]{1,48}$/.test(upper)) {
        return {
          valid: false,
          normalized: upper,
          format,
          error:
            "CODE39 supports 0-9, A-Z, space, and - . $ / + % (max 48 chars).",
        };
      }
      return { valid: true, normalized: upper, format };
    }

    case "CODE128":
    default: {
      if (!/^[\x20-\x7E]{1,80}$/.test(value)) {
        return {
          valid: false,
          normalized: value,
          format: "CODE128",
          error: "CODE128 supports 1-80 printable ASCII characters.",
        };
      }
      return { valid: true, normalized: value, format: "CODE128" };
    }
  }
}

/**
 * Generates a simple, compact numeric barcode (default 6 digits, even-length
 * for high-density CODE128-C encoding) that avoids colliding with existing codes.
 */
export function generateShortBarcodeNumber(
  existingCodes?: Iterable<string>,
  digits = 6
): string {
  const safeDigits = Math.max(4, Math.min(10, Math.floor(digits)));
  const min = 10 ** (safeDigits - 1);
  const max = 10 ** safeDigits - 1;
  const existing = existingCodes ? new Set(existingCodes) : null;

  for (let attempt = 0; attempt < 50; attempt++) {
    const candidate = String(
      Math.floor(min + Math.random() * (max - min + 1))
    );
    if (!existing || !existing.has(candidate)) {
      return candidate;
    }
  }

  return String(Date.now()).slice(-safeDigits).padStart(safeDigits, "1");
}

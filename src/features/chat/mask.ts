/**
 * Masks card and account numbers in a chat message before it is sent, keeping the last
 * four digits so support can still tell which one is meant. Returns what was hidden so
 * the panel can say so.
 */
export function maskSensitive(text: string): { text: string; masked: boolean } {
  let masked = false;
  const hide = (digits: string) => {
    masked = true;
    return `•••• ${digits.slice(-4)}`;
  };

  // IBANs: two letters, two check digits, then 10 to 30 letters or digits, optionally grouped.
  let out = text.replace(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]){10,30}\b/g, (match) => {
    const compact = match.replace(/[ -]/g, "");
    masked = true;
    return `${compact.slice(0, 2)}•• •••• ${compact.slice(-4)}`;
  });

  // Card numbers and long account numbers: 8 to 19 digits, optionally grouped by spaces or dashes.
  // Digits next to a decimal point or thousands separator are an amount, not a number to hide.
  out = out.replace(/(?<![\d.,])\d(?:[ -]?\d){7,18}(?![\d.,])/g, (match) => hide(match.replace(/[ -]/g, "")));

  return { text: out, masked };
}

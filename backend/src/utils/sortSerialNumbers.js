/**
 * Sorts serial numbers naturally.
 * Handles pure numeric ("1","2","10"), pure alpha ("A","B","C"),
 * and mixed alphanumeric values sensibly.
 */
export function sortSerialNumbers(serials = []) {
  return [...serials].sort((a, b) =>
    String(a).localeCompare(String(b), undefined, {
      numeric: true,
      sensitivity: "base",
    })
  );
}

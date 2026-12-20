/**
 * Safely parses a DateOnly string ("YYYY-MM-DD") into a local Date object 
 * at 00:00:00 local time, preventing UTC midnight negative timezone shifts.
 */
export const parseLocalDate = (dateStr: string | null | undefined): Date | null => {
  if (!dateStr) return null;

  // Handle potential ISO string formats by stripping time if present
  const dateOnlyStr = dateStr.split('T')[0];
  const parts = dateOnlyStr.split('-');

  if (parts.length !== 3) {
    return new Date(dateStr);
  }

  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed in JS
  const day = parseInt(parts[2], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    return new Date(dateStr);
  }

  return new Date(year, month, day);
};
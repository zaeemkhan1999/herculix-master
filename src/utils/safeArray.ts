// Safe array utility to prevent map errors
export const safeMap = <T, U>(array: T[] | undefined | null, mapper: (item: T, index: number) => U): U[] => {
  if (!Array.isArray(array)) {
    console.warn('safeMap: received non-array:', typeof array);
    return [];
  }
  return array.map(mapper);
};

export const safeLength = (array: any[] | undefined | null): number => {
  if (!Array.isArray(array)) {
    return 0;
  }
  return array.length;
};

export const isValidArray = (array: any): array is any[] => {
  return Array.isArray(array) && array.length > 0;
};
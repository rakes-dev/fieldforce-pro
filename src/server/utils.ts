const toCamelCase = (value: string) => value.replace(/_([a-z])/g, (_, match) => match.toUpperCase());

export const formatRow = (row: any) => {
  if (!row || typeof row !== 'object') return row;
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [toCamelCase(key), value])
  );
};
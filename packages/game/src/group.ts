export function groupBy<T, K>(items: readonly T[], key: (item: T) => K): Map<K, T[]> {
  const result = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    const group = result.get(k);
    if (group) group.push(item);
    else result.set(k, [item]);
  }
  return result;
}

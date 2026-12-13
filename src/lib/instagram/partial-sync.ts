/** Omit unavailable values from updates so partial API responses preserve known metrics. */
export function onlyAvailableMetricUpdates<T extends Record<string, unknown>>(values: T): Partial<T> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null && value !== undefined)) as Partial<T>;
}

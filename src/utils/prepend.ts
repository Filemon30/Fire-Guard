export function prepend<T>(items: T[], item: T, limit = 80) {
  return [item, ...items].slice(0, limit);
}

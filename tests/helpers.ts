export function assertDefined<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected value to be defined');
  return value;
}

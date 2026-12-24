/** Sens du dernier glissement entre deux pages : la suivante entre par le bon côté. */
let pending = 0;

export function leaveTowards(direction: number): void {
  pending = direction;
}

export function takeDirection(): number {
  const direction = pending;
  pending = 0;
  return direction;
}

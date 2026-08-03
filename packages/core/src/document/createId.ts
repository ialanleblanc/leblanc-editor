/** Generador de ids cortos, únicos dentro de un mismo documento. */
export function createIdGenerator(): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return counter.toString(36);
  };
}

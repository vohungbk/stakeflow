export interface BlockWindow {
  fromBlock: bigint;
  toBlock: bigint;
}

/**
 * Splits an inclusive range into consecutive windows of at most `size` blocks, without gaps or
 * overlaps. A provider limit on log queries applies to each window.
 */
export function blockWindows(fromBlock: bigint, toBlock: bigint, size: bigint): BlockWindow[] {
  const windows: BlockWindow[] = [];
  for (let start = fromBlock; start <= toBlock; start += size) {
    const end = start + size - 1n;
    windows.push({ fromBlock: start, toBlock: end < toBlock ? end : toBlock });
  }
  return windows;
}

/**
 * Runs `read` for every window with at most `concurrency` running at once. The results keep the
 * window order. After a failure no further window is started.
 */
export async function readWindows<T>(
  windows: readonly BlockWindow[],
  concurrency: number,
  read: (window: BlockWindow) => Promise<T>,
): Promise<T[]> {
  const results = new Array<T>(windows.length);
  let next = 0;
  let failed = false;

  const worker = async (): Promise<void> => {
    while (!failed && next < windows.length) {
      const index = next++;
      try {
        results[index] = await read(windows[index]!);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, windows.length) }, worker));
  return results;
}

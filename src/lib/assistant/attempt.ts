/**
 * Runs a task and returns its result or its error, never throws. Screens use this instead of try/catch/finally
 * so the React Compiler can compile them (it skips components that contain try...finally).
 */
export type Attempt<T> = { ok: true; value: T } | { ok: false; error: unknown };

export async function attempt<T>(task: () => Promise<T>): Promise<Attempt<T>> {
  try {
    return { ok: true, value: await task() };
  } catch (error) {
    return { ok: false, error };
  }
}

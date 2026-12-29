type Write = () => Promise<boolean>;

/**
 * Orders background saves. A new visitor's session is created by their first successful write,
 * so until one succeeds every write waits its turn. After that, only writes with the same key
 * wait for each other. Each write reports whether it succeeded and must not throw.
 */
export function createWriteQueue(hasSession: boolean) {
  let confirmed = hasSession;
  let line: Promise<unknown> = Promise.resolve();
  const lastByKey = new Map<string, Promise<unknown>>();

  return function enqueue(key: string, write: Write): Promise<void> {
    const before = confirmed ? lastByKey.get(key) : line;
    const done = Promise.resolve(before).then(async () => {
      if (await write()) confirmed = true;
    });
    if (!confirmed) line = done;
    lastByKey.set(key, done);
    return done;
  };
}

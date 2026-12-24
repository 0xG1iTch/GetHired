// Browser only. A logical request owns exactly one retry loop. An online event
// only wakes that loop. It never dispatches another copy itself.
export function delay(ms:number, signal:AbortSignal) {
  return new Promise<void>((resolve,reject) => {
    signal.throwIfAborted();
    const finish = () => {
      clearTimeout(timer);
      window.removeEventListener("online",finish);
      signal.removeEventListener("abort",finish);
      if (signal.aborted) reject(signal.reason);
      else resolve();
    };
    const timer = window.setTimeout(finish,ms);
    window.addEventListener("online",finish,{once:true});
    signal.addEventListener("abort",finish,{once:true});
  });
}

// AbortSignal.any is missing before Safari 17.4, Chrome 116 and Firefox 124. Without this, every save and chat message fails there.
export function anySignal(signals:AbortSignal[]):AbortSignal {
  if (typeof AbortSignal.any === "function") return AbortSignal.any(signals);
  const both = new AbortController();
  for (const s of signals) {
    if (s.aborted) { both.abort(s.reason); break; }
    s.addEventListener("abort",()=>both.abort(s.reason),{once:true,signal:both.signal});
  }
  return both.signal;
}

type Options = {
  online: () => boolean;
  reachable: (signal: AbortSignal) => Promise<boolean>;
  pause: typeof delay;
  waiting: (delta:number) => void;
  warn: (message:string) => void;
};

export async function deliver(request:Request, send:typeof fetch, options:Options) {
  const signal = request.signal;
  let wait = !options.online(), counted = false, backoff = 1000, failures = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      if (wait) {
        if (!counted) { options.waiting(1); counted = true; }
        await options.pause(backoff,signal);
        backoff = Math.min(30000,backoff*2);
        signal.throwIfAborted();
        if (!await options.reachable(signal)) continue;
        signal.throwIfAborted();
      }
      try {
        const response = await send(request.clone());
        if (response.headers.get("x-delivery") === "already-started") {
          options.warn("The server received that request. Check the result before trying again.");
        } else if (response.status === 401) {
          options.warn("Your session changed. Sign in again before continuing.");
        } else if (response.headers.get("x-delivery") === "not-started" && ++failures <= 3) {
          wait = true;
          continue;
        }
        return response;
      } catch (err) {
        signal.throwIfAborted();
        if (!(err instanceof TypeError)) throw err;
        // A permanent browser/CORS error must not spin when the app is reachable.
        if (options.online() && await options.reachable(signal) && ++failures > 3) throw err;
        wait = true;
      }
    }
  } finally { if (counted) options.waiting(-1); }
}

export function protectedFetch(owner:string, raw:typeof fetch, lifetime:AbortSignal, options:Options):typeof fetch {
  return async (input,init) => {
    const url = new URL(input instanceof Request ? input.url : String(input),location.href);
    if (url.origin !== location.origin) return raw(input,init);
    const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const read = method === "GET" && (headers.has("rsc") || url.pathname === "/api/next-steps");
    const post = method === "POST" && (headers.has("next-action") || url.pathname === "/api/chat");
    // OAuth codes, uploads outside Next, auth, analytics and third-party fetches stay untouched.
    if (!post && !read) return raw(input,init);
    if (post) {
      headers.set("x-gethired-operation",crypto.randomUUID());
      headers.set("x-gethired-owner",owner);
    }
    const request = new Request(input,{...init,headers});
    const signal = anySignal([request.signal,lifetime,AbortSignal.timeout(30*60*1000)]);
    return deliver(new Request(request,{signal}),raw,options);
  };
}

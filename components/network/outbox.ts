import { PendingSave, lifetime } from "@/lib/delivery";
import { delay } from "./transport";

const storeName = "saves";
function access<T>(run:(store:IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve,reject) => {
    const opening = indexedDB.open("gethired-career",1);
    opening.onupgradeneeded = () => opening.result.createObjectStore(storeName,{keyPath:"id"});
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const tx = db.transaction(storeName,"readwrite");
      const request = run(tx.objectStore(storeName));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}

export const disk = {
  put: (item:PendingSave) => access(store => store.put(item)),
  remove: (id:string) => access(store => store.delete(id)),
  all: () => access<unknown[]>(store => store.getAll()),
};

export type Result = {message:string; tell?:boolean};
type Hooks = {
  send:(item:PendingSave,signal:AbortSignal) => Promise<Response>;
  pause:typeof delay;
  count:(pending:number) => void;
  warn:(message:string) => void;
  changed:() => void;
};

// Serialize writes per account, including restored items. Server-side receipts
// protect against two tabs restoring the same item or losing a successful reply.
export class Outbox {
  private pending = new Map<string,PendingSave>();
  private callbacks = new Map<string,(r:Result) => void>();
  private draining = false;
  private init:Promise<void>;
  private persistent = true;
  constructor(private owner:string, private signal:AbortSignal, private hooks:Hooks, private storage = disk) {
    this.init=this.restore();
  }
  private memoryOnly() {
    this.persistent=false;
    this.hooks.warn("Storage is unavailable. Keep this tab open until your changes sync.");
  }
  private async restore() {
    try {
      for (const raw of await this.storage.all()) {
        const item=PendingSave.safeParse(raw).data;
        if (!item) continue;
        if (Date.now()-item.created >= lifetime) {
          await this.storage.remove(item.id);
          if (item.owner === this.owner) this.hooks.warn("An offline change expired. Review your applications and goal.");
        } else if (item.owner === this.owner) this.pending.set(item.id,item);
      }
    } catch { this.memoryOnly(); }
    this.start();
  }
  async save(item:PendingSave):Promise<Result> {
    await this.init;
    if (this.signal.aborted || item.owner !== this.owner) return {message:"Sign in again to save."};
    if (this.persistent) try { await this.storage.put(item); } catch { this.memoryOnly(); }
    return new Promise(resolve => {
      this.callbacks.set(item.id,resolve);
      this.pending.set(item.id,item);
      this.start();
    });
  }
  private start() {
    if (this.signal.aborted) return;
    this.hooks.count(this.pending.size);
    if (this.draining || !this.pending.size) return;
    this.draining=true;
    const run=()=>this.flush();
    const result=typeof navigator !== "undefined" && navigator.locks
      ? navigator.locks.request("career-"+this.owner,{signal:this.signal},run) : run();
    void result.then(() => {
      this.draining=false;
      // A save can arrive after flush finishes, before the browser releases its lock.
      if (this.pending.size) this.start();
    }, () => {
      this.draining=false;
      if (!this.signal.aborted) this.hooks.warn("Couldn’t sync. Reopen GetHired to retry pending changes.");
    });
  }
  private async flush() {
    while (this.pending.size && !this.signal.aborted) {
      const item = [...this.pending.values()].sort((a,b)=>a.created-b.created)[0];
      let wait=1000;
      let result:Result = {message:"Change expired. Check your saved details."};
      while (Date.now()-item.created < lifetime) {
        this.signal.throwIfAborted();
        try {
          const res = await this.hooks.send(item,this.signal);
          if (res.ok) {
            const data = await res.json();
            if (data.saved !== true) throw new Error("No receipt");
            result={message:"Saved",tell:!!data.tell};
            break;
          }
          if (res.status === 401 || res.status === 403) {
            this.hooks.warn("Sign back into the same account to sync pending changes.");
            await this.hooks.pause(30000,this.signal);
            continue;
          }
          if (res.status < 500 && ![408,429].includes(res.status)) {
            result={message:"Couldn’t save. Review the details and try again."};
            break;
          }
        } catch { this.signal.throwIfAborted(); }
        await this.hooks.pause(wait,this.signal);
        wait=Math.min(30000,wait*2);
      }
      if (this.persistent) try { await this.storage.remove(item.id); } catch { this.memoryOnly(); }
      this.pending.delete(item.id);
      this.callbacks.get(item.id)?.(result);
      this.callbacks.delete(item.id);
      if (result.message !== "Saved") this.hooks.warn(result.message);
      else this.hooks.changed();
      this.hooks.count(this.pending.size);
    }
  }
}

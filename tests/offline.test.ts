import { afterEach, expect, test, vi } from "vitest";
import { deliver, protectedFetch, delay } from "@/components/network/transport";
import { Outbox } from "@/components/network/outbox";
import { pendingSave, type PendingSave } from "@/lib/delivery";

const origin="https://gethired.test", owner="12345678-1234-4123-8123-000000000001";
const options=()=>({online:()=>true,reachable:vi.fn(async()=>true),pause:vi.fn(async()=>{}),waiting:vi.fn(),warn:vi.fn()});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

test("two reconnect events and an expiring timer release one pending read",async()=>{
  vi.useFakeTimers();
  const events = Object.assign(new EventTarget(),{setTimeout});
  vi.stubGlobal("window",events);
  const send=vi.fn(async()=>Response.json({ok:true}));
  const run=deliver(new Request(origin+"/api/next-steps"),send,{...options(),online:()=>false,pause:delay});
  expect(send).not.toHaveBeenCalled();
  events.dispatchEvent(new Event("online"));
  events.dispatchEvent(new Event("online"));
  await vi.advanceTimersByTimeAsync(5000);
  expect((await run).ok).toBe(true);
  expect(send).toHaveBeenCalledTimes(1);
});

test.each([["/api/chat",{}],["/agent",{"next-action":"example"}]] as const)("lost POST response for %s keeps one operation ID",async(path,headers)=>{
  vi.stubGlobal("location",new URL(origin));
  const opts=options(), keys=new Set<string>(), attempts:string[]=[];
  const send:typeof fetch=async input=>{
    const req=input as Request;
    expect(await req.text()).toBe("payload");
    expect(req.headers.get("x-gethired-owner")).toBe(owner);
    const key=req.headers.get("x-gethired-operation")!;
    attempts.push(key);
    if (keys.has(key)) return new Response(null,{status:409,headers:{"x-delivery":"already-started"}});
    keys.add(key);
    throw new TypeError("reply lost");
  };
  const wrapped=protectedFetch(owner,send,new AbortController().signal,opts);
  const result=await wrapped(origin+path,{method:"POST",headers,body:"payload"});
  expect(result.status).toBe(409);
  expect(attempts).toHaveLength(2);
  expect(keys.size).toBe(1);
  expect(opts.warn).toHaveBeenCalledOnce();
});

test("server rejection, external calls and one-use OAuth codes do not replay",async()=>{
  vi.stubGlobal("location",new URL(origin));
  const send=vi.fn(async()=>new Response(null,{status:422}));
  const fetcher=protectedFetch(owner,send,new AbortController().signal,options());
  await fetcher(origin+"/agent",{method:"POST",headers:{"next-action":"save"}});
  await fetcher(origin+"/api/connect/42/live",{method:"POST"});
  await fetcher("https://external.test/api/chat",{method:"POST"});
  expect(send).toHaveBeenCalledTimes(3);
  expect((send.mock.calls as unknown[][])[1][0]).toBe(origin+"/api/connect/42/live");
});
test("cancelling during a network outage never dispatches on return",async()=>{
  const controller=new AbortController(), send=vi.fn();
  const opts={...options(),online:()=>false,pause:async()=>controller.abort()};
  await expect(deliver(new Request(origin,{signal:controller.signal}),send,opts)).rejects.toMatchObject({name:"AbortError"});
  expect(send).not.toHaveBeenCalled();
  expect(opts.waiting.mock.calls).toEqual([[1],[-1]]);
});
function save(skill="docker"){
  const form=new FormData();
  form.set("skill",skill);form.set("secret","excluded");
  return pendingSave(owner,form);
}
function setup(items:PendingSave[]=[]) {
  const records = new Map(items.map(item=>[item.id,item]));
  const storage={all:async()=>[...records.values()],put:async(item:PendingSave)=>{records.set(item.id,item);return item.id;},
    remove:async(id:string)=>{records.delete(id);return undefined;}};
  const hooks={send:vi.fn(async(item:PendingSave)=>Response.json({saved:!!item.id})),pause:vi.fn(async()=>{}),
    count:vi.fn(),warn:vi.fn(),changed:vi.fn()};
  return {hooks,storage,records};
}
test("restored items are scoped to their account and expiration; only structured fields survive",async()=>{
  const own=save(), other={...save(),owner:crypto.randomUUID()}, expired={...save(),created:0};
  const {hooks,storage,records}=setup([own,other,expired]);
  new Outbox(owner,new AbortController().signal,hooks,storage);
  await vi.waitFor(()=>expect(hooks.changed).toHaveBeenCalledOnce());
  expect(hooks.send).toHaveBeenCalledOnce();
  expect(hooks.send.mock.calls[0][0]).toEqual(own);
  expect(JSON.stringify(own)).not.toContain("excluded");
  expect([...records.values()]).toEqual([other]);
});
test("pending career changes retry in order, without a new ID after a lost reply",async()=>{
  const {hooks,storage,records}=setup();
  hooks.send.mockRejectedValueOnce(new TypeError("offline")).mockResolvedValueOnce(new Response(null,{status:503}));
  const queue=new Outbox(owner,new AbortController().signal,hooks,storage);
  const a=save(),b=save("sql");
  expect(await Promise.all([queue.save(a),queue.save(b)])).toEqual([{message:"Saved",tell:false},{message:"Saved",tell:false}]);
  expect(hooks.send.mock.calls.map(([item])=>item.id)).toEqual([a.id,a.id,a.id,b.id]);
  expect(records.size).toBe(0);
});


test("a new save during lock release starts a fresh drain",async()=>{
  const {hooks,storage}=setup();
  let release!:()=>void;
  const held=new Promise<void>(resolve=>{release=resolve;});
  const request=vi.fn(async(_key:string,_options:unknown,run:()=>Promise<void>)=>{
    await run();
    await held;
  });
  vi.stubGlobal("navigator",{locks:{request}});
  const queue=new Outbox(owner,new AbortController().signal,hooks,storage);
  await queue.save(save());
  const second=queue.save(save("rust"));
  await vi.waitFor(()=>expect(hooks.count).toHaveBeenLastCalledWith(1));
  release();
  await expect(second).resolves.toMatchObject({message:"Saved"});
  expect(request).toHaveBeenCalledTimes(2);
  expect(hooks.send).toHaveBeenCalledTimes(2);
});

// Disposable fictional user on the local stack only. Start Next on 127.0.0.1:3278.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { parseServerEnv } from "../lib/env.ts";
const env = parseServerEnv(Object.assign({}, ...[".env.local",".env.development.local"].map(f => parseEnv(readFileSync(f,"utf8")))));
assert(["http://127.0.0.1:54321","http://localhost:54321"].includes(env.SUPABASE_URL));
const admin = createClient(env.SUPABASE_URL,env.SUPABASE_SECRET_KEY);
const email = "career-" + crypto.randomUUID() + "@example.com";
const password = crypto.randomUUID();
const {data,error} = await admin.auth.admin.createUser({email,password,email_confirm:true});
assert.ifError(error);
try {
  let cookie;
  async function login() {
    const jar = new Map();
    const client = createServerClient(env.SUPABASE_URL,env.SUPABASE_PUBLISHABLE_KEY,{
      cookies:{getAll:()=>[],setAll:values=>values.forEach(v=>jar.set(v.name,v.value))},
    });
    const link = await admin.auth.admin.generateLink({type:"magiclink",email});
    assert.ifError(link.error);
    assert.ifError((await client.auth.verifyOtp({type:"email",token_hash:link.data.properties.hashed_token})).error);
    cookie = [...jar].map(([k,v])=>k+"="+v).join("; ");
  }
  const origin = new URL(env.APP_URL).origin;
  async function request(body, route="career", expected=200, from=origin) {
    const res = await fetch("http://127.0.0.1:3278/api/"+route,{
      method:body?"POST":"GET", headers:{"Content-Type":"application/json",origin:from,cookie},
      body:JSON.stringify(body),redirect:"error",
    });
    assert.equal(res.status,expected,route+" returned "+res.status);
    return route==="chat"?res.text():res.json();
  }
  await login();
  await request({action:"goal",goal:null},"career",403,"https://example.com");
  const goal = {skill:"sql",targetDay:"2027-01-10"};
  await request({action:"goal",goal});
  await login();
  const career = await request();
  assert.deepEqual(career.goal,goal);
  assert.equal(career.plan[0].skill,"sql");
  const user_id = data.user.id;
  const project = await admin.from("projects").insert({user_id,source:"manual",name:"Fictional API"}).select("id").single();
  assert.ifError(project.error);
  const skills = await admin.from("evidence").insert(["http","sql"].map(skill => ({
    user_id,project_id:project.data.id,skill,claim:"Fictional example",source_ref:"student-reported",status:"confirmed",
  })));
  assert.ifError(skills.error);
  const confirmed = await request();
  assert(confirmed.goalMet && confirmed.plan.every(s=>s.skill!=="sql"));
  assert.ifError((await admin.from("evidence").update({status:"rejected"}).eq("user_id",user_id).eq("skill","http")).error);
  const rejected = await request();
  assert.notDeepEqual(confirmed.recommendations.map(r=>[r.jobId,r.fit]),rejected.recommendations.map(r=>[r.jobId,r.fit]));
  assert.ifError((await admin.from("evidence").update({status:"rejected"}).eq("user_id",user_id)).error);
  const experience = await admin.from("experiences").insert({user_id,company_id:"atlas-labs",field:"backend",
    year:2026,kind:"work",started_work:true,outcome:"started",role_title:"Fictional internship",engagement:"internship"}).select("id").single();
  assert.ifError(experience.error);
  for (const enabled of [true,false]) {
    await request({action:"consent",experienceId:experience.data.id,enabled});
    const result = await admin.from("experiences").select("aggregate_consent").eq("id",experience.data.id).single();
    assert.equal(result.data.aggregate_consent,enabled);
  }
  const jobId = career.recommendations[0].jobId;
  await request({action:"track",decision:{jobId,stage:"interview",followUp:"2020-01-01"}});
  await request({action:"acknowledge",jobIds:[jobId]});
  const updated = await request();
  assert(updated.applications[0].due && updated.practice.jobId === jobId);
  assert(!updated.recommendations.some(r=>r.jobId===jobId));
  const ask = text => request({guided:true,messages:[{id:"1",role:"user",parts:[{type:"text",text}]}]},"chat");
  assert.match(await ask("show my applications"),/Due 2020-01-01/);
  assert.match(await ask("my learning plan"),/Week 1 · sql/);
  assert.match(await ask("find jobs"),/Follow-ups due/);
  await request({action:"forget",jobId});
  await request({action:"goal",goal:null});
  assert.equal((await request()).applications.length,0);
  console.log("Passed local session, origin, memory, consent, evidence re-ranking, plan, reminders, interview, discovery and removal checks.");
} finally {
  assert.ifError((await admin.auth.admin.deleteUser(data.user.id)).error);
}

import {afterEach,expect,test,vi} from "vitest";
import {normalizeIntraOffer,readIntraOffers} from "@/sources/offer-access";
import {SourcePolicy} from "@/lib/contracts";
import catalogue from "@/fixtures/jobs.json";

const policy=SourcePolicy.parse({...catalogue.sources[0],scope:"42",id:"intra-offers",isFictional:false,retentionDays:1});
const companies=new Map([[42,"fictional-labs"]]);
const offer={id:123,company_id:42,title:"Backend Developer",contract_type:"stage",valid_at:"2020-01-01T00:00:00Z",invalid_at:"2099-01-01T00:00:00Z",
  email:"private@example.org",full_address:"private",big_description:"Python and SQL. Private details."};
afterEach(()=>vi.unstubAllGlobals());
test("42 sync accepts active mapped roles without addresses, descriptions, tokens or invented locations",async()=>{
  const fetcher=vi.fn().mockResolvedValue(Response.json([offer,offer,{...offer,id:9,invalid_at:offer.valid_at}]));
  vi.stubGlobal("fetch",fetcher);
  const data=await readIntraOffers("fictional-token",policy,companies);
  expect(data.ids).toEqual(["123"]);
  expect(data.jobs).toHaveLength(1);
  expect(data.jobs[0]).toMatchObject({engagement:"internship",country:null,sourceId:"intra-offers",requiredSkills:expect.arrayContaining(["python","sql"])});
  expect(JSON.stringify(data)).not.toMatch(/private|fictional-token/i);
  expect(String(fetcher.mock.calls[0][0])).toContain("sort=-created_at");
});
test("no employer guess, unknown contracts and expired offers excluded",()=>{
  expect(normalizeIntraOffer(offer,new Map(),new Date())).toBeNull();
  for(const change of [{contract_type:"other"},{invalid_at:offer.valid_at},{valid_at:offer.invalid_at}])
    expect(normalizeIntraOffer({...offer,...change},companies,new Date())).toBeNull();
  expect(normalizeIntraOffer({...offer,contract_type:"cdi"},companies,new Date())?.engagement).toBe("job");
});
test("permission to read alone does not enable the feed",async()=>{
  const fetcher=vi.fn();
  vi.stubGlobal("fetch",fetcher);
  expect(await readIntraOffers("demo",{...policy,allow:{...policy.allow,rank:false}},companies)).toEqual({ids:[],jobs:[]});
  expect(fetcher).not.toHaveBeenCalled();
});

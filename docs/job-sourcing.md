# GetHired job sourcing and policy specification (normative)

[Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [UI and UX](ui-ux.md) · [Build plan](implementation-plan.md)

**Status** — proposed sourcing plan. No connector exists yet. Provider availability and terms MUST be checked when an integration is activated.
**Conventions** — [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) and [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) keywords apply. Requirement IDs use the prefix `SRC`. Contracts are defined in [contracts](contracts.md).
**Horizon** — the hackathon build focuses on Morocco external sources and the 42 Network pool available to the student. The design MUST allow more sources to be added without app or agent changes.
**Terms notice** — no commercial subscription or distribution partnership exists for this project.

---

## 1. Geographic scope (normative)

| Pool | Included offers | Access |
|---|---|---|
| 42 Network (`network_42`) | Worldwide offers available to the application and the student | Respect the integration agreement and each student's entitlement |
| Morocco (`morocco_external`) | External jobs physically located in Morocco, and remote roles explicitly restricted to Morocco | Respect each source's distribution conditions |

| ID | Requirement |
|---|---|
| SRC-01 | The Morocco pool MUST include only roles located in Morocco, or remote roles whose stated restriction is Morocco only. |
| SRC-02 | Broadly worldwide, MENA and multi-country remote roles MUST stay out of the Morocco pool, even if applicants in Morocco are eligible. Provider nationality MUST NOT be a filter. An international API MAY supply Moroccan jobs. |
| SRC-03 | A record with unknown country or unknown remote restriction MUST go to review and MUST NOT appear in any pool until classified. |
| SRC-04 | The 42 Network pool MUST be filtered by the source policy and the individual student's entitlement. A role accessible to one student MUST NOT be exposed to another. |
| SRC-05 | The UI MUST offer scope controls: **All eligible**, **42 Network** and **Morocco**. Each control MUST apply the pool rule on the server. |

---

## 2. Source policy contract (normative)

The source policy is the permission record for one source. It is defined as `SourcePolicy` in [contracts](contracts.md#35-source-policy-and-job-owner-c).

| Field | Meaning |
|---|---|
| `sourceId`, `name`, `scope`, `audience` | Identity and who may see records |
| `capabilities` | Separate booleans: `retrieve`, `display`, `store`, `rank`, `sendToModel` |
| `permissionReference`, `reviewDate`, `termsUrl`, `takedownContact` | Evidence of permission, review date, terms link and takedown path |
| `retentionDays`, `attributionText`, `linkRule`, `rateLimitPerMinute`, `version` | Storage limit, required credit, link rule, fetch limit and policy version |

| ID | Requirement |
|---|---|
| SRC-06 | Every source MUST have a `SourcePolicy` record with a permission reference and a review date before any record from it is stored, shown, ranked or sent to a model. |
| SRC-07 | Permissions MUST be evaluated separately for retrieve, display, store, rank and `sendToModel`. Permission for one capability MUST NOT imply another. |
| SRC-08 | Only the backend `policy.check` service MAY apply these decisions. The agent, UI and connectors MUST NOT override or skip a policy decision. |
| SRC-09 | A missing, expired or ambiguous policy MUST fail closed: no store, no display, no ranking, no model access. The gap MUST be recorded for review. |
| SRC-10 | If matching is allowed but external model processing is not resolved, matching MUST use permitted structured fields locally. Raw or full text MUST NOT be sent to a model. For `employer-careers` the team decided on 23 December 2026 that a model may see the structured facts (title, company, city, field, skills, tasks, dates, link). Listing text is never stored, and the quoted education condition is never sent. Same day, for offers a student adds: the student may ask the AI to read the text they paste. It is sent once, never stored or logged, and only the facts the student confirms are saved. Email addresses and phone numbers are removed first. |
| SRC-11 | If only display is allowed, records MUST stay in a transient partner-search view. They MUST NOT enter the shared catalogue, logs, public snippets, summaries, caches, another student's chat or any model prompt. |
| SRC-12 | Restricted listings MUST NOT leak through company summaries, explanations, error messages, logs or dedupe groups. |
| SRC-13 | Policy changes MUST increment `version`, keep an audit record and trigger recomputation of affected jobs, matches and caches (`source.policy_changed`). |
| SRC-14 | Records MUST be deleted when their retention period ends or when the source requires removal. Deletion MUST refresh matches, ties and company openings. |

---

## 3. Source priorities and activation gates

### 3.1 Source table (informative)

| Source | Intended use | Activation gate |
|---|---|---|
| [42 Offers API](https://api.intra.42.fr/apidoc/2.0/offers.html) | Primary integration using `GET /v2/offers` and `GET /v2/offers/:id` | Test real app access, fields, pagination and country coverage. Confirm display, retention and processing against the 42 agreement. |
| Employers' own careers pages (`employer-careers`) | Facts and a link for single offers, added by hand or by the [automatic check](#41-automatic-check-normative) | No written permission yet, so: public facts only, no listing text, the employer's page as the destination, a visible check date, removed 30 days after the last check or when an employer asks. |
| Offers a student adds (`my-offers`) | The student's own list: facts they confirm, and a link | Visible to that student alone. No review needed, because nobody else sees it. Deleted with the submission or the account. |
| Shared student offers (`added-by-students`) | The same facts, for every signed-in student | A reviewer opened the link, confirmed the company and published it. Same limits as `employer-careers`: facts only, the original page as the destination, hidden 30 days after the last check. The same link is never published twice. Readers never learn who added it. |
| Moroccan employers or career staff | Small permitted catalogue via CSV, JSON or a posting form | Record permission, agreed fields, application destination and takedown contact. A manual import is enough first. |
| [Jobdata API](https://jobdataapi.com/job-post-data-backfill-for-morocco/) | Evaluation of Morocco filtering and internship coverage | Limited public testing per the reviewed [plans](https://jobdataapi.com/accounts/pricing/). Review production use and ownership limits before any subscription. |
| [Himalayas](https://himalayas.app/docs/remote-jobs-api) | Optional Morocco-only remote offers | Follow [API terms §113](https://himalayas.app/terms): credit, supplied application links, expiry handling, redistribution limits. Check external model processing separately. |
| [Optioncarrière partner search](https://www.optioncarriere.ma/partners/api) | Optional user-triggered partner search | The reviewed [free terms](https://www.optioncarriere.ma/partners/api/terms-and-conditions) restrict independent indexing and competing search. Confirm GetHired's use before enabling. |
| [Optioncarrière data API](https://www.optioncarriere.ma/recruiter/jobs-data-api) | Possible licensed production supply | Resolve permitted display, storage, ranking and processing before purchase. |
| [Stagiaires.ma](https://www.stagiaires.ma/contact), [Jobsquare](https://api.jobsquare.ma/) | Distribution partnership candidates | No unrestricted catalogue feed exists. Jobsquare's partner API serves a partner's own listings only. |
| ReKrute, Emploi.ma | Potential future agreements | Reviewed [ReKrute terms](https://www.rekrute.com/mentions-legales.html) and [Emploi.ma terms](https://www.emploi.ma/conditions-generales-utilisation) restrict public reuse. Automated ingestion MUST stay off without a separate agreement. |

The [Intra terms](https://profile.intra.42.fr/legal/terms/6) contain reuse and extraction restrictions. The existence of an endpoint does not grant permission. Confirm the agreement with 1337 or 42 before describing live ingestion as ready. Keep labeled fixtures for the demo if access stays unresolved.

### 3.2 Historical API samples (informative, not product metrics)

| Anonymous request | Observed first page | Limit |
|---|---|---|
| Jobdata `/api/jobs/?country_code=MA` | Twenty records with Morocco as their only country, five tagged internships across fields | One sample does not establish freshness, volume or reliability. |
| Himalayas `/jobs/api/search?country=MA&exclude_worldwide=true` | Twenty roles open to Morocco, only one with Morocco as its sole location restriction | Apply the project's own geography check after the provider filter. |

Do not turn these counts into product metrics or assume the same results at demo time.

### 3.3 Activation rules (normative)

| ID | Requirement |
|---|---|
| SRC-15 | A connector MUST NOT be enabled until its source table gate is satisfied and its policy record is reviewed. |
| SRC-16 | Automated ingestion MUST NOT be built for sources whose terms forbid reuse (ReKrute, Emploi.ma, and any unnamed source without a documented method) unless a separate agreement is recorded. |
| SRC-17 | Prototyping MUST NOT use real student sessions or credentials to reach any source. |
| SRC-18 | [Reverse API Engineer](https://github.com/kalil0321/reverse-api-engineer) MAY be used only as an engineering aid outside the MVP, where the operator approves the method and the data use. It grants no permission. |
| SRC-19 | Where automation is permitted, robots directives per [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) and documented rate limits MUST be respected in addition to the policy record. |

---

## 4. Connector lifecycle (normative)

Each source has one connector in `sources/<sourceId>/` that returns normalized candidate records to the ingestion service. It does not write to the database or call the agent directly.

1. **Register.** Create or update the `SourcePolicy`: permission reference, audience, capabilities, retention, attribution, rate limits, allowed uses.
2. **Fetch.** Use only the documented or approved method. Keep credentials on the server. Respect rate limits, pagination and timeouts.
3. **Normalize.** Map into the normalized fields in section 5. Preserve unknown values.
4. **Apply geography and audience rules** before returning a record to a student or an agent.
5. **Store only if permitted.** Search-only results stay transient and out of the shared catalogue.
6. **Deduplicate** by source ID, then group possible equivalents without losing each source's access and attribution duties.
7. **Recheck availability** before recommending. Mark expired or removed records unavailable. Delete restricted data when retention ends.

| ID | Requirement |
|---|---|
| SRC-20 | Connectors MUST be pure fetch-and-normalize components: no direct database writes, no UI imports, no agent imports. Ingestion MUST validate every record against the `Job` contract before storing. |
| SRC-21 | Connector fetches MUST validate URLs, allow only `http` or `https`, limit redirects and response size, apply a timeout, and parse content as data. Fetched content MUST NOT be executed (ARCH-72). |
| SRC-22 | Foreign text (descriptions, titles, HTML) MUST be stored as bounded plain text, never rendered as HTML from the source unchanged. |
| SRC-23 | Connector outputs MUST be deterministic for a fixed saved response, so tests can run on stored fixtures without network access. |
| SRC-24 | The application destination belongs to the source record. The UI MUST say **Open original offer** or **Apply on source** rather than promising a direct employer link everywhere. When the employer takes applications by email only, the destination is that shared mailbox, and the page explains how to write. |
| SRC-25 | Manual imports MUST be labeled as manual and carry the reviewer and import date. |
| SRC-26 | Each fetch MUST record `lastCheckedAt` and an outcome (success, partial, failed). Failed fetches MUST NOT fabricate data or a fresh timestamp. |

### 4.1 Automatic check (normative)

Four times a day, `.github/workflows/offers.yml` calls `POST /api/jobs/sync`, and `services/offer-check.ts` reads the public job boards listed in `sources/boards.ts`. These are the boards the employers publish through SmartRecruiters, Greenhouse and Teamtailor.

Decided by Aymane on 24 December 2026: a clear offer publishes itself. Before that, a person approved each one.

| ID | Requirement |
|---|---|
| SRC-40 | Fixed rules MUST decide, never the AI. An offer publishes itself only when all of this is clear: the work is in Morocco, the title is a tech role, it names technical skills that fit that role, and it asks for less than 3 years or is an internship. |
| SRC-41 | An offer that may fit but isn't clear MUST wait on the Review page with the reason. It MUST NOT be shown or dropped silently. The same title at one company in one city is asked once. An opening a reviewer skipped, or that somebody already added, MUST NOT be asked again. |
| SRC-42 | An offer missing from its board on two checks in a row MUST close. A board that doesn't answer MUST NOT close or change anything. |
| SRC-43 | One check per six hours, whoever asks: the database hands out each slot once. The route takes no input. |
| SRC-44 | Only facts are stored: title, city, type, skills, years, the study sentence, dates and the link. Listing text, names, emails and phone numbers MUST NOT be stored. |
| SRC-45 | Facts a reviewer corrected, and offers a reviewer closed, MUST NOT be changed by a later check. |
| SRC-46 | A run where nothing was found, or where more than a third of the boards failed, MUST fail visibly. GitHub then emails the person who last changed the timer. |
| SRC-55 | Each check MAY open again up to 6 of its own open offers that name two skills or fewer, each in its turn, because our skill list grows. It only adds skills the listing names. It MUST NOT remove one, or touch an offer that a person added, corrected or closed. |

**Left out on purpose:** copies of raw listings, paid job feeds, and boards whose terms forbid reuse (SRC-16). Himalayas and Jobicy were tested: almost all of their offers are worldwide, which SRC-02 keeps out.

To add an employer, add one line to `sources/boards.ts`, with a company we already list.

### 4.2 Events (normative)

| ID | Requirement |
|---|---|
| SRC-47 | An event holds only facts from the organizer's own page: name, kind, topics, dates, place, last day to register and the link. A date that isn't announced MUST stay empty. |
| SRC-48 | An event a student adds is theirs alone until a reviewer opens its link and publishes it. An event that is over MUST leave the page. |
| SRC-49 | Events are sorted by the interests the student chose. The interests stay private and MUST NOT be sent to a model. |

### 4.3 Company facts (normative)

| ID | Requirement |
|---|---|
| SRC-50 | What a company does, its cities and its links come from its own site or a public reference page, with the day they were checked. An unknown fact MUST stay empty. |
| SRC-51 | A mailbox is shown only when the company publishes it and a team shares it, such as `recrutement@`. One person's address MUST NOT be published, by anyone. |
| SRC-52 | Logos belong to their owners. They identify the company, and go away when it asks. No page may suggest a partnership. |
| SRC-53 | "What it asks for lately" MUST be counted from the company's own offers seen in the last 30 days, and say how many offers that is. |
| SRC-54 | Answers from the student form MUST be labelled as form answers, only for people who agreed to be quoted, without year, city or campus. They MUST NOT count as placements. |
| SRC-56 | A company's LinkedIn link is the company's own page. A person's profile MUST NOT be stored, and neither MUST a recruiter's name or phone number. |
| SRC-57 | Before a company is added, it MUST be compared with the ones we have: name, other names, website and LinkedIn page. A match or a close name MUST be decided by a reviewer, never joined or copied by a guess (SRC-32). |

---

## 5. Normalized job record and deduplication (normative)

The record shape is `Job` in [contracts](contracts.md#35-source-policy-and-job-owner-c). It includes: employer and title, role type (internship or junior job), field IDs, pool, locations, remote scope and restriction, employment type, education wording, compensation, required and preferred skills, responsibilities and tasks, original application URL, attribution, source ID, external ID, posting and deadline dates, last-check time, availability and demo flag.

| ID | Requirement |
|---|---|
| SRC-27 | Deduplication MUST first use the stable pair `(sourceId, externalId)`. Re-fetching MUST update the same record idempotently. |
| SRC-28 | Equivalent jobs from different sources MAY be grouped. The group MUST keep each source's application link, attribution, visibility and retention rule. Losing a source's attribution or access rule is forbidden. |
| SRC-29 | If one source expires or removes a job that another source still provides, only the active source's listing stays visible. |
| SRC-30 | Canonical URLs MAY be used for equivalence grouping after stripping tracking parameters, but MUST NOT replace the source's required application destination in `applicationUrl`. |
| SRC-31 | Unknown fields MUST stay unknown (`null`), never filled from another source's record in the same group. |
| SRC-32 | Company IDs MUST use the canonical company registry and approved aliases. An ambiguous employer name MUST be held out until reviewed (ARCH-E6). |
| SRC-33 | Skill and field IDs MUST come from the shared vocabulary. A model-assisted extraction MUST return schema-valid values and MUST NOT bypass policy or expose restricted text. A student may add a skill the vocabulary doesn't have, by hand or when the pasted text names it. It is kept apart (`otherSkills`), shown to the reviewer as new, and matched by its exact name only. |
| SRC-34 | Every stored job MUST carry `isDemo`. Demo records MUST NEVER enter live matches, statistics or company counts. |

---

## 6. Geography filter (normative decision table)

| Case | Morocco pool | Network pool |
|---|---|---|
| On-site or hybrid role with country `MA` | Include | Only if the 42 source provides it |
| Remote role with restriction `morocco_only` | Include | Only if the 42 source provides it |
| Remote role with restriction `worldwide` | Exclude | Subject to 42 policy and entitlement |
| Remote role with restriction `mena` or multi-country | Exclude | Subject to 42 policy and entitlement |
| Role outside Morocco | Exclude | Subject to 42 policy and entitlement |
| Country or remote restriction unknown | Quarantine for review | Quarantine for review |

The check MUST live in one server function used by every connector, query and agent tool.

---

## 7. Frameworks and tools (normative)

All tools MUST be open source under an OSI-approved license. The connector layer is TypeScript inside the shared repository.

| Purpose | Tool | License | Constraint it enforces |
|---|---|---|---|
| Connectors and normalization | TypeScript strict, Node.js `fetch` | Apache-2.0 / MIT | Typed normalized output; no dynamic code execution |
| Feed and payload validation | Zod schemas from [contracts](contracts.md) | MIT | Rejects malformed or extra fields before storage or display |
| CSV partner catalogues | `csv-parse` | MIT | RFC 4180 CSV parsing, bounded rows and columns, no formula evaluation |
| XML or RSS feeds (if approved) | `fast-xml-parser` | MIT | Data-only parsing, no entity expansion abuse |
| HTTP client extension (if needed) | `undici` | MIT | Timeouts, redirect limits, response size limits |
| robots directive evaluation | RFC 9309 evaluator (in-house, or an OSI-licensed parser) | — | Crawl restrictions applied only where crawling is approved; never grants permission |
| Scheduling | `pg_cron` now, Graphile Worker later | PostgreSQL License / MIT | Bounded cadence per policy; idempotent job runs; no SSPL dependency (ARCH-03) |
| Tests | Vitest with saved response fixtures | MIT | Offline, repeatable connector tests; policy-deny tests |
| Browser automation (only if an operator later approves it) | Playwright | Apache-2.0 | Runs only against approved pages and rates; never with student sessions |

Enforcement rules:

| ID | Requirement |
|---|---|
| SRC-35 | All required sourcing tools MUST be open source. Closed aggregator SDKs or source-available-only schedulers MUST NOT be required dependencies. |
| SRC-36 | A connector MUST NOT write to the database directly or import `agent/`, `app/` or `components/`. Ingestion MUST be the only write path. |
| SRC-37 | Policy checks MUST run before return, before storage and before any model call. A test MUST assert deny-by-default for a missing policy. |
| SRC-38 | Connector tests MUST use saved fixtures and MUST NOT contact live sources in CI. |
| SRC-39 | Secrets and source credentials MUST come from server environment variables and MUST NOT appear in logs, fixtures or bundles. |

---

## 8. Scaling path (informative)

The first release runs one scheduled check over a short list of employers' boards. To scale:

1. Add a connector folder and a policy record per new source. No app, matching or agent change is needed.
2. Keep the normalized `Job` schema and the single geography and policy check.
3. Split into one worker per source when fetch volume or rate limits require it. Workers share the same ingestion function and dedupe keys.
4. Keep one owner for equivalent-job groups. Never merge attribution, access or retention across sources.
5. Keep 42 offers per-user entitlement checks at query time; never serve a cached restricted offer across accounts.
6. Use the outbox events `job.upserted`, `job.expired` and `job.retention_purged` to invalidate matches and caches.

---

## 9. Expected edge cases and best solutions (normative)

| ID | Case | Required solution |
|---|---|---|
| SRC-E1 | A source permits search and display only | Keep results transient in a partner-search view. No storage, no catalogue, no model prompt, no company summary (SRC-11). |
| SRC-E2 | Storage and ranking are allowed, external model processing is not | Normalize and match locally on structured fields. Do not send descriptions or raw text to a model (SRC-10). |
| SRC-E3 | Worldwide remote role is open to Moroccan applicants | Exclude from the Morocco pool (SRC-02). |
| SRC-E4 | Country or remote restriction missing | Quarantine for review; do not display in either pool (SRC-03). |
| SRC-E5 | 42 offer access depends on the student's entitlement | Check entitlement per student at query time; do not cache or leak restricted offers to other accounts (SRC-04). |
| SRC-E6 | Listing is expired or removed at the source | Mark unavailable, hide from matches and openings, offer related eligible roles. Never show as current. |
| SRC-E7 | Same vacancy appears in two sources | Group equivalents; show one listing; keep both links and attribution. If one source expires, show the other active source (SRC-28, SRC-29). |
| SRC-E8 | Worker retries or paginates over the same page | Idempotent upsert by `(sourceId, externalId)`; one record, one id (SRC-27). |
| SRC-E9 | Provider rate-limits, times out or returns 5xx | Bounded retry with backoff; keep last known records labeled with last-check time; record failure; do not fabricate freshness (SRC-26). |
| SRC-E10 | Retention period ends or the source requests takedown | Purge restricted records, recompute matches and ties, update company pages, record the action (SRC-14). |
| SRC-E11 | Policy is missing, expired or capability is unclear | Deny by default; disable the source; record the policy gap for review (SRC-09). |
| SRC-E12 | Source supplies an HTML description or embedded script | Store bounded plain text; escape on render; treat as untrusted input for the agent (SRC-22, ARCH-27). |
| SRC-E13 | A source requires its own application link | Use the source's `applicationUrl`; label the button **Open original offer** or **Apply on source** (SRC-24). |
| SRC-E14 | Feed contains duplicate rows, unknown columns or missing fields | Strict schema: reject the row with a recorded reason, keep valid rows, preserve unknown fields as null (SRC-31). |
| SRC-E15 | An employer-approved manual CSV includes an ambiguous company or field | Hold the record out for confirmation/review; do not guess the canonical company or pool (SRC-32). |
| SRC-E16 | Fixture or demo listing could affect live results | `isDemo` set and filtered from live matches, statistics and counts; a test asserts isolation (SRC-34). |
| SRC-E17 | 42 integration access is unresolved before the demo | Use labeled fixtures or employer-approved catalogue. State that Intra sourcing is incomplete. Never claim live ingestion. |
| SRC-E18 | Someone proposes scraping a site without an agreement | Do not build the connector. Send the partner request (section 10) and record the source as not activated (SRC-16). |

---

## 10. Partner request draft (informative)

> Bonjour, nous développons GetHired pour aider les étudiants de 1337 à trouver des stages et des premiers emplois. Pourrions-nous afficher vos offres situées au Maroc et les classer selon les compétences des étudiants, avec attribution et redirection vers votre page de candidature ? Disposez-vous d'un flux CSV, JSON, XML ou RSS ? Merci de préciser les champs autorisés, la fréquence, la conservation, les retraits et si un traitement du texte par un prestataire d'IA est permis.

For partners without an API, request a feed or export first. An approved careers page with structured data ([schema.org `JobPosting`](https://schema.org/JobPosting)) may be enough. If automation is explicitly permitted, agree on pages, frequency and withdrawal handling in writing.

---

## 11. References

### Standards and guidance

| Reference | Use |
|---|---|
| [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119) · [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174) | Normative keywords |
| [RFC 9309](https://www.rfc-editor.org/rfc/rfc9309) | Robots Exclusion Protocol, where crawling is approved |
| [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) | CSV partner catalogues |
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) | Dates and timestamps |
| [RFC 3986](https://www.rfc-editor.org/rfc/rfc3986) | URL normalization and validation |
| [RFC 9111](https://www.rfc-editor.org/rfc/rfc9111) | Caching and freshness of fetched records |
| [ISO 3166-1 alpha-2](https://www.iso.org/iso-3166-country-codes.html) · [ISO 4217](https://www.iso.org/iso-4217-currency-codes.html) | Country and currency codes |
| [schema.org JobPosting](https://schema.org/JobPosting) | Structured careers-page data |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessible scope tabs and source labels |

### Source documentation and terms

| Source | Links |
|---|---|
| 42 Offers API | <https://api.intra.42.fr/apidoc/2.0/offers.html> · [Intra terms](https://profile.intra.42.fr/legal/terms/6) |
| Jobdata API | <https://jobdataapi.com/job-post-data-backfill-for-morocco/> · <https://jobdataapi.com/accounts/pricing/> |
| Himalayas | <https://himalayas.app/docs/remote-jobs-api> · <https://himalayas.app/terms> |
| Optioncarrière | [Partner API](https://www.optioncarriere.ma/partners/api) · [Terms](https://www.optioncarriere.ma/partners/api/terms-and-conditions) · [Data API](https://www.optioncarriere.ma/recruiter/jobs-data-api) |
| Stagiaires.ma, Jobsquare | <https://www.stagiaires.ma/contact> · <https://api.jobsquare.ma/> |
| ReKrute, Emploi.ma | [Terms](https://www.rekrute.com/mentions-legales.html) · [Terms](https://www.emploi.ma/conditions-generales-utilisation) |
| Engineering aid (outside MVP) | <https://github.com/kalil0321/reverse-api-engineer> |

### Tools

`csv-parse`, `fast-xml-parser`, `undici`, [Vitest](https://vitest.dev), [Playwright](https://playwright.dev), [pg_cron](https://github.com/citusdata/pg_cron), [Graphile Worker](https://github.com/graphile/worker), [Zod](https://zod.dev).

Project documents: [Product overview](../README.md) · [Architecture](architecture.md) · [Contracts](contracts.md) · [UI and UX](ui-ux.md) · [Build plan](implementation-plan.md)

### 42 Intra activation (S3, SRC-04, SRC-05)

Application OAuth and a read of the offers endpoint returned HTTP 200 during the 24 Dec connectivity check. That test did not verify a student's visibility or reuse rights. No application-wide token is used by the feed.

1. Confirm student-specific entitlement, scope, redisplay, storage, ranking and retention with 42. Record the approval reference, review date, attribution and finite retention on the real `intra-offers` source with scope `42`. Keep model access off unless separately allowed. Configure removal of expired data within the agreed retention window before enabling.
2. Apply the `intra_employers` migration. Map verified numeric 42 employer IDs to real reviewed GetHired companies in this service-only table. A reviewer can also provide a normalized job through the catalogue endpoint with the numeric offer ID as its external ID. Do not publish raw descriptions, contacts or addresses.
3. Enable `FORTYTWO_OFFERS_ENABLED=true` on the server. From Live offers → 42 Intra, connect or refresh. The callback uses the student's temporary token to check up to 500 recent IDs. Only recognized active roles from mapped employers are imported automatically. Existing catalogue entries are preserved. A verified offer ID grants that student up to 15 minutes of access. Disconnecting clears access. A new check replaces the previous grant.
4. Verify with two student accounts that a restricted role is absent from the other account, including detail pages and chat. Verify that restricted model results have only ID and fit. External jobs remain Morocco-only. With the flag off, the direct 42 Companies link remains available.

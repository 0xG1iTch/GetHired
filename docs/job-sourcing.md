# GetHired job sourcing plan

[Product overview](../README.md) · [Architecture](architecture.md) · [Build plan](implementation-plan.md)

This plan incorporates the source review performed on 22 December 2026. Provider availability and terms must be checked when activating an integration. No commercial subscription or distribution partnership has been established for this project.

**Geographic scope**

| Pool | Included offers | Access |
|---|---|---|
| 42 Network | Worldwide offers available to the application and student | Respect the integration agreement and individual entitlement |
| Morocco | External jobs physically located in Morocco and remote roles explicitly restricted to Morocco | Respect each source's distribution conditions |

Our initial interpretation of Morocco-only excludes broadly worldwide, MENA and multi-country remote roles from the external pool, even if applicants in Morocco are eligible. Provider nationality is not a filter. An international API may supply Moroccan jobs. Unknown geography waits for review.

**Source priorities**

| Source | Intended use | Activation decision |
|---|---|---|
| [42 Offers API](https://api.intra.42.fr/apidoc/2.0/offers.html) | Primary integration using GET /v2/offers and GET /v2/offers/:id | Test real app access, fields, pagination and country coverage. Confirm intended display, retention and processing against the applicable 42 agreement. |
| Moroccan employers or career staff | Small permitted catalogue supplied through CSV, JSON or a posting form | Record permission, agreed fields, application destination and takedown contact. Build the form later if manual import suffices. |
| [Jobdata API](https://jobdataapi.com/job-post-data-backfill-for-morocco/) | Evaluation of Morocco filtering and internship coverage | Limited public testing is available according to the reviewed [plans](https://jobdataapi.com/accounts/pricing/). Production use and ownership limitations require review before subscription. |
| [Himalayas](https://himalayas.app/docs/remote-jobs-api) | Optional Morocco-only remote offers | Follow [API terms §113](https://himalayas.app/terms), including source credit, supplied application links, expiry handling and restrictions on redistribution. Check external model processing separately. |
| [Optioncarrière partner search](https://www.optioncarriere.ma/partners/api) | Optional user-triggered partner search | The reviewed [free terms](https://www.optioncarriere.ma/partners/api/terms-and-conditions) restrict independent indexing and competing search uses. Confirm GetHired's use before enabling it. |
| [Optioncarrière data API](https://www.optioncarriere.ma/recruiter/jobs-data-api) | Possible licensed production supply | Resolve permitted display, storage, ranking and processing before purchasing. |
| [Stagiaires.ma](https://www.stagiaires.ma/contact), [Jobsquare](https://api.jobsquare.ma/) | Distribution partnership candidates | No unrestricted catalogue feed was established. Jobsquare's reviewed partner API serves a partner's own listings. |
| ReKrute and Emploi.ma | Potential future agreements | Reviewed [ReKrute terms](https://www.rekrute.com/mentions-legales.html) and [Emploi.ma terms](https://www.emploi.ma/conditions-generales-utilisation) restrict public reuse. Keep automated ingestion off without a separate agreement. |

The [Intra terms](https://profile.intra.42.fr/legal/terms/6) reviewed for the project contain reuse and extraction restrictions. The existence of an endpoint alone does not settle the application's rights. A permitted student-facing integration can still require a restricted audience. Confirm the agreement with 1337 or 42 before describing live ingestion as ready. Keep labeled fixtures available for a demo if access remains unresolved.

**What the initial API checks established**

| Anonymous request | Observed first page | Limit |
|---|---|---|
| Jobdata /api/jobs/?country_code=MA | Twenty records with Morocco as their only country, five tagged internships across fields | A single sample does not establish freshness, relevant volume or ongoing reliability. |
| Himalayas /jobs/api/search?country=MA&exclude_worldwide=true | Twenty roles open to Morocco, only one with Morocco as its sole location restriction | Apply our own geography check after the provider filter. |

These are historical samples from the research session. Do not turn their counts into product metrics or assume the same results at demo time.

**Connector lifecycle**

1. Register the source with its permission reference, allowed audience, retention period, attribution, rate limits and allowed uses.
2. Fetch only through the documented or approved method. Keep credentials on the server.
3. Normalize title, company, field, location, remote eligibility, employment type, required skills, preferred skills, education wording, application URL and relevant dates. Preserve missing values.
4. Apply geography and audience rules before returning records to a student or an agent.
5. Store only if permitted. Keep search-only partner results transient and out of the shared catalogue.
6. Deduplicate by source ID, then group possible equivalents without losing each source's access and attribution obligations.
7. Recheck availability before recommending an offer. Mark expired or removed records unavailable and remove restricted data when retention ends.

The application destination belongs to the source record. A provider may require its own application URL, so the interface says **Open original offer** or **Apply on source** rather than promising a direct employer link everywhere.

**Source policy contract**

Store source ID, scope, audience, allowed operations, review date, permission reference, retention, attribution text and link rules. Treat permission to retrieve, display, store, rank and send to an external model as separate capabilities. Only the backend applies these decisions. The agent cannot override them.

If matching is allowed but external AI processing is unresolved, use permitted structured fields with local matching. If only display is allowed, keep the result in a partner-search view. Do not expose restricted listings through company summaries, logs, public snippets or another user's chat.

**Partners without an API**

Request a feed or export first. An approved careers page with structured data may be enough. If automation is explicitly permitted, agree on pages, frequency and withdrawal handling.

[Reverse API Engineer](https://github.com/kalil0321/reverse-api-engineer) remains an optional engineering aid outside the MVP. Use it only where the operator approves the method and data use. Its availability supplies no additional permission. Do not use real student sessions or credentials to prototype a connector.

**Partner request draft**

> Bonjour, nous développons GetHired pour aider les étudiants de 1337 à trouver des stages et des premiers emplois. Pourrions-nous afficher vos offres situées au Maroc et les classer selon les compétences des étudiants, avec attribution et redirection vers votre page de candidature ? Disposez-vous d'un flux CSV, JSON, XML ou RSS ? Merci de préciser les champs autorisés, la fréquence, la conservation, les retraits et si un traitement du texte par un prestataire d'IA est permis.

**Hackathon fallback**

Use a small employer-approved catalogue or isolated, clearly marked fictional offers. Demonstrate actual import and matching behavior on those records. Track Intra integration as incomplete if only fixtures are working. Every demo must state which sources are live.

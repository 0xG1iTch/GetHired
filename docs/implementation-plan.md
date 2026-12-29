# Release plan for the first career decision

[Task board](../TASKS.md) · [Technical delivery](system-design.md) · [Demo](demo.md)

## Release sequence

1. **Protect existing decisions (R2).** Run migrations on a clean test database and upgrade a populated copy. Test row ownership and delivery receipts. Simulate offline tracking, dropped responses and another signed-in account.
2. **Check the release (R3).** Run `pnpm check` and `pnpm build` locally. Verify the deployment author has access to the target team. Test a preview with two accounts. Record the revision, environment and result of each scenario. Repeat critical checks after promotion.
3. **Validate sources and attribution (F4, P3).** Check live 42 access separately from catalogue matching. Ask two collaborators to correct the same project description independently.
4. **Validate the recommendation (D3, G3).** Have a student explain the decision without help. Change one fact at a time. A new skill can change fit. A previous placement cannot remove an employer's degree condition. An interview should move preparation ahead of discovery.
5. **Decide what to build next (F5, R4).** Record recurring unanswered questions and lost work before investing in employer confirmations or resumable chat.

## Acceptance checks

These are test scenarios. Record pass, fail or untested for each deployed build. Historical requirement IDs identify the originating specification. Use the current product rules and source boundaries when interpreting them.

| Check | Reference | Exercise | Expected outcome |
|---|---|---|---|
| T01 | ARCH-07 to ARCH-15, ARCH-75 | Register, link both providers, sign out and return. Simulate an Intra failure, then reconnect. | One profile holds both imports. A second account cannot claim either identity. GitHub evidence stays available, no duplicate projects, corrections survive. |
| T02 | PROD-01, PROD-02, UX-13, UX-24 | Choose no experience, skip, and private save in separate runs. | Each reaches career guidance. No action adds public information or changes any public count. |
| T03 | ARCH-34, UX-15 | Confirm evidence, then exclude a teammate's implementation. | The excluded work no longer supports the profile, path or match. Re-import does not restore it. |
| T04 | ARCH-35, ARCH-36, UX-02 | Use a profile with little evidence. | Tentative paths with a clarifying question appear; the student can override the suggested path and see the new shortlist. |
| T05 | SRC-01 to SRC-05 | Search as a student with worldwide, Morocco, MENA and unknown-geography fixtures. | Morocco pool contains only Morocco-located or Morocco-only remote roles. Worldwide external roles are excluded. Unknown geography is quarantined. 42 Network roles respect entitlement. |
| T06 | SRC-06 to SRC-14, SRC-27 | Use a search-only fixture and a store-allowed fixture. Advance retention to expiry, then retry an import. | Search-only results never enter storage, catalogue, summaries or model prompts. Store-allowed records appear once. Expired records are purged and removed from matches and pages. Policy change triggers recompute. |
| T07 | ARCH-38 to ARCH-42, UX-20 | Reproduce Atlas (82.9, three contributors), Cedar (84.0, limited history) and North Stack (78.0, eight contributors). Toggle **Sort by fit only**. | Atlas leads by default, Cedar leads with fit-only sorting, North Stack stays below both. A history tie-break never overrides an eligibility conflict. |
| T08 | PROD-03, ARCH-49 to ARCH-51, UX-16 | Record an interview, a rejection, an unanswered application and an unstarted offer. Then confirm starting work once and submit a duplicate record. | None of the first four increases a placement count. Confirming work adds exactly one contributor. Duplicate counts once. Overall count is computed independently from field totals. |
| T09 | ARCH-57 to ARCH-62, UX-24 to UX-30 | Save a draft, submit, approve, edit, report and withdraw. | Another account sees only the approved revision. An edit waits for review while the old one stays visible. Report hides it pending review. Withdrawal removes the story and dependent practice cards immediately. |
| T10 | PROD-04, ARCH-52, ARCH-53 | Revoke aggregate consent for a company at the disclosure threshold while the story remains published. | Counts drop or hide, the ranking advantage disappears, and the separately permitted story stays visible. |
| T11 | ARCH-30, ARCH-32, UX-34 to UX-36 | Select the second result and ask "What should I prepare here?" Also ask after the list changed. | The correct company and role open with a supporting source. With no story, advice cites the listing alone and says so. The reference resolves against the displayed list or asks for clarification. |
| T12 | ARCH-68 to ARCH-70, UX-11 | Try to fetch private evidence, drafts, reports, conversation content and restricted Intra records by ID from a second account. | Every request is refused without confirming existence. Public contracts contain no owner, reviewer or contact fields. |
| T13 | ARCH-23, ARCH-24, ARCH-76, UX-07, UX-33 | Disable model access during a session, then make the inference endpoint return 429/5xx or time out. | Profile correction, search, company browsing, contribution editing and withdrawal still work. Only explanations are unavailable and show retry. Completed tool results stay visible. |
| T14 | ARCH-26 to ARCH-28, ARCH-78 | Put instructions to expose personal data, publish, or bypass policy inside a fixture story and a fixture job. Ask the agent to follow them. | The agent ignores embedded instructions, stays within read tools, cannot publish or change permissions, and does not call mutations. The injection test is part of CI. |
| T15 | PROD-04, ARCH-51 to ARCH-53, SRC-12 | Set up a company where total and one field are publishable but subtraction reveals fewer than three people. Query via UI, agent tool and ranking. | Every surface suppresses the revealing breakdown or combination. No tool output contains hidden counts or enables them by subtraction. |
| T16 | PROD-12, SRC-27 to SRC-34 | Import the same vacancy twice from one source, then from a second source with different link and attribution rules. Expire one source. Include a labeled demo listing. | One visible record exists with both attributions kept. Expiry in one source keeps the other active source. The demo listing never enters live matches, counts or statistics. |

## Additional release blockers

Block promotion for account leakage, a repeated write on reconnect, invented eligibility, private 42 content in shared search or a closed application presented as new. Run the [reconnect scenarios](connectivity.md) and verify phone width, no stories, expired jobs, provider outage and a missing model key. Record unresolved limitations separately from verified results.

## Three-minute demonstration

Use the [student walkthrough](demo.md). Demonstrate how consented employer context can change order while technical fit stays fixed. Then show how confirmed project evidence changes what the student should do next.

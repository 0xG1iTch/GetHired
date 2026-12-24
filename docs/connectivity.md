# Keeping a student's place when the connection drops

A student marks an application as submitted on the train. The server may have saved it even if the phone never received a response. The app needs to recover the change without applying it twice.

## What survives

| Interaction after signed-in layout mounts | When the connection drops | Limit |
|---|---|---|
| Tracker stage, follow-up and learning goal through the tracker controls | A structured record waits in IndexedDB. Restore for the same account and retry in order. | 24 hours. Keep the tab open if storage is unavailable. |
| Framework navigation reads and next-step checks | Wait for reachability and retry a network failure. | Tab lifetime, cancellation or 30-minute timeout. |
| Next server actions and chat POST before response headers | Keep one operation ID while waiting. If the server already claimed it, tell the student to check the result. | Memory only. A claim alone cannot prove completion. |
| Interrupted response stream | Review visible output and retry deliberately. | No automatic generation of a second answer. |
| Destructive or public forms marked online-only | Reconnect and confirm again when offline. | No persistent replay. |
| OAuth, private 42 reads, first page load, unrelated uploads and third-party calls | Use their normal recovery flow. | No offline copy of a private feed or authorization code. |

## How delivery works

[Connection](../components/network/connection.tsx) installs [transport](../components/network/transport.ts) for selected same-origin requests. The browser online event wakes a waiting loop. A health probe checks reachability. Backoff increases to 30 seconds. A reachable app with persistent transport errors gets bounded retries. Ordinary validation errors return to the caller.

[Outbox](../components/network/outbox.ts) accepts [typed changes](../lib/delivery.ts). The sync route validates origin, owner, age and payload. Browser locks coordinate tabs where available. A unique database receipt protects the write even when the reply is lost. For tracker changes the receipt and write commit together. Other protected posts claim an ID in the proxy before the handler runs. A duplicate gets a conflict. An independent second click is a new intent.

No background delivery runs in a closed browser. Reopen under the same account. Expired entries are cleaned up on restore. Avoid clearing site data while saves are pending.

## Verification

Apply [the migration](../supabase/migrations/20261225000000_delivery_receipts.sql) before rolling out the client. Run [browser transport unit tests](../tests/offline.test.ts) and [transaction checks](../tests/delivery.sql) in a test environment.

1. Open a role and go offline. Save the stage once. Verify pending feedback.
2. Restore connectivity twice. Inspect the resulting stage, receipt and follow-up date.
3. Repeat with a dropped successful reply and a second tab. The same operation must change state once.
4. Repeat after reloading with another account. No change may cross accounts.
5. Interrupt chat after streaming begins. Verify no duplicate generation. Attempt account deletion offline and check that reconnect alone never authorizes it.

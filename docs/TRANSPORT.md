# Optional local hint transport

`transport.js` is an opt-in, dependency-free Node HTTP module. The Host plugin does **not** import or start it by default. Existing file watching and the 10-second dispatcher poll remain unchanged.

## Scope and ownership

- Use native DSH subagents for delegation inside one Host. This module does not create agents, dispatch work, replace Host APIs, or replace the inbox dispatcher.
- Across independently running local Hosts, loopback HTTP can provide an immediate **hint to reread shared storage**. It carries only `{ "version": 1 }`, never messages, task state, member identity, policies, or execution instructions.
- TeamStore and its existing transactions, locks, revisions and durable delivery cursors remain the sole authority. A hint is neither a message acknowledgement nor proof of Agent execution.
- Always commit a durable write first. A failed, delayed, duplicated or lost hint must never cause a durable transaction to be repeated. The watcher/poll path and startup scan recover missed updates.
- The receiver can use `onHint: () => dispatcher.signal()`. The dispatcher still reads, validates and authorizes durable state; do not bypass it with direct Agent followup calls.

## API

```js
import { randomBytes } from 'node:crypto';
import { createLoopbackHintReceiver, notifyLoopbackHint } from '@lzzdyyy/dsh-collab/transport';

// Provision this through a trusted Host-only channel, not through agent tools.
const token = randomBytes(32).toString('hex');
const receiver = await createLoopbackHintReceiver({
  token,
  onHint: () => dispatcher.signal(),
  report: error => logger.warn(error.message)
});

// A different local Host must first commit through TeamStore, then optionally:
const hinted = await notifyLoopbackHint({ endpoint: receiver.endpoint, token });
// hinted=false: leave durable data alone; watcher/poll still handles delivery.
// hinted=true: HTTP accepted the hint, not a durable delivery acknowledgement.

await receiver.close(); // idempotent; closes active sockets
```

The receiver binds only `127.0.0.1` on an OS-assigned port by default; an explicit port is optional. Both helpers require a 32–256 character ASCII token (letters, digits, underscore or hyphen). Syntax validation does not establish entropy: provision a fresh random secret, e.g. the standard-library example above. No credentials are generated, discovered, persisted or exposed by the module.

Requests require the exact numeric loopback endpoint, bearer token, Host header, POST route and JSON content type. Browser Origin headers are rejected; there is no CORS access. Payloads are at most 128 bytes and cannot add fields. Headers, simultaneous connections, socket inactivity and client deadlines are bounded. Client timeout defaults to 500ms (configurable 1–5000ms), never follows redirects and uses no shared HTTP agent. Local processes possessing the secret may send spurious hints; these can only request a rescan, not modify authoritative state. This is not a security boundary against processes already able to read/write team files or inspect Host secrets.

## Deliberately deferred integration

Automatic endpoint discovery, secret provisioning/rotation, multi-team routing and lifecycle during team migration/Host disposal need an explicit trusted Host configuration contract. Until those boundaries are settled, there is no new settings switch, no auto-listener, no peer registry in shared state and no change to the store format. Do not store the bearer token in shared messages, generated agent context or public member cards. Stop the receiver before retiring/migrating its associated team and retain the existing file fallback.

Tests exercise HTTP acceptance/rejection, validation, shutdown, hung peers and durable dispatcher recovery with duplicate/lost hints. They are correctness tests, not a production latency benchmark; a local HTTP hint cannot remove the dispatcher's intentional cooldown or guarantee Agent scheduling latency.

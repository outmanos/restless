---
id: 22
title: Encrypt stored secrets on disk, with a switch
status: open
area: security
platform: all
opened: 2026-12-31
priority: medium
decided: owner, 2026-12-31: on by default, can be turned off
---

Passwords, tokens, client certificates and cookies are stored as plain text in the local database. Upstream encrypts those fields with a key made on first launch and protected by the system's credential store. It needs no account.

Upstream has no off switch. Its settings only copy or export the key, for the CLI or another computer. We want one:

- Encryption is on by default, for new and existing installs.
- Turning it off needs the working key. It decrypts everything and writes it back as plain text, after a warning.
- If the key is missing, the switch cannot bring the data back, so say so and do not offer it as a fix.
- Turning it on again encrypts everything.
- A crash halfway through either change must lose nothing.

Known limits upstream, to decide on or explain in the settings:

- Environment variables marked confidential stay plain text. Only the secret type is encrypted, by the vault.
- Git files and exports stay plain text. Roadmap 0.3.0 moves collections into files, so this protects less of a collection after that.
- On Linux without a keyring, the system's protection of the key may be weak. Check what the app should say there.
- Backups made before encryption keep their plain text secrets. Offer to remove or encrypt them.
- An older version cannot read encrypted values. Say so in the release notes, and tell people to keep the exported key.

Upstream's design document (a898cc85d) covers the rest.

Upstream commits (Kong/insomnia), in order: a898cc85d, cd5c911d4, 58a7bd613, 575306477, 1e21b630f, d87cd2fa4, cf523085e, bdfb1b096, 16c3c208a, 0397828fb, cac349834. Review: [2026-12-31](../upstream/2026-12-31.md).

## Done when

A new and an existing install store no plain text secret in the encrypted fields, switching off and on again keeps every value, `rl` reads the data with the exported key, a missing key never overwrites data, and upstream's tests pass.

Only then, and not before, add it to the features in the README and on the website, and change the "Planned" line in `docs/wiki/Decisions.md` (owner, 2027-01-01). Say that files and exports stay plain text.

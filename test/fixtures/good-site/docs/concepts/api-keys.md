---
title: API keys
description: Understand how Acme API keys identify your scripts, why every key expires after 90 days and when a workspace needs more than one key.
type: concept
---

An API key identifies a script when it calls Acme. Each key belongs to one workspace.

## How API keys work

Your script sends the key with every request. Acme checks the key and finds the workspace. A key expires after 90 days.

## When to use more than one key

Give each script its own key. You can then replace one key and leave the others alone.

## Related

- [Rotate an API key](../guides/rotate-keys.md)
- [Limits](../reference/limits.md)

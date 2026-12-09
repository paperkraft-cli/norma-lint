---
title: Rotate an API key
description: Replace an Acme API key with a fresh one before it expires, and confirm that your scripts keep working with the replacement key.
type: how-to
---

Acme API keys expire after 90 days. Rotate a key before that date to keep your scripts working.

## Before you begin

You need the owner role in your workspace. For background, see [API keys](../concepts/api-keys.md).

## Rotate the key

1. Open **Settings**.
2. Select the key to rotate.
3. Click **Rotate**. A dialog shows the replacement key.
4. Copy the key and store it in your secrets manager.

## Verify

Run a request with the replacement key:

```sh
acme keys test
```

The command prints `ok`.

## Next steps

Check how many keys your plan allows in [Limits](../reference/limits.md).

---
title: Create a webhook
description: Create a webhook in Acme so your server receives an HTTP request each time an event happens, and check that the first delivery arrives.
type: how-to
---

A webhook sends each Acme event to your server as an HTTP request. You choose the address and the events.

## Before you begin

You need a server with a public HTTPS address. You also need an API key. To make one, see [Get started with Acme](../get-started.md).

## Create the webhook

1. Open **Settings**.
2. Click **Webhooks**.
3. Enter the address of your server.
4. Click **Create**. The webhook appears in the list.

## Verify

Send a test event from the terminal:

```sh
acme webhooks test
```

Your server receives a request with the test event.

## Next steps

Keep the signing key safe. See [Rotate an API key](rotate-keys.md).

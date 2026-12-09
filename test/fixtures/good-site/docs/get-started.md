---
title: Get started with Acme
description: Install the Acme command line tool, sign in with your workspace account and send a first test event to your own server in minutes.
type: get-started
---

Acme sends events from your workspace to your server. The setup takes about ten minutes.

## Before you begin

You need an Acme workspace and Node 20 or later.

## Install the command line tool

Install the Acme tool from npm:

```sh
npm install --global acme
```

The tool prints its version when the install ends.

## Sign in

Sign in with your workspace account:

```sh
acme login
```

Your browser opens the sign-in page. The terminal shows your workspace name.

## Next steps

- [Create a webhook](guides/create-webhook.md)
- [Rotate an API key](guides/rotate-keys.md)

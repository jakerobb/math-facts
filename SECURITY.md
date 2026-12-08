# Security policy

## Reporting a vulnerability

Please report security problems privately through GitHub's
[private vulnerability reporting](https://github.com/jakerobb/math-facts/security/advisories/new)
for this repository, not in a public issue. Include what you found, how to
reproduce it, and what you think the impact is.

This is a personal project, so there is no formal response time, but reports
are read and taken seriously.

## What the app does and doesn't do

- **It's static files.** There's no server-side code, no API, no accounts and
  no cookies. The container is nginx serving the built site as a non-root user.
- **Nothing leaves the browser.** Settings and best scores are kept in the
  browser's `localStorage`, and the page makes no requests beyond loading
  itself (its Content Security Policy allows only its own origin).

## Supported versions

Only the latest published image is supported.

---
"@omnidotdev/arbor-app": patch
---

Changing a repository's visibility in its settings now uses the API's dedicated visibility change, so a refused change, such as making a repository private past your plan's private repository limit, shows why it failed instead of silently doing nothing

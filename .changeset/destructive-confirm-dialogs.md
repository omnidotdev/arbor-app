---
"@omnidotdev/arbor-app": patch
---

Deleting a repository, deleting a branch, removing a branch protection rule, and removing a repository from a project now all ask for confirmation in a dialog that names what is being removed. Deleting a repository still requires typing its full name, the dialog can no longer be closed while the delete is in progress, and a failed delete now shows an error you can retry from.

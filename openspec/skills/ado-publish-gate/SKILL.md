---
name: ado-publish-gate
description: Yes/no gate before any Azure DevOps write or git push. Use when creating or updating a PR, posting or resolving PR comments, pushing, moving/creating work items or bugs, or any other publish to ADO. Also use it before every action that would create, update, delete, move, link, vote, complete, or otherwise change data in Azure DevOps or on a git remote. Required by pr-create, pr-review-comments, and azure-devops writes.
---

# ADO publish gate

Stop before every publish. A subagent never publishes; it returns a gate payload to the parent.

Publishes include: `git push`, PR create/update, PR comment, thread resolve, work-item create/update/move, bug create, attaching reviewers or links.

## Mutations

That list is the common case, not the boundary. If an action would change stored data, it is a publish and it gets a gate. Creating, updating, deleting, moving, linking, voting, completing, abandoning, queuing a pipeline, editing a wiki, or moving a remote git ref all count. Reads, local file edits, and local commits do not. They have not changed shared data.

The user is approving one concrete change to one resource. Each mutation is its own numbered gate, even when one task needs several. A push, a new PR, and a work-item update are three gates. Do not hide a second write inside the first.

Every gate names the resource and the effect before the numbered lines:

- **Resource** -- the thing that already exists, or the collection something is being added to. Kind plus the ids that locate it: org, project, repo or board, and the PR, work item, thread, branch, wiki page, pipeline, or other id.
- **How** -- change or addition, in plain language. Which field or child, from what to what when both exist, or what is created, removed, linked, attached, or moved.

A subagent's payload to the parent includes those two lines. The parent shows them. Do not run any gated action until the user approves that gate.

Words that will be posted as a comment, reply, PR description, or work-item note are not summarized under How. Those words follow the verbatim rule in Gate.

Shape, not a script:

- Resource: work item 14992 on the {board project} board. How: change System.State from Active to Resolved.
- Resource: PR 4182 in {project}/{repo}. How: add {reviewer display name} as an optional reviewer.
- Resource: origin ref refs/heads/feat/14992-Admin-Order. How: update that ref from abc123 to def456.

## Gate

For each pending publish, show a numbered gate:

1. **What** will be sent (quote the exact title, comment body, push ref, work-item patch, or thread resolve).
2. **Why**
3. **Proof** it is right (file/diff, thread quote, work-item id, identity lookup).
4. **Skill payload** when another skill named fields (see below).

**For any text that will appear under the user's ADO identity** -- PR comments, replies, PR descriptions, work-item notes -- show the exact verbatim text that will be posted, word for word, so the user can verify the tone, politeness, and accuracy before it goes out. Do not paraphrase or summarize. The gate IS the final draft.

Wait for an explicit yes (`yes`, `Yes to Gate N`, `publish`, `publish them`). Then do only the approved gates.

## Payloads other skills must include

**pr-create** — every time:

- proposed title
- proposed reviewers and each one's status (`optional` or `required`)
- PR description
- linked work item #
- any other links

**pr-review-comments** — every comment, reply, or resolve:

- PR id
- mode (`own-pr` / `review-others` / `resolve-threads`)
- section (for `review-others`: top-2 / other-problems / nits)
- body or "resolve thread {id} because {quote}"

**azure-devops** / push — the REST or git command in human form, with ids and targets.

## After approval

Execute with `azure-devops` (PAT from env). Confirm the URL or id that landed.

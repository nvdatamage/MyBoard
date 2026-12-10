# Spec Delta

## ADDED Requirements

### Requirement: Wounded pipelines refresh is scoped
A refresh of Wounded pipelines SHALL read build definitions only for saved projects, with latest builds included, and SHALL NOT read pull requests or comment threads.

#### Scenario: Pipelines skip git
- **WHEN** the user refreshes Wounded pipelines
- **THEN** the refresh reads latest builds for saved projects and does not read pull requests or comment threads

### Requirement: Wounded pipelines check is independent
On a full load, Wounded pipelines SHALL dim and show a loading mark until its own read finishes, then show its check and count. Ready to merge, Review code, Comments on my PRs, and Replies to my reviews SHALL become ready on the existing pull-request then thread schedule and SHALL clear their checks together. Wounded pipelines SHALL NOT join that shared gate.

#### Scenario: Pipelines still loading
- **WHEN** pull requests and threads have been read and the wounded-pipelines read has not
- **THEN** the four pull-request tabs can show counters while Wounded pipelines still shows a loading mark

#### Scenario: Pipelines ready later
- **WHEN** the wounded-pipelines read finishes after the other tabs' checks have cleared
- **THEN** only Wounded pipelines shows its check, then its counter

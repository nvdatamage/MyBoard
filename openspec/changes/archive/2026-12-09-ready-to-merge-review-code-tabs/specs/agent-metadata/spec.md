# Spec Delta

## MODIFIED Requirements

### Requirement: Tab mode
Needs my review SHALL use `Mode: review-others`. Comments on my PRs SHALL use `Mode: own-pr`. Replies to my comments SHALL use `Mode: resolve-threads`. Review code SHALL use `Mode: own-pr` when the current user created the pull request and `Mode: review-others` otherwise. Ready to merge SHALL use `Mode: none` and SHALL include the sentence "The user will say what to do with this approved pull request." A Ready to merge card SHALL still show no creator name or creator icon.

#### Scenario: Teammate pull request
- **WHEN** the user copies a Review code card created by someone else
- **THEN** the paste contains `Mode: review-others`

#### Scenario: Own team pull request
- **WHEN** the user copies a Review code card the current user created
- **THEN** the paste contains `Mode: own-pr`

#### Scenario: Approved pull request
- **WHEN** the user copies a Ready to merge card whose creator is Casey
- **THEN** the paste contains `Mode: none`, `Author: Casey`, and "The user will say what to do with this approved pull request.", and the card shows no creator name

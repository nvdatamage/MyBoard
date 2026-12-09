# Spec Delta

## REMOVED Requirements

### Requirement: Review not started
**Reason**: "Needs my review" is removed because it duplicates "Open PRs".
**Migration**: "Open PRs" can include a direct reviewer assignment through "Include all PRs I am tagged in", without requiring vote 0 or the absence of a comment.

### Requirement: Started reviews and indirect tags stay off the tab
**Reason**: The tab that used this omission rule is removed.
**Migration**: A group reviewer still does not count as a tag on "Open PRs". A declined review stays off that added set. Vote and comment no longer remove a tagged pull request from "Open PRs".

### Requirement: Pull request card
**Reason**: The tab's cards are removed with the tab.
**Migration**: A tagged pull request shown on "Open PRs" uses that tab's card.

### Requirement: Card opens the pull request
**Reason**: The tab is removed.
**Migration**: Activating an "Open PRs" card still opens the pull request in a new browser tab.

### Requirement: Newest pull request first
**Reason**: The tab is removed.
**Migration**: "Open PRs" keeps its own card order.

### Requirement: Creator on the card
**Reason**: The tab is removed.
**Migration**: "Open PRs" cards still show the creator's name and icon.

### Requirement: No pull-request text link
**Reason**: The tab is removed.
**Migration**: "Open PRs" cards still omit "Open this pull request in Azure DevOps".

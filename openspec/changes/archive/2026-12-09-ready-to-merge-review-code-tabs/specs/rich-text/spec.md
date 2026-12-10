# Spec Delta

## MODIFIED Requirements

### Requirement: Pull request card shows the description
A Ready to merge card SHALL show the pull request description under the title when it contains non-whitespace text, limited to three lines. A description that is empty or only whitespace SHALL add no preview.

#### Scenario: Description present
- **WHEN** a pull request on Ready to merge has a description of `## Summary` followed by a blank line and `Ships the fix`
- **THEN** the card shows a heading Summary and the line Ships the fix, and does not show the hash marks

#### Scenario: Empty description
- **WHEN** a pull request description is empty or whitespace
- **THEN** the card shows no description preview

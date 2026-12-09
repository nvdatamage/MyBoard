# rich-text Specification

## Purpose

Renders comment bodies and pull request descriptions as a sanitized HTML or Markdown preview.

## Requirements

### Requirement: HTML body renders as HTML
A comment body or pull request description is HTML when the trimmed text starts with a known HTML tag and also contains a closing tag, a second tag, or `/>`. Known tags are p, div, span, br, ul, ol, li, a, table, h1 through h6, pre, code, blockquote, img, strong, em, b, and i. An HTML body SHALL render as formatted HTML, and its tags SHALL NOT appear as literal source.

#### Scenario: Paragraph markup
- **WHEN** the body is `<p>Keep returnUrl.</p>`
- **THEN** the preview shows "Keep returnUrl." and does not show the tags

#### Scenario: Prose that mentions a tag
- **WHEN** the body is `See <div> in the note`
- **THEN** the preview shows the text and does not treat the body as an HTML document

### Requirement: Other bodies render as Markdown
A body that is not HTML SHALL render as GitHub-flavored Markdown. A plain sentence SHALL stay that sentence. Markdown markers SHALL NOT remain visible when they mark emphasis, a heading, a list, a link, or a fenced code block.

#### Scenario: Emphasis
- **WHEN** the body is `**Keep** returnUrl.`
- **THEN** the preview emphasizes Keep and does not show the asterisks

#### Scenario: Plain sentence
- **WHEN** the body is `Please keep returnUrl.`
- **THEN** the preview shows that sentence

#### Scenario: Fenced code
- **WHEN** the body is a fenced code block containing `<p>hi</p>`
- **THEN** the preview shows that source as code text and does not render it as a paragraph

### Requirement: Comment modal shows the full preview
The comment modal SHALL show each human comment as its full formatted preview.

#### Scenario: Open a formatted comment
- **WHEN** the user opens a comment whose body is `**Keep** returnUrl.`
- **THEN** the modal shows the full emphasized preview

### Requirement: Comment card shows a short preview
The comment card SHALL show a formatted preview of the comment it attributes to the author, limited to three lines, with any further lines hidden.

#### Scenario: Long comment on the card
- **WHEN** a comment card's comment formats to more than three lines
- **THEN** the card shows only three lines of the preview

#### Scenario: Rest of the comment
- **WHEN** the user opens that card's modal
- **THEN** the modal shows the lines the card hid

### Requirement: Pull request card shows the description
An Approved PRs card and a Needs my review card SHALL show the pull request description under the title when it contains non-whitespace text, limited to three lines. A description that is empty or only whitespace SHALL add no preview.

#### Scenario: Description present
- **WHEN** a pull request on either tab has a description of `## Summary` followed by a blank line and `Ships the fix`
- **THEN** the card shows a heading Summary and the line Ships the fix, and does not show the hash marks

#### Scenario: Empty description
- **WHEN** a pull request description is empty or whitespace
- **THEN** the card shows no description preview

### Requirement: Titles and code stay literal
Pull request titles, work item titles, and the code selection SHALL be shown as literal characters, including Markdown and HTML characters.

#### Scenario: Markdown in a title
- **WHEN** a pull request title is `Fix **login**`
- **THEN** the card shows those characters, including the asterisks

#### Scenario: Markdown in the code selection
- **WHEN** the code selection contains `# heading`
- **THEN** the modal shows those characters in the code block and does not turn them into a heading

### Requirement: Unsafe markup is removed
A preview SHALL omit script elements, event-handler attributes, and any URL that uses the javascript scheme. Safe text around that markup SHALL still appear.

#### Scenario: Script element
- **WHEN** the body is `<script>alert(1)</script><p>Keep</p>`
- **THEN** the preview shows Keep and contains no script element

#### Scenario: Javascript URL
- **WHEN** the body is `<a href="javascript:alert(1)">x</a>`
- **THEN** the preview contains no javascript URL

### Requirement: Preview links open a new tab
A preview link whose URL is http or https SHALL open that URL in a new tab. Activating that link SHALL NOT run the card's own action.

#### Scenario: Markdown link
- **WHEN** the body contains a Markdown link to `https://dev.azure.com/example`
- **THEN** the preview links to that URL and the link opens a new tab

#### Scenario: Link inside a card
- **WHEN** the user activates that link on a card
- **THEN** the card's own action does not run

### Requirement: Images stay in the preview
An image with an http or https URL SHALL render inside the preview and SHALL NOT overflow its width. An image with any other URL scheme SHALL NOT render.

#### Scenario: Remote image
- **WHEN** the body contains an image whose URL is https
- **THEN** the image renders and stays within the preview width

#### Scenario: Unsafe image URL
- **WHEN** the image URL uses the javascript or data scheme
- **THEN** the preview does not render that image

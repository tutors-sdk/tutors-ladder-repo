---
icon:
  type: emojione:owl
  color: warning
---

# An icon beats an image

This folder holds both `my-note.png` and an `icon` in frontmatter. `Card.vto` checks the icon
first, so the owl is drawn and the image is never referenced. Remove the frontmatter and the
image appears.

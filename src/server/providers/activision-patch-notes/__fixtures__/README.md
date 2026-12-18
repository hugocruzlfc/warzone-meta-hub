# Fixtures

`patch-index.html` and `patch-page.html` are **synthetic**: they mirror the structure observed on callofduty.com/patchnotes (release headings, a WEAPONS section, per-category headings, per-weapon tables with `Pre-patch → Post-patch`, spacer cells, list-only adjustments) but the weapon values are made up. They were not captured from the live site.

To check the parser against the real pages, save them locally and run the tests against them:

```bash
curl -A "WarzoneMetaHubBot/0.1" -o /tmp/patch-page.html \
  "https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes"
```

Do not commit full copies of third-party pages; keep real captures out of the repository.

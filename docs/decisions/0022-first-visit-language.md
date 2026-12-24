# 0022. Open in the language of the browser on a first visit

- Status: accepted
- Date: 2026-12-24
- Proposed by: the AI tool, after following the beginner route on the published site
- Accepted by: owner, in chat on 2026-12-24

## Context

Decision 0004 opened the site in English unless the visitor had chosen Spanish. The only way to change it was a small button with the text "EN", which names the current language and does not say what it does. A newcomer who does not read English had to find it before reading anything.

## Decision

1. Without a saved choice, the site and the credits page open in Spanish when the first language of the browser is Spanish of any country, and in English otherwise.
2. A saved choice always wins. The key `data-engineer-fieldnotes.lang.v1` and its values do not change. The site saves a language only when the visitor presses the button.
3. The button shows the language it switches to, written in that language: "Español" or "English".

## Alternatives considered

- Asking for the language on the first screen. Rejected because it adds a step before the content for everyone.
- Using Spanish when it appears anywhere in the browser list. Rejected because a person who puts English first prefers English.
- Keeping the short codes. Rejected because "EN" can mean the current language or the one it switches to.

## Consequences

Easier: a Spanish reader starts without looking for a button. Harder: a returning visitor with a Spanish browser who read in English and never pressed the button now sees Spanish, and has to press "English" once. The rule is written twice, in `src/app/store.js` and `src/scripts/credits.js`, because the credits page does not load the app, and `tests/browser-language.test.mjs` checks both. To undo, return `en` when nothing is saved.

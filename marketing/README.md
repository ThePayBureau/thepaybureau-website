# Weekly marketing pack

One approval publishes a pack to the website and then emails it. Nothing runs without that approval, and it is **switched off** until `MARKETING_MODE` says otherwise.

This repository is public. Drafts, results and logs can be read by anyone, so they never hold names, addresses, keys, unreleased features or internal work.

## What a pack is

A pull request that only adds or changes:

- `src/content/updates/<name>.md`: a What's new post
- `src/pages/roadmap.astro`, or a `help` or `faq` page
- `public/assets/img/updates/<name>.png`, `.jpg` or `.webp`: screenshots with made-up data
- `marketing/emails/<date>.md`: the email, if there is one

```
---
subject: Hand over a colleague's payrolls in one go
preview: Cover sickness and holidays without changing each payroll.
---
Hello,

A paragraph, with **bold** and [links](https://www.bureauflow.co.uk/updates).

## A heading

- A bullet
```

Links may only go to BureauFlow. The company details and unsubscribe link are added automatically. The date must be within the last six days.

## How it runs

1. Someone starts **Actions > Publish pack** with the pull request number, its full commit reference and the most people the email may go to.
2. `check.mjs` refuses anything that isn't a clean pack, and shows what is being approved on the run page.
3. The run waits. Only the reviewer named on the `publish` environment can approve it.
4. `publish.mjs` repeats every check, moves `main` to exactly that commit, waits for the live site, then sends the email. The result is added to the pull request.

For any other change to the website, choose **other website change**. It can't send an email.

| If this happens | It does this |
|---|---|
| The pull request or the website changed after approval | Stops, and needs a fresh approval |
| The list has more people than approved, or over 900 | Sends nothing |
| Someone opted out in HubSpot or Resend | Leaves them out |
| Resend already has an email for that pack | Sends nothing |
| Resend doesn't confirm it accepted the email | Says so and never tries again. Look in Resend first |
| It stops after the website is published | Start it again with the same details: it skips to the next step |

If it stops after making a draft in Resend, look at that draft and delete it there before starting again.

## Settings on the `publish` environment

Only the operator enters or changes these.

| Name | Kind | What it is |
|---|---|---|
| `MARKETING_MODE` | Variable | `off` (also when missing), `practice` (one email to the practice address, website untouched) or `live` |
| `PUBLISH_DEPLOY_KEY` | Secret | The only key allowed to update `main` |
| `HUBSPOT_TOKEN` | Secret | Read-only: `crm.lists.read` and `crm.objects.contacts.read` |
| `RESEND_API_KEY` | Secret | From the marketing Resend account, never the app's |
| `PRACTICE_ADDRESS` | Secret | The one address practice runs go to |

The environment needs: a required reviewer, no administrator bypass, and deployment from `main` only. `main` needs a ruleset that restricts updates, with deploy keys as the only bypass. Resend needs two segments, `Product updates` and `Practice`.

An opt-out in Resend is always respected here, but it isn't copied to HubSpot. The result says how many there are, so mark them in HubSpot too.

## Tests

`node --test "marketing/bin/*.test.mjs"` uses pretend HubSpot, Resend and GitHub services, and contacts nobody.

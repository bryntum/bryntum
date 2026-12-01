# Contributing to Bryntum

Thanks for considering a contribution. Bug reports, feature requests and pull requests are all welcome, and this page
explains what happens to each of them.

Before anything else, two things are worth knowing about this repository:

* It is the **issue tracker for all Bryntum products**, free and paid alike.
* It holds the **source of the Community edition only**, and that source is a published copy. Development happens in
  Bryntum's internal repository.

## How this repository works

Every night that has changes to carry, a job builds the Community edition from Bryntum's internal repository and
commits the result here, into `lib/`. The flow is one-way: nothing written here flows back on its own, and the next publish overwrites whatever is
in the files it owns.

That has one consequence worth stating outright: **a pull request cannot be merged into this repository**. It would
survive until the next nightly publish and then disappear.

We still want your pull requests. This is what happens to an accepted one:

| Step | Who | What happens |
|:--|:--|:--|
| 1 | You | Open an issue, then a pull request against `main` |
| 2 | Bryntum | Review it here, in the pull request thread |
| 3 | Bryntum | Apply the change in the internal repository, with a test where the change needs one, crediting you in the commit |
| 4 | Bryntum | A second developer reviews that change internally and merges it |
| 5 | Automation | The next nightly publish brings it into `lib/`, and credits you |
| 6 | Automation | Your pull request is closed, with a comment linking the publishing commit |

One thing is worth knowing before you start: **this takes days, not hours.** Your issue is labelled `resolved` on the
day the change is merged internally, but the code only reaches `lib/` with that night's publish, and your pull
request closes after that. Seeing `resolved` on the issue while `lib/` still holds the old code is expected, not a
mistake.

### How you are credited

A publish is a single commit, written by a job rather than by hand. You are not anonymous in it:

* **As a co-author of the commit.** It carries a `Co-authored-by:` trailer with your name and address, so GitHub
  shows you on the commit and counts it towards your contribution graph
* **In the commit message.** The line describing your change ends with `(thanks @your-handle)`
* **In the release changelog**, the same `(thanks @your-handle)`, as a link to your GitHub profile, on
  [bryntum.com](https://bryntum.com/)
* **In the threads.** The issue and the pull request keep the whole discussion, and the comment that closes your pull
  request links the commit that published your code

You do not have to configure anything for this. We take your handle from the pull request and build the trailer from
your GitHub account, using the `users.noreply.github.com` address so that your own address is never copied into a
public commit message. Whatever address you commit with locally is fine.

## Ways to contribute

| | How |
|:--|:--|
| 🐛 **Report a bug** | [Open an issue](https://github.com/bryntum/bryntum/issues/new/choose) using the bug report template |
| 💡 **Request a feature** | [Open an issue](https://github.com/bryntum/bryntum/issues/new/choose) using the feature request template |
| 🔧 **Fix something in `lib/`** | Open an issue, then a pull request, see [Pull requests](#pull-requests) |
| 💬 **Help other users** | Answer questions on the [open issues](https://github.com/bryntum/bryntum/issues) |
| ⭐ **Spread the word** | Star this repository so others find it |

## Reporting issues

Issues for **all** Bryntum products belong here, whichever edition you use. Only the source differs: this repository
carries the Community edition, so a bug in a Core or Enterprise feature is reported here but fixed internally.

Before opening one:

1. **Search the [existing issues](https://github.com/bryntum/bryntum/issues).** The fix may already be in the
   internal repository and waiting for the next publish.
2. **Reproduce it.** The best report comes with a reproduction in one of the [online demos](https://bryntum.com/examples/)
   or a small self-contained test case. A report that can be reproduced in minutes gets fixed far sooner than one
   that has to be guessed at.
3. **Say which version and browser** you are on, what you expected, and what happened instead.

Usage questions are welcome here as well. Open an issue for those too, and say up front that it is a question rather
than a bug report. Answers come from whoever has time, Bryntum staff and other users alike, so there is no promised
response time. The [documentation](https://bryntum.com/docs/) and the [online demos](https://bryntum.com/examples/)
answer most of them faster.

## Pull requests

### Before you start

**Open an issue first, always**, and wait for a reply before you write the patch. Every change we take needs one:
the changelog entry for your fix is built from the issue, and the automation that follows your contribution through
to the publish has nothing to track without it. It also saves you from writing a patch that duplicates work already
done internally, or one that changes behaviour we have to keep for compatibility.

A typo or a one-line fix needs an issue too, but very little in it: what is wrong, and where.

### What you can change

| | |
|:--|:--|
| ✅ `lib/` | The Community edition sources. This is what most pull requests are for |
| ✅ `examples/` | The Angular, React and Vue demos. Fixes to a demo are ported the same way |
| 🚫 `README.md`, `LICENSE`, `CONTRIBUTING.md`, `tsconfig.json`, `.gitignore` | Generated by the publish and overwritten every night. Suggest changes to them in an issue instead |

Everything the publish owns is overwritten every night, `lib/` and `examples/` included. That is not a reason to leave
them alone: it is why a change has to be ported rather than merged, and the ported version is what comes back the
following night.

Code of the Core and Enterprise editions is not in this repository, so it cannot be patched here. If your fix belongs
there, open an issue describing it and we will take it from there.

Two parts of `lib/` need care. `lib/Engine` and `lib/ChronoGraph` are TypeScript, everything else is JavaScript; see
[Working with the code](#working-with-the-code). `lib/ChronoGraph` is also the one place a pull request cannot be
taken from, because it is published from a separate repository rather than from the suite. Open an issue for anything
there.

### Code style

Match the code around your change. A few conventions that run through the whole codebase:

* Four-space indentation, single quotes, semicolons
* One `const` block per scope, with the colons of object literals aligned
* CSS class names are prefixed `b-`, sizes are in `em` rather than `px`, and `!important` is not used
* Never insert untrusted data into the DOM unencoded: use `StringHelper.encodeHtml()` or `StringHelper.xss()`
* Inside a class that mixes in `Delayable`, use `this.setTimeout()` / `this.setInterval()` rather than the native
  functions, so pending calls are cleaned up when the widget is destroyed

### A good pull request

* **One change per pull request.** Separate fixes are separate pull requests
* **Links the issue** it fixes
* **Explains the problem, not only the patch.** What goes wrong, under which conditions, and why the change fixes it
* **Leaves unrelated code alone.** Reformatting, renames and drive-by cleanups make a change hard to review and hard
  to port
* **Says how to verify it.** The test suite is not published here; we add the test when porting the change, and your
  reproduction steps are what it is built from

## Working with the code

The published sources are plain ES modules and need no build step, with one exception: Scheduler, Gantt, Calendar and
Task Board build on the scheduling engine in `lib/Engine`, which is TypeScript, as is the part of ChronoGraph it uses
in `lib/ChronoGraph`. Compile it before running those products from `lib/`. Grid does not need it.

```bash
git clone https://github.com/bryntum/bryntum.git
cd bryntum
npx -p typescript@3.8 tsc
```

TypeScript 3.8 is deliberate; newer versions report type errors in Engine. The compiled modules are written next to
their sources and are git-ignored.

Each demo under `examples/<Product>/<framework>/<demo>` is a standalone app that installs the Community edition from
npm, so it runs on its own:

```bash
cd examples/Scheduler/react/basic
npm install
npm start
```

There is no package manifest at the root, no test suite and no build script in this repository. Those live in the
internal repository, along with the Core and Enterprise sources.

## Licensing of your contribution

**There is no contributor license agreement to sign.** Contributions come in under the same license the repository
goes out under: the [MIT license](./LICENSE).

By opening a pull request you confirm that you wrote the code, or otherwise have the right to submit it, and that it
may be used under that license.

One thing to be aware of before you contribute: the Community edition is also the foundation of the paid Core and
Enterprise editions, so code contributed here ends up in Bryntum's commercial products as well. The MIT license
permits that, and we would rather you knew it up front than found out later.

## Questions

| | |
|:--|:--|
| 💬 Usage questions, bugs and feature requests | [GitHub issues](https://github.com/bryntum/bryntum/issues) |
| 🎫 Support for a commercial edition | [Bryntum Forum](https://forum.bryntum.com/), for licence holders |
| 📚 Documentation | [bryntum.com/docs](https://bryntum.com/docs/) |
| 🏢 Licensing and commercial editions | [Contact us](https://bryntum.com/contact) |

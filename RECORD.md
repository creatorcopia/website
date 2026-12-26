# The Creatorcopia record, format 1

One work, one record. It says what the work is, what you can do with it and where to get it. Any site or program may read or write this format, with or without Creatorcopia.

```json
{
  "id": "the-dawn-of-time",
  "title": "The Dawn of Time",
  "maker": "Joseph Sack",
  "kind": "Game",
  "about": "You start as a caveman, live and die, and wake up in a later age.",
  "license": "MPL-2.0",
  "home": "https://creatorcopia.com/#work-dawn",
  "source": "https://github.com/creatorcopia/dawn-of-time",
  "tags": ["history", "role-playing"]
}
```

| Field | Needed | What goes in it |
|---|---|---|
| `id` | yes | Short name in lowercase letters, numbers and dashes. Never changes. |
| `title` | yes | The name people know it by |
| `kind` | yes | Software, Game, Film, Music, Hardware, Art or Writing |
| `about` | yes | One or two plain sentences, up to 300 characters |
| `license` | yes | The license's [SPDX name](https://spdx.org/licenses/), such as `AGPL-3.0-or-later`. If parts have different licenses, put the main one first and join them with `AND`: `AGPL-3.0-only AND CC-BY-SA-4.0`. |
| `home` | yes | Web address where people can learn about it or get it |
| `maker` | for your own work | The name you want credited |
| `source` | software and games | Web address of the source code |
| `version` | no | Current version |
| `runs` | no | Where it works: Windows, Mac, Linux, Android, iPhone, Web |
| `similar` | no | Well-known products that do a similar job |
| `tags` | no | Up to 14 words people might search for |
| `from` | no | The `id` or web address of each work this one was built from |
| `files` | no | Downloads. Each has a `url` or `magnet` link, a `sha256` fingerprint and a `size` in bytes. |
| `help` | no | What the work still needs. See [Asking for help](#asking-for-help). |
| `key`, `sig` | not used yet | Kept for signed records, so anyone can check who published a work. The method will be set in a later format. |

A catalog is a file with `format`, `name`, `updated` and a list called `works`. Programs must ignore fields they don't know.

## Asking for help

`help` is a list. Each line shows up on the [Help build](https://creatorcopia.com/#help) page.

```json
"help": [
  {"skill": "Translation", "need": "Put the menus in Spanish", "more": "About 200 short lines of text."}
]
```

- `skill`: Code, Design, Art, 3D, Sound, Writing, Translation or Testing
- `need`: the job in a few words, up to 80 characters
- `more`: one or two sentences, up to 200 characters. You can leave it out.

If `source` is a GitHub address, "Offer to help" opens a new issue there. Take a line out once the job is done.

## Rules for works in `catalog/works.json`

- You made it, or it is openly licensed.
- It is free to take: no price, paywall, subscription, paid upgrade or ads.
- Software and games use the AGPL, or the MPL when the AGPL can't work. Films, music, art and writing use CC BY-SA. Hardware uses CERN-OHL-S.
- Each part gets the license made for it. A game's code goes under the AGPL and its art and music under CC BY-SA. Don't offer the same part under both, and say in the project's README which license covers which files.
- While a work is listed, every new version its maker releases is open too. This covers that work, not the maker's other projects.
- A maker can take a work off the list at any time. After that, their new versions are up to them. Copies already shared stay open, and so does anything other people added.
- If a listed work gets a closed version, the listing comes down.
- These rules cover what is listed here. Away from Creatorcopia, the license decides: anyone may sell or use a work commercially, as long as the work they took stays open, with their changes to it.
- Nobody can pay for placement, and records carry no scores.

## Add yours

Add a record to `catalog/works.json`, run `node tools/check.mjs`, and open a pull request. If you don't use Git, [open an issue](https://github.com/creatorcopia/website/issues/new?title=Add%20my%20work) with the same details. A person reads every submission.

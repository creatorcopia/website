# Creatorcopia

An open commons for software, games, film, music, machines and ideas. Take a copy, make something new, pass it on.

This is an early preview of the website. Apart from The Dawn of Time, the works and creators shown are samples. The game's code is in its own repository: [dawn-of-time](https://github.com/creatorcopia/dawn-of-time), under the Mozilla Public License 2.0. Sign-in, downloads, saving, export and peer-to-peer sharing are not connected yet.

## What belongs in the library

Creatorcopia is non-commercial. Nothing on it is for sale. That is a rule for the platform, not for the works: away from here, anyone may use or sell them under their licenses.

- Everything is free to take. No prices, paywalls, subscriptions, paid upgrades or ads, from anyone.
- Software and games come with their code under the AGPL, or the MPL when the AGPL can't work with what they are built on, such as Unreal Engine.
- Films, music, art and writing use CC BY-SA. Hardware uses CERN-OHL-S.
- A work with several parts uses one license for each part, such as AGPL for a game's code and CC BY-SA for its art and music.
- Anyone can take a work and use it anywhere. If they share or sell their version, the work they took from here has to stay open, with their changes to it.
- While a work is listed here, its maker keeps new versions of it open. A maker who wants to close a later version takes the work off the list first. Copies already shared stay open.
- People share only what they made, or what is openly licensed.

## Run it

Open `index.html` in a browser. There is nothing to install or build. Search needs a small web server, because browsers block pages opened from a folder from reading other files: run `python3 -m http.server` here and open the address it shows.

## What is here

- `index.html`: the whole site. Colors and fonts are set at the top under "BRAND SETTINGS".
- `catalog/`: the open catalog that the search reads. `works.json` holds works shared through Creatorcopia. `open-software.json` links to free software made by others.
- `free-alternative-to/`, `start.html` and `sitemap.xml`: written by `node tools/build-pages.mjs`. Edit `catalog/alternatives.json`, not the pages.
- `search-box.js`: the search box other websites can add with one line
- `RECORD.md`: the format for one work, on one page
- `tools/check.mjs`: checks the catalog files. Run `node tools/check.mjs`.
- `img/`: the 3D scenes and the picture shown when a link is shared
- `logo/`: the logo for dark, light and one-color backgrounds, plus the app icon
- `fonts/`: Sora and Instrument Sans, both under the SIL Open Font License

## Search

Search runs in the visitor's browser. The page downloads the catalog and looks through it there, so search words are not sent to Creatorcopia. Results are sorted by how well they match the words. There is no paid placement and nothing is counted or voted on. The links under the results open other search engines, which do receive the words.

Listings in `open-software.json` come mostly from the public Ubuntu 24.04 software listing. Being listed does not mean a project is part of Creatorcopia or endorses it.

## The mark

A flame inside an open ring lights an identical flame outside it. Sharing takes nothing from the first flame, and the ring never closes.

## License

The website code (`index.html`) is under the GNU Affero General Public License v3.0. See `LICENSE`.

The AGPL does not cover the pictures in `img/`, including The Dawn of Time artwork, or the logo. Their licenses have not been chosen yet and will be listed here. A license for the catalog files has not been chosen yet either. The fonts keep their own SIL Open Font License.

Supported by Subversivetek Inc., a North Carolina nonprofit corporation.

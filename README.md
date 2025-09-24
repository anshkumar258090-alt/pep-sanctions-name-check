# AML name screening against a watchlist you provide (runs in your browser)

Screen a name against your own list with aliases and a date-of-birth check, and see exactly why each hit scored what it did.

## Usage

Open `index.html` through any static server. ES modules do not load from `file://`, so from the repository folder:

```bash
cd pep-sanctions-name-check
python -m http.server 8000
# then open http://localhost:8000
```

Everything runs in the browser and nothing is uploaded. To host it, publish the repo with GitHub Pages (Settings, Pages, deploy from the main branch).

## Usage

The logic lives in `src/core.js` and has no DOM dependency, so you can import it into your own page or bundler too:

```js
import { screenName } from "./src/core.js";

const result = screenName(
  "Ivan Petrov",
  [
    {
      "name": "Ivan Petrovich Petrov",
      "aliases": [
        "Vanya Petrov"
      ],
      "dob": "1970-03-04",
      "list": "example-list"
    },
    {
      "name": "Jane Roe",
      "aliases": [],
      "dob": null,
      "list": "example-list"
    }
  ],
  0.88,
  "1970-03-04",
);
console.log(result);
```

## Under the hood

- Normalises names (accents, case, punctuation, titles) and compares each word and the whole name with Jaro-Winkler.
- Checks the main name and every alias on an entry and keeps the best score.
- If both sides have a date of birth, an exact match adds 0.05 to the score, and a year that is more than a year apart lowers it by ten percent.
- Returns hits at or above the threshold (0.88 by default), best first, each with the alias that matched and the reasons.

## What it does not do

- No list ships with this. Use data you are entitled to use and keep it current.
- Fuzzy matching produces false positives by design. A human decision is expected for every hit.
- This is a learning and prototyping tool, not a compliance product, and it does not replace a screening vendor.

## Running the tests

Run `node --test`. The cases in `test/cases.json` come from published examples where those exist and from hand-checked values otherwise.

## Beyond this repo

Screening needs a trustworthy name and date of birth. FaceOnLive's ID document recognition SDK reads them from the document, and its liveness and face recognition SDKs confirm the person is present.

[FaceOnLive](https://faceonlive.com) · [GitHub](https://github.com/FaceOnLive)

## License

MIT, see [LICENSE](LICENSE).

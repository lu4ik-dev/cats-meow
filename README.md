<div align="center">
  <img src="public/hero.webp" alt="A dark gray Persian sitting with a Russian Blue and a Bengal" width="720">
  <h1>Cat's Meow</h1>
  <p>Answer questions about everyday life and find the cat breed that best matches your personality.</p>
  <p><strong>100 questions · 10 personality traits · 60 illustrated breeds</strong></p>
  <p><a href="#quick-start">Quick start</a> · <a href="https://lu4ik-dev.github.io/cats-meow">Web Site</a> · <a href="#local-editor">Local editor</a> · <a href="#source-layout">Source layout</a></p>
</div>

## About

Cat's Meow is a personality quiz and an illustrated guide to cat breeds. Your answers about habits, friendships, and downtime make up a ten-trait profile. The quiz compares that profile with 60 breed profiles and picks the closest match.

**My result** shows your radar chart, a breed portrait, and a shareable card. In the breed guide, you can search by name or temperament, filter by rarity, and read about each breed's appearance and behavior.

The site opens in English on a first visit. Use the language picker to switch to Russian. Your browser remembers the selected language, your in-progress answers, and your latest result.

## Quick start

**Requirements** — Node.js 22.12 or later and npm. Download and unpack the source archive, or clone the repository using the HTTPS URL from GitHub's **Code** menu. Open a terminal in the folder containing `package.json` and `package-lock.json`.

```bash
npm ci
npm run dev
```

Open the **Local** URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). If Vite reports an existing development server for this project, use the URL in that message. Press **Ctrl+C** in the server terminal to stop it.

### Build and preview from source

```bash
npm run build
npm run preview
```

The build writes the site to `dist/`. The preview server prints its local URL, usually [http://localhost:4173](http://localhost:4173).

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the dependencies pinned in `package-lock.json`. |
| `npm run dev` | Starts the development server. |
| `npm run build` | Builds the site into `dist/`. |
| `npm run preview` | Serves the built site locally. |
| `npm run editor` | Starts the local editor server. |
| `npm run editor -- --prepare` | Generates `editor.html` so it can be opened directly. |

## Local editor

The editor updates JSON files in `src/data/` and images in `public/cats/`. You can run it in a second terminal alongside the development server.

```bash
npm run editor
```

Open [http://127.0.0.1:4174/editor.html](http://127.0.0.1:4174/editor.html). The editor interface is in Russian. Its tabs correspond to the data files they edit.

- **Questions and breeds.** Select the file and find the record in the list. Use the add button below the list to create a template, fill in both language versions, and save the file.
- **Full JSON.** Use the view toggle above the editor to open the entire file. Edit the JSON and save it from the same toolbar.
- **Images.** Open a breed record and upload a JPEG, PNG, WebP, GIF, or AVIF file of up to 8 MB. Uploading an image immediately replaces the portrait for an existing breed. For a new breed, saving the record applies the image. Remove an old image from the file panel after it has been detached from all breed records.

### Open the editor directly

Run `npm run editor -- --prepare`, then open the generated `editor.html` from the project root in Chrome or Edge. Use the folder picker, select the project root, and grant write access. The editor then opens `src/data/` and `public/cats/` inside the selected folder. The source includes the editor template, and the generated HTML stays in your local checkout.

## Source layout

| Path | Contents |
| --- | --- |
| [`index.html`](index.html) | Site entry point and metadata. |
| [`src/App.jsx`](src/App.jsx) | Routing, language selection, quiz progress, and result storage. |
| [`src/Result.jsx`](src/Result.jsx) | Result card and radar chart. |
| [`src/data/questions.json`](src/data/questions.json) | Quiz prompts, answer choices, and trait weights. |
| [`src/data/breeds.json`](src/data/breeds.json) | Breed names, descriptions, tags, and personality profiles. |
| [`src/data/content.json`](src/data/content.json) | English and Russian interface copy under `en` and `ru`. |
| [`src/data/algorithm.json`](src/data/algorithm.json) | The trait list and a description of the matching algorithm. |
| [`src/data/app.config.json`](src/data/app.config.json) | Data source and browser storage settings. |
| [`public/cats/`](public/cats/) | WebP breed portraits. |
| [`scripts/editor.mjs`](scripts/editor.mjs) | Local editor server and entry file generator. |

## How matching works

Each answer contributes weight to one or more traits. Scores are normalized to a 0–100 scale and displayed on the radar chart. The match percentage represents how close the full score profile is to the selected breed's profile. Cards from earlier quiz versions display their original scores.

The public site runs in the browser with **React** and **Vite**. It uses **Font Awesome** icons and the **Manrope** and **Unbounded** typefaces. A shared card carries the selected name, breed identifier, and scores in its URL, so it opens on another device without an account.

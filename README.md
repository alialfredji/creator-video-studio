# Creator Video Studio

One workspace for product videos, creator content, explainers, marketing and branded motion graphics. Work with an agent, start from an example, review in Remotion Studio and export an MP4.

**Modern Builder is one collection.** You can also work on software, physical products, services, educational content and other publications. Each video has its own saved settings.

## Start here

Install **Node 24 or newer** and **FFmpeg**. Then, in this folder:

```sh
npm ci
npm run doctor
npm start
```

The numbered menu opens a chosen project in Remotion Studio. The product/service/education examples need no accounts, API keys or paid services. The first render may download Remotion's headless browser. Modern Builder's portrait music has a separate setup step. Your own recordings stay local and are ignored by Git.

**New to this? Read [Getting started](docs/GETTING_STARTED.md).** You can ask your agent to handle the commands and just provide a brief, assets and feedback.

**See actual rendered frames in the [example gallery](docs/EXAMPLE_GALLERY.md).**

## Choose a starting point

| Example | What you can try | Needs |
|---|---|---|
| `software-launch` | Vertical software announcement | Nothing extra; fictional demo copy |
| `physical-product` | Square product introduction | Nothing extra; illustrative cup asset |
| `service-introduction` | Landscape service marketing | Nothing extra; fictional demo copy |
| `educational-explainer` | A three-scene explanation with animated steps | Nothing extra; silent by design |
| `recording-starter` | Your footage with timed captions | Your video, duration and checked captions |
| `modern-builder-sketch` | Character-led blue sketch explainer | `npm run setup:modern-builder` |
| `modern-builder-promo` | Newsletter promo with rotating phone | `npm run setup:modern-builder` |
| `workflow-film` | Authored cinematic workflow explainer | Bundled assets; setup can regenerate audio |
| `avatar-actions` | Builder character performance preview | Bundled artwork |

The neutral product examples share a simple template. They demonstrate independent identity, copy, images and formats; they are not three different cinematic styles or finished advertisements.

## Make it yours

```sh
npm run create -- my-first-video --from software-launch
npm run studio -- my-first-video
npm run still -- my-first-video --frame 30
npm run preview -- my-first-video
npm run verify -- my-first-video --preview
npm run render -- my-first-video
npm run verify -- my-first-video
```

Edit `projects/my-first-video/project.json`, or ask an agent to do it. Restart the Studio command after changing the manifest; its props are a snapshot. Files go into `out/my-first-video/`: preview, final MP4, stills and verification reports. Use a new project id to retain separate revisions; rendering the same project replaces its matching output.

## Useful guides

- [Getting started and setup choices](docs/GETTING_STARTED.md)
- [Creator playbook: use cases and prompts](docs/CREATOR_PLAYBOOK.md)
- [Recordings and captions](docs/RECORDINGS.md)
- [Architecture, project contract and agent workflow](docs/ARCHITECTURE.md)
- [Implementation plan and verification record](docs/IMPLEMENTATION_PLAN.md)
- [Source provenance and licenses](docs/SOURCES.md)
- [Brand profile template](brands/brand-template.md)

## What this version is

An agent-operated local workspace with one project catalog and command set. It uses Remotion's existing preview interface, not a new drag-and-drop editing application. Two source collections are preserved beneath the common workflow. The original MySocial examples remain opt-in with `npm run examples:archive`; some need missing media or adaptation and are not supported starter projects.

Automatic cutdowns, cloud rendering, paid generation integrations, publishing/scheduling and a browser project dashboard are future work. See the plan for acceptance criteria rather than treating those ideas as available features.

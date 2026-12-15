# 06 Content and media

All text is original, written for this prototype. The full scripts live in `src/content/pages.ts`.

| Page | Shows off | Interaction | Video file |
|---|---|---|---|
| Light through a prism (physics) | What-if simulation | Drag the lamp; swap glass for water or diamond | `prism.mp4` |
| The human heart (biology) | 3D desk model | Turn the model, follow the blood, change activity | `heart.mp4` |
| The Monkey and the Crocodile (story) | Branching story, character chat | Two choices; ask Monkey questions | `story.mp4` |

Each page has a short passage, suggested tutor questions with a source line, three quiz questions and a recap.

## Adding the sample videos
1. Put the files in this `temp/` folder.
2. Copy them to `public/media/`.
3. In `src/content/pages.ts`, set `video: { src: '/media/prism.mp4', description: '...' }` on the page.

A "Watch" tab then appears beside "Explore". If the file cannot load, the page returns to the interactive figure.

**Suggested format:** MP4 (H.264), 720p, 10-30 seconds, under 10 MB, no flashing. Write a text description for each, and add captions if there is speech.

Videos are ignored by git, so they are not published unless that is changed on purpose.

## To review
- Hindi tutor answers need a fluent reader's check.
- The heart model is simplified and not to scale. A biology teacher should check it.

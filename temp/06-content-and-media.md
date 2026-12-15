# 06 Content and media

## Pages
Scans come from the Internet Archive. All three books are old enough to be in the public domain in the United States, and the Archive lists them as not in copyright. Check the position in other countries before commercial use.

| Lesson | Book and page | Source |
|---|---|---|
| Light through a prism | F. R. Gorton, *A High School Course in Physics*, 1910, p. 321 | https://archive.org/details/highschoolcourse00gortrich |
| The simple pendulum | same book, p. 74 | same |
| Inside the human heart | B. C. Gruenberg, *Elementary Biology*, 1919, p. 186 | https://archive.org/details/elementarybiolog00grueuoft |
| The journey of the blood | same book, p. 187 | same |
| The Monkey and the Crocodile | E. C. Babbitt, *Jataka Tales*, 1912, p. 5 | https://archive.org/details/jatakatalesanima00babb |

NCERT or other current textbook pages are not used, because republishing them needs permission.

## Films
`public/media/*.mp4`: 720 x 1280, 43 to 60 seconds, 9 to 12 MB, captions in the picture. They are rendered by the app's own AR engine on a computer-made desk. They are **not** phone recordings. Narration uses the Windows "Heera" voice; check Microsoft's terms, or record a person, before public or commercial release.

To make them again (Windows, with Chrome and the dev server running): `node tools/make-films.mjs <temp folder> [light swing heart loop croc]`

## Adding a page
1. Put both page images (1000 px wide) and their `-s.jpg` thumbnails (420 px) in `public/pages`.
2. Add a lesson in `src/content/lessons.ts` with the figure's position.
3. Draw its movement in `src/ar/figures.ts`, and a model in `src/ar/models.ts`.

## To review
- Hindi text needs a fluent reader's check.
- The heart drawing and model are simplified. A biology teacher should check them.

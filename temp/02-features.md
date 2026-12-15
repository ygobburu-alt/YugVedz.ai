# 02 Features

| Pitched feature | In this prototype |
|---|---|
| Scan a textbook page | **Mocked.** Camera or sample page. The shutter opens the page the student chose; nothing is recognised |
| What-if simulation | **Real.** Prism ray tracing runs live. Colour spread is exaggerated for visibility, and the screen says so |
| AR animation | **Partly mocked.** Live figures replace the printed figure. Sample videos can fill the "Watch" slot |
| 3D model on a desk | **Partly real.** The 3D heart is interactive. Desk view overlays it on the camera without surface tracking |
| Story with branching routes | **Real interaction, pre-written content** |
| Character / voice tutor (Gemini Live) | **Mocked.** Scripted answers matched by keyword, spoken by the browser's own voice |
| Several languages | **Sample.** Tutor answers in English and Hindi |
| Quizzes | **Real interaction, pre-written content** |
| Page cache (Firestore) | **Mocked** with `localStorage` |
| Colour-blind support | **Real** |
| Low-end fallback | **Real.** Lite mode uses 2D and no video; automatic when WebGL is missing |
| Publisher, school and coach tools; SDK and API | **Left out** |

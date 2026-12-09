# Intrinsic Gravity, by Still: notes

What the demo is, what can be said about how it works, and what this site
takes from it. Looked up on 2026-12-09. What is marked _inferred_ comes from
remarks about the demo, not from its source, which has not been published.

## The facts

| | |
| --- | --- |
| Group | Still (Germany) |
| Credits | pixtur: code and design. djh0ffman: music |
| Released | December 2014, Ghetto Scene 2014, 1st in the PC demo compo |
| Purpose | Invitation to NVScene 2015, San Jose |
| Platform | Windows, DirectX 11 |
| Recognition | The Meteoriks 2014: High End Soundtrack; nominated for Public Choice and High End Demo |
| Video | https://www.youtube.com/watch?v=-ZxPhDC-r3w |
| Download | https://files.scene.org/view/parties/2014/ghettoscene14/demo/stl-minus02-intrinic-gravity-v1.13.zip |
| Soundtrack | https://soundcloud.com/h0ffman/intrinsic-gravity-extended-mix |

Sources: [pouet prod 64756](https://www.pouet.net/prod.php?which=64756),
[lousodrome.net, tag "still"](https://lousodrome.net/blog/light/tag/still).
Demozoo (production 130155) refused automated reading.

## What it looks like

- **Geometric, Vasarely-led.** It carries on from Still's _Beta_, a tribute
  to the painter Victor Vasarely: flat shapes, op-art contrast, rings,
  grids and tiles that bulge and fold (lousodrome).
- **Black and white, then colour.** The first half is wholly black and
  white, and colour comes in as a turn in the story (pouet comments). The
  author said that change was the hardest part to get right.
- **Cut to the music.** Commenters praise the sync and the flow, and one says
  the transitions come "about once every two beats". The transitions, more
  than any one scene, are what carry it.
- **Some scenes named in comments** (_unverified, from a summary of the
  comments_): fractal triangles, hexagonally pixelated tori, tunnels, a
  vertical-gradient interlude, and RGB separation near the end.
- **Post-processing:** motion blur and blur, which some found out of place.

## How it works, as far as can be told

- **Almost nothing is stored.** The author said its only resources are an
  mp3 and two black-and-white images, so every picture is made by code and
  shader at run time. _Inferred:_ the shapes are signed distance fields and
  procedural patterns in full-screen and geometry shaders, not meshes or
  textures.
- **A tool, not a hand-written player.** It was 25 MB and "a weird
  framework", to one commenter. _Inferred, not confirmed by any page read:_
  pixtur is the author of Still's demo tool, Tooll, an operator graph in
  which a demo is built as scenes on a timeline, keyed to the music.
- **The direction is a timeline in beats.** Each scene lasts a few beats,
  and a transition, itself a shape, takes the viewer from one to the next,
  so the eye is always following a form across a cut.

## What this site takes from it

1. **A timeline in beats** (`src/timeline/`): chapters, each a scene and a
   transition, at a set tempo. It is pure logic, testable with no page.
2. **Every scene a shader** (`src/scenes/`): flat, high-contrast SDF
   figures, anti-aliased by their own distance, never by textures.
3. **Transitions as shapes** (`src/gl/shaders/transition.frag`): an iris,
   stripes or a tiled wipe that carries one scene into the next.
4. **Black and white until a turn** (the `colour` uniform): colour is held
   back for one chapter, so that it means something when it comes.
5. **Scroll is the music.** A website has no soundtrack to sync to, so the
   reader's scroll moves the timeline, eased, and each chapter's text sits
   over its scene.

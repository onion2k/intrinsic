# Intrinsic Scroller

A scroll-led film of shader scenes, after Still's demo _Intrinsic Gravity_.

**See it:** https://onion2k.github.io/intrinsic/

**The original:** [_Intrinsic Gravity_ by Still](https://www.youtube.com/watch?v=-ZxPhDC-r3w)
(code and design by pixtur, music by djh0ffman), first in the PC demo competition at Ghetto
Scene 2014. More about it, and what this site takes from it, is in
[docs/research.md](docs/research.md).

![Every chapter of the film, in order](docs/figure-chapters.jpg)

## What it is

The page never scrolls. Your wheel or a swipe moves a playhead along a film of twenty-four
chapters, and when you stop, the film settles on the chapter you were heading for. Each
chapter is the same op-art figure in a different pose: round bands, a chequerboard, rows that slide, a floor
running to a horizon, a screen of dots that draws a torus, a tunnel, spirals, triangles beating
in moiré. Between two chapters, the figure changes one setting at a time, so you watch one
drawing turn into the next rather than two pictures fading. The first two chapters are black
and white; colour arrives later, as it does in the demo.

Two angled bands over the picture carry the title, the chapter you are in, and the credits.
Nothing else is drawn over the film.

## Moving through it

- **Wheel or swipe:** scrubs freely, then settles on the chapter it was heading for (a nudge slips back).
- **Arrow keys, Page Up and Page Down, Space:** a chapter at a time. **Home** and **End** go to
  the first and last.
- **The rail** at the side: jump to any chapter.
- **The toggle** at the foot of the rail: switch the wheel and swipes to a chapter at a time
  (or open the page with `?scroll=chapters`).
- Each chapter has its own address, such as `#orbit`, so a link can open the film there.

With reduced motion set in your system, the film cuts from chapter to chapter and stands
still. Without WebGL2 or JavaScript, the page shows each chapter's words as a plain document.

## How it works

It is built with Vite, TypeScript and WebGL2, with no runtime dependencies.

Every chapter is one shader function, `figure()`, in
[src/gl/shaders/prelude.glsl](src/gl/shaders/prelude.glsl), drawn at a pose: a set of 26
numbers. Each chapter's pose and each hand-off between chapters is a line in
[src/scenes/poses.ts](src/scenes/poses.ts), and the shaders are written from that table.
[docs/figure.md](docs/figure.md) is the guide: the steps the figure is drawn in, what every
number does, and each chapter's settings.

## Running it

Node 24 (see `.nvmrc`).

```bash
npm install
```

```bash
npm run dev
```

The site is then at http://localhost:5173.

```bash
npm run quick
```

runs the type check and unit tests (a couple of seconds). `npm run check` runs everything,
including the end-to-end tests in a headless browser; it takes over an hour, most of it
checking that no hand-off jumps.

How the project is worked on, its tests and its rules are in [AGENTS.md](AGENTS.md).

## Credits

After _Intrinsic Gravity_ by Still (pixtur, djh0ffman). Made by Chris Neale. Every push to
`main` is published to GitHub Pages.

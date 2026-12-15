---
name: wordpress-parallax-story
description: Build a scroll-driven, layered parallax story as an editable WordPress page. Use when someone wants a parallax, 2.5D, scrollytelling or depth-layered page in WordPress, or wants the nano-banana-parallax look on a WordPress site. Needs the Parallax Story plugin.
---

# WordPress Parallax Story

Turn a brief into a WordPress page made of Parallax Story blocks. You plan the
scenes, make three picture layers for each, describe the story in `story.json`,
and import it. The plugin does the scrolling, so never write scroll code or
custom HTML. The person can edit everything afterwards in the block editor.

## 1. Check the setup

- The **Parallax Story** plugin is active on the site (WordPress 6.7 or later).
- Pictures: the `nano-banana-parallax` skill is installed and `GEMINI_API_KEY`
  is set in the environment. Never ask for the key in chat. If there is no key,
  ask whether they have layered pictures, or want illustrated layers drawn as
  SVG and exported to WebP.
- Image generation is billed to the person's key. Say how many pictures you
  plan to make (about three per scene) before you start.

## 2. Plan the scenes

Aim for 4 to 6: a cover, at least two middle scenes and an ending. For each one,
write down:

| Part | Decide |
| --- | --- |
| Back | The full view. Where is the calm area that will hold the text? |
| Middle | One grounded subject that runs off the bottom or a side edge. |
| Front | Close framing on the outer edges. It never crosses the text. |
| Text | A 4 to 8 word headline and one or two plain sentences. |
| Camera | `forward`, `back`, `left`, `right`, `up` or `down`. |
| Arrival | `through`, `wipe`, `rise` or `fade`. |

Keep one light direction, palette and style across all scenes. Vary the camera
and the text position between neighbouring scenes.

**Cover:** use a short title, `"tucked": true` and `"position": "top center"`.
The middle layer should rise just high enough to overlap the bottom of the
letters. Text on a tucked cover goes behind the pictures, so use a title only.

## 3. Make the pictures

Follow stage 3 of the `nano-banana-parallax` skill and use its
`layer_pipeline.mjs`. Make the back picture first, look at it, then pass it as
`--ref` for the middle and front ones.

- Every layer in a scene must be the same 16:9 size. They are stacked exactly.
- Middle and front need real transparency. Check them with `inspect-alpha`.
- Phones show only a narrow upright slice of each picture. Set `focalPoint` to
  keep the subject in it, and keep detail out from behind the text there too.
- Front layers are enlarged by 15 to 60 percent as they move. Keep anything
  that must stay visible at least 10 percent in from the edge.
- Aim for under 500 KB per layer.

## 4. Write story.json

Picture paths are relative to this file. Only `scenes` and each scene's `back`
are required.

```json
{
  "title": "Headwater",
  "anchor": "headwater",
  "sceneLength": 200,
  "scenes": [
    {
      "back": "1-back.webp",
      "mid": "1-mid.webp",
      "near": "1-near.webp",
      "alt": "Sunrise behind a snowy peak and dark pine trees.",
      "heading": "Headwater",
      "tucked": true,
      "position": "top center",
      "copyWidth": 100,
      "textColor": "#fff3e0",
      "camera": "forward"
    },
    {
      "back": "2-back.webp",
      "mid": "2-mid.webp",
      "near": "2-near.webp",
      "alt": "A waterfall in a misty forest.",
      "heading": "Up here you could step across it",
      "text": "Snowmelt finds a crack in the rock, then a way down.",
      "position": "top left",
      "copyWidth": 34,
      "textColor": "#0f302c",
      "camera": "right",
      "enter": "through",
      "focalPoint": { "x": 0.68, "y": 0.5 },
      "button": { "text": "Back to the start", "url": "#headwater", "color": "#ffffff" }
    }
  ]
}
```

| Setting | Meaning | Default |
| --- | --- | --- |
| `sceneLength` | Scroll per scene. 100 is one screen. 100 to 400. | 200 |
| `position` | `top`, `center` or `bottom`, then `left`, `center` or `right` | `center left` |
| `copyWidth` | Widest the text can be, in rem | 36 |
| `strength` | Depth, from 0 (still) to 2 | 1 |
| `veil`, `veilColor` | Soft shade behind the text, 0 to 100, and its colour | 0, `#14141c` |
| `text` | A string, or a list of strings for several paragraphs | none |
| `button.color` | Button text. Its background is the scene's `textColor`. | theme button |

`textColor`, `veilColor` and `button.color` must be hex colours.

## 5. Import it

```bash
wp parallax-story import ./story.json
```

This adds the pictures to the media library and makes a **draft** page on a
blank template. On a local WordPress Studio site, use `studio wp` from the site
folder. Each run makes a new page and new uploads, so tidy up after a re-run.

Without WP-CLI, upload the pictures through whatever access you have and create
the page with the `parallax-story/story` and `parallax-story/scene` blocks,
using `backId`, `backUrl`, `midId`, `midUrl`, `nearId` and `nearUrl`.

Use `--status=publish` only when the person asked you to publish.

## 6. Look at it

Screenshot the page at 1440x900, 1366x768 and 390x844, at the start, in the
middle of every scene and halfway through every change. Check that:

- All text is easy to read, including the last line. Aim for 4.5:1, or 3:1 for
  large headlines. Try these in order: move the text, change its colour, add
  `veil`. The editor also warns about hard-to-read text in the Text panel.
- The cover title reads at a glance, even where it is overlapped.
- No front layer covers the subject or the text.
- On a phone, the subject is in view and the text isn't on top of it.
- With reduced motion on, the scenes stack and everything can be read.

Fix `story.json` or the picture and import again. Give the person the page link
and tell them it is a draft.

=== Parallax Story ===
Requires at least: 6.7
Requires PHP: 7.4
Stable tag: 0.1.0
License: GPLv2 or later

Scroll-driven stories made from layered pictures.

== Description ==

Add a Parallax Story block, then give each scene a back, middle and front picture. The text in between is made of normal blocks, so you can edit it like any other page.

* Choose how the camera moves and how each scene arrives.
* Tuck a big title behind the middle and front pictures.
* Get a warning in the editor when text is hard to read against the picture.
* Visitors who prefer less motion, or who have scripts turned off, see the scenes one after another.

For a ready-made example, insert the "Parallax story: Headwater" pattern. For a page with no header or footer, choose the "Parallax story (blank)" template.

Middle and front pictures need transparent backgrounds, so use PNG or WebP. Make all the pictures in a scene the same size, ideally 16:9.

== WP-CLI ==

`wp parallax-story import story.json` uploads the pictures and makes a draft page.

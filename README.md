# Parallax Story

A scroll-driven story told in layered pictures, built with WordPress blocks. Every word and picture is editable.

**[See it in your browser](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fjamiemarsland%2Fparallax-story%2Fmain%2Fblueprint.json)**: opens a full WordPress site with nothing to install. Choose "Edit Page" to change it. It's temporary, so save or export anything you want to keep.

**[Open it in WordPress Studio](https://wp.com/open?deep_link=add-site%3Fblueprint_url%3Dhttps%253A%252F%252Fraw.githubusercontent.com%252Fjamiemarsland%252Fparallax-story%252Fmain%252Fblueprint.json)**: makes your own copy on your computer.

## Use it on your own site

1. Download [parallax-story.zip](parallax-story.zip) and upload it under Plugins → Add New. It needs WordPress 6.7 or later.
2. Insert the "Parallax story: Headwater" pattern, or start with an empty Parallax Story block.
3. Give each scene a back, middle and front picture. The middle and front need transparent backgrounds.

## Make one with Claude Code

Copy `skill/wordpress-parallax-story` into `~/.claude/skills`, then describe the story you want. It can make the pictures with Google's `nano-banana-parallax` skill, which needs your own Gemini API key.

The idea comes from that Google skill. The plugin is separate code, licensed GPL-2.0-or-later.

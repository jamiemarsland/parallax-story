<?php
/**
 * Plugin Name:       Parallax Story
 * Description:       Scroll-driven stories made from layered pictures. Each scene has a back, middle and front picture, with normal editable blocks in between.
 * Version:           0.1.1
 * Requires at least: 6.7
 * Requires PHP:      7.4
 * License:           GPL-2.0-or-later
 * Text Domain:       parallax-story
 */

defined( 'ABSPATH' ) || exit;

define( 'PARALLAX_STORY_VERSION', '0.1.1' );
define( 'PARALLAX_STORY_DIR', plugin_dir_path( __FILE__ ) );
define( 'PARALLAX_STORY_URL', plugin_dir_url( __FILE__ ) );

require_once PARALLAX_STORY_DIR . 'includes/builder.php';

add_action( 'init', 'parallax_story_init' );
function parallax_story_init() {
	$url = PARALLAX_STORY_URL . 'assets/';
	$ver = PARALLAX_STORY_VERSION;

	wp_register_script( 'parallax-story-engine', $url . 'engine.js', array(), $ver, true );
	wp_register_script( 'parallax-story-view', $url . 'view.js', array( 'parallax-story-engine' ), $ver, true );
	wp_register_script(
		'parallax-story-editor',
		$url . 'editor.js',
		array( 'parallax-story-engine', 'wp-blocks', 'wp-block-editor', 'wp-components', 'wp-data', 'wp-element', 'wp-i18n' ),
		$ver,
		true
	);
	wp_set_script_translations( 'parallax-story-editor', 'parallax-story' );
	wp_register_style( 'parallax-story', $url . 'style.css', array(), $ver );
	wp_register_style( 'parallax-story-editor', $url . 'editor.css', array( 'parallax-story' ), $ver );

	register_block_type( PARALLAX_STORY_DIR . 'blocks/story' );
	register_block_type( PARALLAX_STORY_DIR . 'blocks/scene' );

	register_block_pattern(
		'parallax-story/headwater',
		array(
			'title'       => __( 'Parallax story: Headwater', 'parallax-story' ),
			'description' => __( 'A four-scene story that follows a river to the sea.', 'parallax-story' ),
			'categories'  => array( 'featured' ),
			'content'     => parallax_story_markup( parallax_story_demo() ),
		)
	);

	register_block_template(
		'parallax-story//parallax-story-canvas',
		array(
			'title'       => __( 'Parallax story (blank)', 'parallax-story' ),
			'description' => __( 'Only the page content, with no header, title or footer.', 'parallax-story' ),
			'post_types'  => array( 'page', 'post' ),
			'content'     => '<!-- wp:post-content {"layout":{"type":"constrained"}} /-->',
		)
	);
}

if ( defined( 'WP_CLI' ) && WP_CLI ) {
	require_once PARALLAX_STORY_DIR . 'includes/cli.php';
}

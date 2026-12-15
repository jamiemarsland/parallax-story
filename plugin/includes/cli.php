<?php
defined( 'ABSPATH' ) || exit;

/**
 * Creates a page from a story file.
 *
 * ## OPTIONS
 *
 * <file>
 * : Path to story.json. Picture paths in it are relative to that file.
 *
 * [--status=<status>]
 * : Page status. Default: draft.
 *
 * ## EXAMPLES
 *
 *     wp parallax-story import ./story.json
 */
function parallax_story_cli_import( $args, $assoc_args ) {
	$file  = realpath( $args[0] );
	$story = $file ? json_decode( file_get_contents( $file ), true ) : null; // phpcs:ignore WordPress.WP.AlternativeFunctions
	if ( empty( $story['scenes'] ) || ! is_array( $story['scenes'] ) ) {
		WP_CLI::error( 'That file is missing, is not valid JSON, or has no "scenes" list.' );
	}

	// Check every picture before uploading any, so a typo doesn't leave half a story behind.
	$layers = array( 'back', 'mid', 'near' );
	foreach ( $story['scenes'] as $number => $scene ) {
		if ( empty( $scene['back'] ) ) {
			WP_CLI::error( sprintf( 'Scene %d has no back picture.', $number + 1 ) );
		}
		foreach ( $layers as $layer ) {
			if ( ! empty( $scene[ $layer ] ) && ! is_readable( dirname( $file ) . '/' . $scene[ $layer ] ) ) {
				WP_CLI::error( sprintf( 'Scene %d: cannot read %s', $number + 1, $scene[ $layer ] ) );
			}
		}
	}

	require_once ABSPATH . 'wp-admin/includes/media.php';
	require_once ABSPATH . 'wp-admin/includes/file.php';
	require_once ABSPATH . 'wp-admin/includes/image.php';

	foreach ( $story['scenes'] as &$scene ) {
		foreach ( $layers as $layer ) {
			if ( empty( $scene[ $layer ] ) ) {
				continue;
			}
			$source = dirname( $file ) . '/' . $scene[ $layer ];
			$tmp    = wp_tempnam( basename( $source ) );
			copy( $source, $tmp );
			$id = media_handle_sideload( array( 'name' => basename( $source ), 'tmp_name' => $tmp ), 0 );
			if ( is_wp_error( $id ) ) {
				WP_CLI::error( basename( $source ) . ': ' . $id->get_error_message() );
			}
			if ( 'back' === $layer && ! empty( $scene['alt'] ) ) {
				update_post_meta( $id, '_wp_attachment_image_alt', sanitize_text_field( $scene['alt'] ) );
			}
			$scene[ $layer . 'Id' ]  = $id;
			$scene[ $layer . 'Url' ] = wp_get_attachment_url( $id );
			WP_CLI::log( 'Added ' . basename( $source ) );
		}
	}
	unset( $scene );

	$page = wp_insert_post(
		wp_slash(
			array(
				'post_type'     => 'page',
				'post_status'   => $assoc_args['status'] ?? 'draft',
				'post_title'    => $story['title'] ?? 'Parallax story',
				'post_content'  => parallax_story_markup( $story ),
				'page_template' => wp_is_block_theme() ? 'parallax-story-canvas' : '',
			)
		),
		true
	);
	if ( is_wp_error( $page ) ) {
		WP_CLI::error( $page->get_error_message() );
	}
	WP_CLI::success( sprintf( 'Page %d: %s', $page, get_permalink( $page ) ) );
}
WP_CLI::add_command( 'parallax-story import', 'parallax_story_cli_import' );

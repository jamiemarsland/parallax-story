<?php
/**
 * Turns a plain description of a story into block markup.
 * The bundled pattern and the WP-CLI importer both use this.
 */

defined( 'ABSPATH' ) || exit;

/** One picture layer. Uses the media library's responsive sizes when it can. */
function parallax_story_layer( $layer, $id, $url, $alt ) {
	$attrs = array(
		'alt'      => $alt,
		'sizes'    => '(max-aspect-ratio: 16/9) 200vh, 120vw',
		// Set here so WordPress doesn't add "async", which paints the layers at different moments.
		'decoding' => 'sync',
		'loading'  => 'eager',
	);
	$img   = $id ? wp_get_attachment_image( $id, 'full', false, $attrs ) : '';

	if ( ! $img && $url ) {
		$img = sprintf( '<img src="%s" alt="%s" decoding="sync" loading="eager" />', esc_url( $url ), esc_attr( $alt ) );
	}
	return $img ? sprintf( '<div class="ps-layer ps-%s">%s</div>', esc_attr( $layer ), $img ) : '';
}

function parallax_story_markup( array $story ) {
	$attrs = array( 'align' => 'full' );
	if ( ! empty( $story['sceneLength'] ) ) {
		$attrs['sceneLength'] = (int) $story['sceneLength'];
	}
	if ( ! empty( $story['anchor'] ) ) {
		$attrs['anchor'] = sanitize_title( $story['anchor'] );
	}

	$scenes = '';
	foreach ( $story['scenes'] as $index => $scene ) {
		$scenes .= parallax_story_scene_markup( $scene, 0 === $index );
	}
	return get_comment_delimited_block_content( 'parallax-story/story', $attrs, $scenes );
}

function parallax_story_scene_markup( array $scene, $is_cover ) {
	$allowed = array( 'backId', 'backUrl', 'midId', 'midUrl', 'nearId', 'nearUrl', 'alt', 'focalPoint', 'camera', 'enter', 'strength', 'position', 'copyWidth', 'tucked', 'veil', 'veilColor' );
	$attrs   = array_intersect_key( $scene, array_flip( $allowed ) );
	$color   = isset( $scene['textColor'] ) ? sanitize_hex_color( $scene['textColor'] ) : '';
	if ( $color ) {
		$attrs['style'] = array( 'color' => array( 'text' => $color ) );
	}

	$position = $scene['position'] ?? 'center left';
	$align    = substr( $position, -6 ) === 'center' ? 'center' : '';
	$inner    = '';

	if ( ! empty( $scene['heading'] ) ) {
		$level = $is_cover ? 1 : 2;
		// A cover title fills most of the width, whatever its length.
		$letters = max( 1, mb_strlen( wp_strip_all_tags( $scene['heading'] ) ) );
		$wide    = round( min( 18, max( 7, 140 / $letters ) ), 1 );
		$type    = $is_cover
			? array( 'fontSize' => "clamp(2.75rem, min({$wide}vw, 30vh), 17rem)", 'fontWeight' => '800', 'letterSpacing' => '-0.04em', 'lineHeight' => '0.95' )
			: array( 'fontSize' => 'clamp(2rem, min(4.4vw, 8vh), 4.5rem)', 'fontWeight' => '700', 'letterSpacing' => '-0.025em', 'lineHeight' => '1.05' );
		$block = array( 'level' => $level, 'style' => array( 'typography' => $type ) );
		$class = 'wp-block-heading';
		if ( $align ) {
			$block = array( 'textAlign' => $align ) + $block;
			$class .= ' has-text-align-center';
		}
		$css    = "font-size:{$type['fontSize']};font-weight:{$type['fontWeight']};letter-spacing:{$type['letterSpacing']};line-height:{$type['lineHeight']}";
		$inner .= get_comment_delimited_block_content( 'core/heading', $block, sprintf( '<h%1$d class="%2$s" style="%3$s">%4$s</h%1$d>', $level, $class, $css, wp_kses_post( $scene['heading'] ) ) );
	}

	foreach ( (array) ( $scene['text'] ?? array() ) as $text ) {
		$size   = 'clamp(1.05rem, min(1.5vw, 2.7vh), 1.5rem)';
		$block  = array( 'style' => array( 'typography' => array( 'fontSize' => $size ) ) );
		$class  = '';
		if ( $align ) {
			$block = array( 'align' => $align ) + $block;
			$class = ' class="has-text-align-center"';
		}
		$inner .= get_comment_delimited_block_content( 'core/paragraph', $block, sprintf( '<p%s style="font-size:%s">%s</p>', $class, $size, wp_kses_post( $text ) ) );
	}

	if ( ! empty( $scene['button']['text'] ) ) {
		// Buttons take the scene's text colour, so they stand out as much as the text does.
		$ink    = sanitize_hex_color( $scene['button']['color'] ?? '' );
		$colors = $color && $ink ? array( 'style' => array( 'color' => array( 'background' => $color, 'text' => $ink ) ) ) : array();
		$button = sprintf(
			'<div class="wp-block-button"><a class="wp-block-button__link%s wp-element-button" href="%s"%s>%s</a></div>',
			$colors ? ' has-text-color has-background' : '',
			esc_url( $scene['button']['url'] ?? '#' ),
			$colors ? " style=\"color:{$ink};background-color:{$color}\"" : '',
			esc_html( $scene['button']['text'] )
		);
		$block  = $align ? array( 'layout' => array( 'type' => 'flex', 'justifyContent' => 'center' ) ) : array();
		$inner .= get_comment_delimited_block_content( 'core/buttons', $block, '<div class="wp-block-buttons">' . get_comment_delimited_block_content( 'core/button', $colors, $button ) . '</div>' );
	}

	return get_comment_delimited_block_content( 'parallax-story/scene', $attrs, $inner );
}

/** The bundled example. */
function parallax_story_demo() {
	$story = json_decode( file_get_contents( PARALLAX_STORY_DIR . 'assets/demo/story.json' ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions
	foreach ( $story['scenes'] as &$scene ) {
		foreach ( array( 'back', 'mid', 'near' ) as $layer ) {
			if ( ! empty( $scene[ $layer ] ) ) {
				$scene[ $layer . 'Url' ] = PARALLAX_STORY_URL . 'assets/demo/' . $scene[ $layer ];
			}
		}
	}
	return $story;
}

<?php
defined( 'ABSPATH' ) || exit;

$parallax_story_focal = wp_parse_args( (array) $attributes['focalPoint'], array( 'x' => 0.5, 'y' => 0.5 ) );
$parallax_story_style = sprintf(
	'--ps-focal:%s%% %s%%;--ps-copy-width:%srem;',
	round( 100 * (float) $parallax_story_focal['x'], 2 ),
	round( 100 * (float) $parallax_story_focal['y'], 2 ),
	(float) $attributes['copyWidth']
);

$parallax_story_veil = sanitize_hex_color( $attributes['veilColor'] );
if ( $attributes['veil'] > 0 && $parallax_story_veil ) {
	$parallax_story_style .= sprintf( '--ps-veil:%s;--ps-veil-strength:%s;', $parallax_story_veil, min( 100, (float) $attributes['veil'] ) / 100 );
}

$parallax_story_position = preg_match( '/^(top|center|bottom) (left|center|right)$/', $attributes['position'] ) ? $attributes['position'] : 'center left';
list( $parallax_story_y, $parallax_story_x ) = explode( ' ', $parallax_story_position );

$parallax_story_wrapper = get_block_wrapper_attributes(
	array(
		'class'         => $attributes['tucked'] ? 'ps-tucked' : '',
		'style'         => $parallax_story_style,
		'data-camera'   => $attributes['camera'],
		'data-enter'    => $attributes['enter'],
		'data-strength' => (string) (float) $attributes['strength'],
	)
);
?>
<section <?php echo $parallax_story_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput ?>>
	<?php
	foreach ( array( 'back', 'mid', 'near' ) as $parallax_story_layer ) {
		// Only the back picture is described. The others are parts of the same view.
		echo parallax_story_layer( // phpcs:ignore WordPress.Security.EscapeOutput
			$parallax_story_layer,
			(int) ( $attributes[ $parallax_story_layer . 'Id' ] ?? 0 ),
			(string) ( $attributes[ $parallax_story_layer . 'Url' ] ?? '' ),
			'back' === $parallax_story_layer ? (string) $attributes['alt'] : ''
		);
	}
	?>
	<div class="ps-copy ps-y-<?php echo esc_attr( $parallax_story_y ); ?> ps-x-<?php echo esc_attr( $parallax_story_x ); ?>">
		<div class="ps-copy-inner"><?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
	</div>
</section>

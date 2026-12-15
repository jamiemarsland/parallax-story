<?php
defined( 'ABSPATH' ) || exit;

$parallax_story_length = min( 400, max( 100, (int) $attributes['sceneLength'] ) );
$parallax_story_count  = count( $block->inner_blocks );
?>
<div <?php echo get_block_wrapper_attributes( array( 'style' => "--ps-scenes:{$parallax_story_count};--ps-length:{$parallax_story_length}" ) ); // phpcs:ignore WordPress.Security.EscapeOutput ?>>
	<div class="ps-stage"><?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput ?></div>
</div>

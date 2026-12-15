( function ( wp ) {
	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var useRef = wp.element.useRef;
	var __ = wp.i18n.__;
	var be = wp.blockEditor;
	var c = wp.components;
	var engine = window.ParallaxStory;
	// Still exported under its experimental name in current WordPress.
	var PositionControl = be.BlockAlignmentMatrixControl || be.__experimentalBlockAlignmentMatrixControl;
	var VStack = c.VStack || c.__experimentalVStack || 'div';

	var LAYERS = [
		{ key: 'back', label: __( 'Back', 'parallax-story' ), help: __( 'The full view. Fills the whole frame.', 'parallax-story' ) },
		{ key: 'mid', label: __( 'Middle', 'parallax-story' ), help: __( 'The main subject, with a transparent background.', 'parallax-story' ) },
		{ key: 'near', label: __( 'Front', 'parallax-story' ), help: __( 'Things close to the camera, with a transparent background.', 'parallax-story' ) },
	];

	function save() {
		return el( be.InnerBlocks.Content );
	}

	/* ---- Story ---- */

	wp.blocks.registerBlockType( 'parallax-story/story', {
		edit: function ( props ) {
			var inner = be.useInnerBlocksProps( be.useBlockProps(), {
				template: [ [ 'parallax-story/scene', { position: 'center center', copyWidth: 60 } ], [ 'parallax-story/scene' ], [ 'parallax-story/scene' ] ],
				renderAppender: be.InnerBlocks.ButtonBlockAppender,
			} );
			return el( Fragment, null,
				el( be.InspectorControls, null,
					el( c.PanelBody, { title: __( 'Scrolling', 'parallax-story' ) },
						el( c.RangeControl, {
							__nextHasNoMarginBottom: true,
							__next40pxDefaultSize: true,
							label: __( 'Time in each scene', 'parallax-story' ),
							help: __( 'How far people scroll per scene. 100 is one screen.', 'parallax-story' ),
							min: 100, max: 400, step: 10,
							value: props.attributes.sceneLength,
							onChange: function ( v ) { props.setAttributes( { sceneLength: v } ); },
						} )
					)
				),
				el( 'div', inner )
			);
		},
		save: save,
	} );

	/* ---- Readability check ---- */

	function rgb( css ) {
		var m = /^#([0-9a-f]{6})$/i.exec( css );
		if ( m ) {
			var n = parseInt( m[ 1 ], 16 );
			return [ n >> 16, ( n >> 8 ) & 255, n & 255 ];
		}
		m = /^rgba?\(([^)]+)\)/.exec( css );
		return m ? m[ 1 ].split( /[\s,/]+/ ).slice( 0, 3 ).map( Number ) : null;
	}
	function luminance( r, g, b ) {
		var v = [ r, g, b ].map( function ( n ) {
			n /= 255;
			return n <= 0.04045 ? n / 12.92 : Math.pow( ( n + 0.055 ) / 1.055, 2.4 );
		} );
		return 0.2126 * v[ 0 ] + 0.7152 * v[ 1 ] + 0.0722 * v[ 2 ];
	}

	// Draws the pictures behind the text, then measures contrast under each line.
	function checkReadability( root, attributes ) {
		var copy = root.querySelector( '.ps-copy-inner' );
		if ( ! copy ) {
			return null; // No picture yet.
		}
		var W = 480, H = 270;
		var doc = root.ownerDocument;
		var frame = root.getBoundingClientRect();
		var canvas = doc.createElement( 'canvas' );
		canvas.width = W;
		canvas.height = H;
		var ctx = canvas.getContext( '2d', { willReadFrequently: true } );
		var layers = attributes.tucked ? [ 'back' ] : engine.LAYERS;
		for ( var l = 0; l < layers.length; l++ ) {
			var img = root.querySelector( '.ps-' + layers[ l ] + ' img' );
			if ( ! img ) {
				continue;
			}
			if ( ! img.complete || ! img.naturalWidth ) {
				return null;
			}
			var scale = Math.max( W / img.naturalWidth, H / img.naturalHeight );
			var w = img.naturalWidth * scale, h = img.naturalHeight * scale;
			ctx.drawImage( img, ( W - w ) * attributes.focalPoint.x, ( H - h ) * attributes.focalPoint.y, w, h );
		}
		var data;
		try {
			data = ctx.getImageData( 0, 0, W, H ).data;
		} catch ( e ) {
			return null; // Pictures on another domain can't be measured.
		}
		var box = copy.getBoundingClientRect();
		var veil = rgb( attributes.veilColor );
		var ok = true, measured = false;

		root.querySelectorAll( '.ps-copy-inner :is(h1,h2,h3,h4,h5,h6,p,li)' ).forEach( function ( node ) {
			if ( ! node.textContent.replace( /﻿/g, '' ).trim() ) {
				return;
			}
			var style = doc.defaultView.getComputedStyle( node );
			var ink = rgb( style.color );
			if ( ! ink ) {
				return;
			}
			var range = doc.createRange();
			range.selectNodeContents( node );
			var size = parseFloat( style.fontSize );
			var needed = size >= 24 || ( size >= 18.66 && parseInt( style.fontWeight, 10 ) >= 700 ) ? 3 : 4.5;
			var inkL = luminance( ink[ 0 ], ink[ 1 ], ink[ 2 ] );
			var ratios = [];
			Array.from( range.getClientRects() ).forEach( function ( r ) {
				var x0 = Math.max( 0, Math.floor( ( ( r.left - frame.left ) / frame.width ) * W ) );
				var x1 = Math.min( W, Math.ceil( ( ( r.right - frame.left ) / frame.width ) * W ) );
				var y0 = Math.max( 0, Math.floor( ( ( r.top - frame.top ) / frame.height ) * H ) );
				var y1 = Math.min( H, Math.ceil( ( ( r.bottom - frame.top ) / frame.height ) * H ) );
				for ( var y = y0; y < y1; y++ ) {
					for ( var x = x0; x < x1; x++ ) {
						var p = ( y * W + x ) * 4;
						var shade = 0;
						if ( attributes.veil > 0 && veil ) {
							// Same ellipse as .ps-copy-inner::before.
							var dx = ( frame.left + ( x / W ) * frame.width - box.left - box.width / 2 ) / ( box.width * 0.85 );
							var dy = ( frame.top + ( y / H ) * frame.height - box.top - box.height / 2 ) / ( box.height * 0.95 );
							shade = ( attributes.veil / 100 ) * engine.clamp( ( 1 - Math.hypot( dx, dy ) ) / 0.55, 0, 1 );
						}
						var v = veil || [ 0, 0, 0 ];
						var bg = luminance(
							data[ p ] * ( 1 - shade ) + v[ 0 ] * shade,
							data[ p + 1 ] * ( 1 - shade ) + v[ 1 ] * shade,
							data[ p + 2 ] * ( 1 - shade ) + v[ 2 ] * shade
						);
						ratios.push( ( Math.max( bg, inkL ) + 0.05 ) / ( Math.min( bg, inkL ) + 0.05 ) );
					}
				}
			} );
			if ( ratios.length ) {
				measured = true;
				ratios.sort( function ( a, b ) { return a - b; } );
				// Allow a few stray pixels, but not a whole word.
				ok = ok && ratios[ Math.floor( ratios.length * 0.1 ) ] >= needed;
			}
		} );
		return measured ? ok : null;
	}

	/* ---- Scene ---- */

	function LayerControl( props ) {
		var layer = props.layer;
		var url = props.attributes[ layer.key + 'Url' ];
		function set( media ) {
			var next = {};
			next[ layer.key + 'Id' ] = media ? media.id : undefined;
			next[ layer.key + 'Url' ] = media ? media.url : undefined;
			if ( layer.key === 'back' ) {
				next.alt = media ? media.alt || '' : '';
			}
			props.setAttributes( next );
		}
		return el( c.BaseControl, { __nextHasNoMarginBottom: true, id: 'ps-' + layer.key, label: layer.label, help: layer.help },
			url && el( 'img', { src: url, alt: '', style: { display: 'block', width: '100%', aspectRatio: '16/9', objectFit: 'cover', marginBottom: 8, background: 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0/16px 16px' } } ),
			layer.key !== 'back' && url && /\.jpe?g($|\?)/i.test( url ) && el( c.Notice, { status: 'warning', isDismissible: false }, __( 'This is a JPEG, so it has no transparent areas and will hide what is behind it. Use a PNG or WebP cutout.', 'parallax-story' ) ),
			el( be.MediaUploadCheck, null,
				el( be.MediaUpload, {
					allowedTypes: [ 'image' ],
					value: props.attributes[ layer.key + 'Id' ],
					onSelect: set,
					render: function ( m ) {
						return el( c.Flex, { justify: 'flex-start' },
							el( c.Button, { variant: 'secondary', size: 'compact', onClick: m.open }, url ? __( 'Replace', 'parallax-story' ) : __( 'Choose picture', 'parallax-story' ) ),
							url && el( c.Button, { variant: 'tertiary', size: 'compact', isDestructive: true, onClick: function () { set( null ); } }, __( 'Remove', 'parallax-story' ) )
						);
					},
				} )
			)
		);
	}

	wp.blocks.registerBlockType( 'parallax-story/scene', {
		edit: function ( props ) {
			var a = props.attributes;
			var set = props.setAttributes;
			var ref = useRef();
			var preview = useState( 0.15 );
			var readable = useState( null );
			var hasPicture = a.backUrl || a.midUrl || a.nearUrl;
			var at = a.position.split( ' ' );

			var content = wp.data.useSelect( function ( select ) {
				return props.isSelected || select( 'core/block-editor' ).hasSelectedInnerBlock( props.clientId, true )
					? select( 'core/block-editor' ).getBlocks( props.clientId ) : null;
			}, [ props.isSelected, props.clientId ] );

			useEffect( function () {
				if ( ! content ) {
					return;
				}
				var timer = setTimeout( function () {
					if ( ref.current ) {
						readable[ 1 ]( checkReadability( ref.current, a ) );
					}
				}, 500 );
				return function () { clearTimeout( timer ); };
			}, [ content, a ] );

			var blockProps = be.useBlockProps( {
				ref: ref,
				className: 'is-editing' + ( a.tucked ? ' ps-tucked' : '' ),
				style: {
					'--ps-focal': a.focalPoint.x * 100 + '% ' + a.focalPoint.y * 100 + '%',
					'--ps-copy-width': a.copyWidth + 'rem',
					'--ps-veil': a.veilColor,
					'--ps-veil-strength': a.veil / 100,
				},
			} );
			var inner = be.useInnerBlocksProps( { className: 'ps-copy-inner' }, {
				template: [
					[ 'core/heading', { placeholder: __( 'What happens here?', 'parallax-story' ) } ],
					[ 'core/paragraph', { placeholder: __( 'One or two sentences.', 'parallax-story' ) } ],
				],
				templateLock: false,
			} );
			var gap = { __nextHasNoMarginBottom: true, __next40pxDefaultSize: true };

			return el( Fragment, null,
				PositionControl && el( be.BlockControls, { group: 'block' },
					el( PositionControl, {
						label: __( 'Text position', 'parallax-story' ),
						value: a.position,
						onChange: function ( v ) { set( { position: v === 'center' ? 'center center' : v } ); },
					} )
				),
				el( be.InspectorControls, null,
					el( c.PanelBody, { title: __( 'Pictures', 'parallax-story' ) },
						el( VStack, { spacing: 5 },
							LAYERS.map( function ( layer ) {
								return el( LayerControl, { key: layer.key, layer: layer, attributes: a, setAttributes: set } );
							} ),
							a.backUrl && el( c.TextareaControl, {
								__nextHasNoMarginBottom: true,
								label: __( 'Describe the scene', 'parallax-story' ),
								help: __( 'Read out to people who can’t see the pictures.', 'parallax-story' ),
								value: a.alt,
								onChange: function ( v ) { set( { alt: v } ); },
							} ),
							a.backUrl && el( c.FocalPointPicker, {
								__nextHasNoMarginBottom: true,
								label: __( 'Keep in view on narrow screens', 'parallax-story' ),
								url: a.backUrl,
								value: a.focalPoint,
								onChange: function ( v ) { set( { focalPoint: v } ); },
							} )
						)
					),
					el( c.PanelBody, { title: __( 'Movement', 'parallax-story' ) },
						el( VStack, { spacing: 5 },
							el( c.RangeControl, Object.assign( {}, gap, {
								label: __( 'Preview scrolling', 'parallax-story' ),
								help: __( 'Only a preview. It isn’t saved.', 'parallax-story' ),
								min: 0, max: 100, withInputField: false,
								value: Math.round( preview[ 0 ] * 100 ),
								onChange: function ( v ) { preview[ 1 ]( v / 100 ); },
							} ) ),
							el( c.SelectControl, Object.assign( {}, gap, {
								label: __( 'Camera', 'parallax-story' ),
								value: a.camera,
								options: [
									{ value: 'forward', label: __( 'Moves forward', 'parallax-story' ) },
									{ value: 'back', label: __( 'Pulls back', 'parallax-story' ) },
									{ value: 'left', label: __( 'Moves left', 'parallax-story' ) },
									{ value: 'right', label: __( 'Moves right', 'parallax-story' ) },
									{ value: 'up', label: __( 'Moves up', 'parallax-story' ) },
									{ value: 'down', label: __( 'Moves down', 'parallax-story' ) },
								],
								onChange: function ( v ) { set( { camera: v } ); },
							} ) ),
							el( c.RangeControl, Object.assign( {}, gap, {
								label: __( 'Depth', 'parallax-story' ),
								min: 0, max: 2, step: 0.1,
								value: a.strength,
								onChange: function ( v ) { set( { strength: v } ); },
							} ) ),
							el( c.SelectControl, Object.assign( {}, gap, {
								label: __( 'How this scene arrives', 'parallax-story' ),
								help: __( 'The first scene is already there, so this has no effect on it.', 'parallax-story' ),
								value: a.enter,
								options: [
									{ value: 'through', label: __( 'Step through the last scene', 'parallax-story' ) },
									{ value: 'wipe', label: __( 'Slide in from the right', 'parallax-story' ) },
									{ value: 'rise', label: __( 'Rise from below', 'parallax-story' ) },
									{ value: 'fade', label: __( 'Fade in', 'parallax-story' ) },
								],
								onChange: function ( v ) { set( { enter: v } ); },
							} ) )
						)
					),
					el( c.PanelBody, { title: __( 'Text', 'parallax-story' ) },
						el( VStack, { spacing: 5 },
							readable[ 0 ] === false && el( c.Notice, { status: 'warning', isDismissible: false }, __( 'Some of this text is hard to read against the picture. Move it, change its colour, or add a soft shade.', 'parallax-story' ) ),
							readable[ 0 ] === true && el( c.Notice, { status: 'success', isDismissible: false }, __( 'The text is easy to read here.', 'parallax-story' ) ),
							el( c.RangeControl, Object.assign( {}, gap, {
								label: __( 'Text width', 'parallax-story' ),
								min: 16, max: 100,
								value: a.copyWidth,
								onChange: function ( v ) { set( { copyWidth: v } ); },
							} ) ),
							el( c.ToggleControl, {
								__nextHasNoMarginBottom: true,
								label: __( 'Tuck behind the middle and front', 'parallax-story' ),
								help: __( 'Good for a big title. Keep most of each letter showing.', 'parallax-story' ),
								checked: a.tucked,
								onChange: function ( v ) { set( { tucked: v } ); },
							} ),
							el( c.RangeControl, Object.assign( {}, gap, {
								label: __( 'Soft shade behind the text', 'parallax-story' ),
								min: 0, max: 100, step: 5,
								value: a.veil,
								onChange: function ( v ) { set( { veil: v } ); },
							} ) ),
							a.veil > 0 && el( c.ColorPalette, {
								value: a.veilColor,
								clearable: false,
								colors: [ { name: __( 'Dark', 'parallax-story' ), color: '#14141c' }, { name: __( 'Light', 'parallax-story' ), color: '#faf7f0' } ],
								onChange: function ( v ) { set( { veilColor: ( v || '#14141c' ).slice( 0, 7 ) } ); },
							} )
						)
					)
				),
				el( 'section', blockProps,
					LAYERS.map( function ( layer ) {
						var url = a[ layer.key + 'Url' ];
						return url && el( 'div', {
							key: layer.key,
							className: 'ps-layer ps-' + layer.key,
							style: { transform: engine.transform( layer.key, a.camera, preview[ 0 ], a.strength ) },
						}, el( 'img', { src: url, alt: '' } ) );
					} ),
					hasPicture
						? el( 'div', { className: 'ps-copy ps-y-' + at[ 0 ] + ' ps-x-' + at[ 1 ] }, el( 'div', inner ) )
						: el( 'div', { className: 'ps-empty' },
							el( be.MediaPlaceholder, {
								icon: 'format-image',
								labels: {
									title: __( 'Start with the back picture', 'parallax-story' ),
									instructions: __( 'Choose the full view for this scene. Then add the middle and front cutouts in the sidebar.', 'parallax-story' ),
								},
								allowedTypes: [ 'image' ],
								accept: 'image/*',
								onSelect: function ( m ) { set( { backId: m.id, backUrl: m.url, alt: m.alt || '' } ); },
							} )
						)
				)
			);
		},
		save: save,
	} );
} )( window.wp );

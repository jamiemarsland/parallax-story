( function () {
	var engine = window.ParallaxStory;
	var clamp = engine.clamp;
	var HALF = 0.22; // Half the length of a scene change, measured in scenes.
	var reduced = window.matchMedia( '(prefers-reduced-motion: reduce)' );
	var finePointer = window.matchMedia( '(hover: hover) and (pointer: fine)' );

	function ease( t ) {
		return t * t * ( 3 - 2 * t );
	}
	// A soft edge that crosses the stage from the right or from below.
	function sweep( direction, t ) {
		var edge = 100 - ease( t ) * 130;
		return 'linear-gradient(' + direction + ', transparent ' + edge.toFixed( 2 ) + '%, #000 ' + ( edge + 30 ).toFixed( 2 ) + '%)';
	}
	function ramp( value, from, to ) {
		return ease( clamp( ( value - from ) / ( to - from ), 0, 1 ) );
	}

	// Sticky positioning fails inside a clipped ancestor. Leave the scenes stacked there.
	function canStick( el ) {
		for ( var p = el.parentElement; p && p !== document.body; p = p.parentElement ) {
			var style = getComputedStyle( p );
			if ( /auto|scroll|hidden/.test( style.overflowX + style.overflowY ) ) {
				return false;
			}
		}
		return true;
	}

	function Story( root ) {
		var stage = root.querySelector( '.ps-stage' );
		var scenes = Array.from( stage.children ).map( function ( el ) {
			return {
				el: el,
				copy: el.querySelector( '.ps-copy' ),
				inner: el.querySelector( '.ps-copy-inner' ),
				camera: el.dataset.camera,
				enter: el.dataset.enter,
				strength: parseFloat( el.dataset.strength ) || 0,
				layers: engine.LAYERS.map( function ( name ) {
					return { name: name, el: el.querySelector( '.ps-' + name ) };
				} ).filter( function ( layer ) {
					return layer.el;
				} ),
			};
		} );
		var last = scenes.length - 1;
		var live = false;
		var onScreen = false;
		var frame = 0;
		var now = null;
		var pointer = { x: 0, y: 0, toX: 0, toY: 0 };

		function travel() {
			return root.offsetHeight - stage.offsetHeight;
		}
		function target() {
			var top = parseFloat( getComputedStyle( stage ).top ) || 0;
			return clamp( ( top - root.getBoundingClientRect().top ) / travel(), 0, 1 ) * scenes.length;
		}

		function draw( s ) {
			var w = stage.offsetWidth;
			var h = stage.offsetHeight;
			scenes.forEach( function ( scene, i ) {
				var next = scenes[ i + 1 ];
				var arriving = i === 0 ? 1 : clamp( ( s - i + HALF ) / ( 2 * HALF ), 0, 1 );
				var leaving = next ? clamp( ( s - i - 1 + HALF ) / ( 2 * HALF ), 0, 1 ) : 0;
				var shown = arriving > 0 && leaving < 1;
				var style = scene.el.style;
				var mask = 'none';
				var opacity = 1;
				var boost = 1;

				// Opacity, not visibility, on the text: screen readers keep the whole story.
				scene.el.classList.toggle( 'is-offstage', ! shown );
				if ( ! shown ) {
					scene.copy.style.opacity = 0;
					scene.copy.style.pointerEvents = 'none';
					style.maskImage = style.webkitMaskImage = 'none';
					return;
				}

				if ( arriving < 1 ) {
					if ( scene.enter === 'wipe' ) {
						mask = sweep( 'to right', arriving );
					} else if ( scene.enter === 'rise' ) {
						mask = sweep( 'to bottom', arriving );
					} else if ( scene.enter === 'fade' ) {
						opacity = ease( arriving );
					}
				}
				var opening = leaving > 0 && next.enter === 'through';
				if ( opening ) {
					// The scene opens from the middle while the camera pushes past its front layer.
					var edge = ( Math.hypot( w, h ) / 2 / 0.6 ) * leaving * leaving;
					mask = 'radial-gradient(circle at 50% 50%, transparent ' + ( edge * 0.6 ).toFixed( 1 ) + 'px, #000 ' + ( edge + 0.5 ).toFixed( 1 ) + 'px)';
					boost = 1 + 0.45 * ease( leaving );
				}
				style.zIndex = opening ? scenes.length + 1 : i;
				style.maskImage = style.webkitMaskImage = mask;
				style.opacity = opacity;

				var time = clamp( ( s - i + HALF ) / ( 1 + 2 * HALF ), 0, 1 );
				scene.layers.forEach( function ( layer ) {
					layer.el.style.transform = engine.transform( layer.name, scene.camera, time, scene.strength, -pointer.x, -pointer.y, boost );
				} );

				var copyIn = i === 0 ? 1 : ramp( s, i + 0.02, i + HALF );
				var copyOut = i === last ? 0 : ramp( s, i + 1 - HALF - 0.1, i + 1 - HALF + 0.02 );
				scene.copy.style.opacity = copyIn * ( 1 - copyOut );
				scene.copy.style.pointerEvents = copyIn * ( 1 - copyOut ) > 0.5 ? '' : 'none';
				scene.inner.style.transform = 'translate3d(0,' + ( 36 * ( 1 - copyIn ) - 48 * copyOut ).toFixed( 1 ) + 'px,0)';
			} );
		}

		function tick() {
			frame = 0;
			if ( ! live ) {
				return;
			}
			var goal = target();
			now = now === null || Math.abs( goal - now ) > 1.5 ? goal : now + ( goal - now ) * 0.2;
			pointer.x += ( pointer.toX - pointer.x ) * 0.08;
			pointer.y += ( pointer.toY - pointer.y ) * 0.08;
			var settled = Math.abs( goal - now ) < 0.0005;
			if ( settled ) {
				now = goal;
			}
			draw( now );
			if ( ! settled || Math.abs( pointer.toX - pointer.x ) + Math.abs( pointer.toY - pointer.y ) > 0.002 ) {
				request();
			}
		}
		function request() {
			if ( ! frame && live && onScreen ) {
				frame = requestAnimationFrame( tick );
			}
		}

		function reset() {
			scenes.forEach( function ( scene ) {
				scene.el.classList.remove( 'is-offstage' );
				[ 'zIndex', 'maskImage', 'webkitMaskImage', 'opacity' ].forEach( function ( key ) {
					scene.el.style[ key ] = '';
				} );
				scene.copy.style.opacity = scene.copy.style.pointerEvents = scene.inner.style.transform = '';
				scene.layers.forEach( function ( layer ) {
					layer.el.style.transform = '';
				} );
			} );
		}

		function setMode() {
			live = ! reduced.matches && scenes.length > 0 && canStick( root );
			root.classList.toggle( 'is-live', live );
			now = null;
			if ( live ) {
				draw( target() );
				request();
			} else {
				reset();
			}
		}

		// Tabbing to a link in a later scene brings that scene into view.
		stage.addEventListener( 'focusin', function ( event ) {
			if ( ! live || ! event.target.matches( ':focus-visible' ) ) {
				return;
			}
			var i = scenes.findIndex( function ( scene ) {
				return scene.el.contains( event.target );
			} );
			var rest = i === 0 ? 0 : i + 0.45;
			if ( i > -1 && Math.abs( target() - rest ) > 0.25 ) {
				var top = parseFloat( getComputedStyle( stage ).top ) || 0;
				window.scrollTo( { top: root.getBoundingClientRect().top + window.scrollY - top + ( rest / scenes.length ) * travel(), behavior: 'instant' } );
			}
		} );
		// A browser may scroll the clipped stage itself to reach a focused link.
		stage.addEventListener( 'scroll', function () {
			stage.scrollTop = stage.scrollLeft = 0;
		} );
		if ( finePointer.matches ) {
			stage.addEventListener( 'pointermove', function ( event ) {
				var box = stage.getBoundingClientRect();
				pointer.toX = clamp( ( ( event.clientX - box.left ) / box.width ) * 2 - 1, -1, 1 );
				pointer.toY = clamp( ( ( event.clientY - box.top ) / box.height ) * 2 - 1, -1, 1 );
				request();
			} );
		}
		new IntersectionObserver( function ( entries ) {
			onScreen = entries[ entries.length - 1 ].isIntersecting;
			request();
		}, { rootMargin: '20%' } ).observe( root );
		window.addEventListener( 'scroll', request, { passive: true } );
		window.addEventListener( 'resize', request );
		reduced.addEventListener( 'change', setMode );
		setMode();

		// Decode later scenes ahead of time, so they don't stutter or flash as they arrive.
		window.addEventListener( 'load', function () {
			stage.querySelectorAll( '.ps-layer img' ).forEach( function ( img ) {
				img.decode().catch( function () {} );
			} );
		} );
	}

	document.querySelectorAll( '.wp-block-parallax-story-story' ).forEach( Story );
} )();

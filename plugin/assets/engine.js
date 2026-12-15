/* Camera maths, shared by the front end and the editor preview. */
( function () {
	// How far each layer travels. Nearer layers move more, which is what reads as depth.
	var LAYERS = {
		back: { zoom: 0.1, pan: 0.025, pointer: 0.004 },
		mid: { zoom: 0.24, pan: 0.045, pointer: 0.008 },
		near: { zoom: 0.6, pan: 0.075, pointer: 0.014 },
	};
	var PAN = { left: [ 1, 0 ], right: [ -1, 0 ], up: [ 0, 1 ], down: [ 0, -1 ] };

	function clamp( n, min, max ) {
		return Math.min( max, Math.max( min, n ) );
	}

	/*
	 * time: 0 to 1 through the scene. pointerX / pointerY: -1 to 1.
	 * A layer never moves further than its enlargement covers, so a picture's
	 * cut edge can't slide into view.
	 */
	function transform( name, camera, time, strength, pointerX, pointerY, boost ) {
		var layer = LAYERS[ name ];
		var x = ( pointerX || 0 ) * layer.pointer;
		var y = ( pointerY || 0 ) * layer.pointer;
		var scale = 1 + 2 * layer.pointer;
		var pan = PAN[ camera ];

		if ( pan ) {
			var reach = layer.pan * strength;
			scale += 2 * reach;
			x += pan[ 0 ] * reach * ( 1 - 2 * time );
			y += pan[ 1 ] * reach * ( 1 - 2 * time );
		} else {
			scale += layer.zoom * strength * ( camera === 'back' ? 1 - time : time );
		}
		scale *= boost || 1;
		return 'translate3d(' + ( x * 100 ).toFixed( 3 ) + '%,' + ( y * 100 ).toFixed( 3 ) + '%,0) scale(' + scale.toFixed( 4 ) + ')';
	}

	window.ParallaxStory = { LAYERS: Object.keys( LAYERS ), clamp: clamp, transform: transform };
} )();

import {
	DROP_SHADOW_PRESETS,
	applyDropShadowPreset,
	dropShadowMatchesPreset,
	getDropShadowCss,
	getMatchingDropShadowPreset,
	normalizeDropShadowColor,
} from './presets';

describe( 'drop shadow presets', () => {
	it( 'matches the default preset even when numeric fields are strings', () => {
		const shadow = {
			color: '#3f3f37',
			opacity: '0.85',
			horizontal: '2',
			vertical: '2',
			blur: '10',
			spread: '2',
			inset: false,
			enabled: true,
		};

		expect( getMatchingDropShadowPreset( shadow )?.slug ).toBe( 'default' );
	} );

	it( 'treats rgba colors as the same hex preset color', () => {
		expect( normalizeDropShadowColor( 'rgba(63, 63, 55, 0.85)' ) ).toBe( '#3f3f37' );
		expect(
			dropShadowMatchesPreset(
				{
					color: 'rgba(63, 63, 55, 1)',
					opacity: 0.85,
					horizontal: 2,
					vertical: 2,
					blur: 10,
					spread: 2,
					inset: false,
				},
				DROP_SHADOW_PRESETS[ 0 ]
			)
		).toBe( true );
	} );

	it( 'returns null when the shadow has been customized', () => {
		expect(
			getMatchingDropShadowPreset( {
				...DROP_SHADOW_PRESETS[ 0 ],
				blur: 11,
			} )
		).toBeNull();
	} );

	it( 'applies preset values without dropping enabled state fields', () => {
		expect(
			applyDropShadowPreset(
				{
					enabled: false,
					color: '#ffffff',
				},
				DROP_SHADOW_PRESETS[ 2 ]
			)
		).toEqual( {
			enabled: true,
			color: '#000000',
			opacity: 0.2,
			horizontal: 6,
			vertical: 6,
			blur: 9,
			spread: 0,
			inset: false,
		} );
	} );

	it( 'builds a CSS box-shadow from preset fields', () => {
		expect( getDropShadowCss( DROP_SHADOW_PRESETS[ 4 ] ) ).toBe(
			'6px 6px 0px 0px rgba(0, 0, 0, 0.2)'
		);
	} );
} );

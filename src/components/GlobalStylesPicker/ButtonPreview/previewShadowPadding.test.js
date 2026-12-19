import { DROP_SHADOW_PRESETS } from '../../DropShadow/presets';
import {
	getDropShadowOverflow,
	getPreviewShadowPadding,
} from './previewShadowPadding';

describe( 'preview shadow padding', () => {
	it( 'reserves room for the deep preset shadow', () => {
		const deep = {
			...DROP_SHADOW_PRESETS.find( ( preset ) => 'deep' === preset.slug ),
			enabled: true,
		};

		expect( getDropShadowOverflow( deep ) ).toEqual( {
			top: 38,
			right: 62,
			bottom: 62,
			left: 38,
		} );
		expect( getPreviewShadowPadding( deep, 1 ) ).toEqual( {
			paddingTop: 46,
			paddingRight: 70,
			paddingBottom: 70,
			paddingLeft: 46,
		} );
	} );

	it( 'scales the reserved shadow space with the preview', () => {
		const deep = {
			...DROP_SHADOW_PRESETS.find( ( preset ) => 'deep' === preset.slug ),
			enabled: true,
		};

		expect( getPreviewShadowPadding( deep, 0.5 ) ).toEqual( {
			paddingTop: 27,
			paddingRight: 39,
			paddingBottom: 39,
			paddingLeft: 27,
		} );
	} );

	it( 'keeps the default padding when the shadow is inset or disabled', () => {
		expect(
			getPreviewShadowPadding(
				{
					enabled: true,
					inset: true,
					horizontal: 12,
					vertical: 12,
					blur: 50,
					spread: 0,
				},
				1
			)
		).toEqual( {
			paddingTop: 8,
			paddingRight: 8,
			paddingBottom: 8,
			paddingLeft: 8,
		} );
		expect( getPreviewShadowPadding( { enabled: false, blur: 50 }, 1 ) ).toEqual( {
			paddingTop: 8,
			paddingRight: 8,
			paddingBottom: 8,
			paddingLeft: 8,
		} );
	} );
} );

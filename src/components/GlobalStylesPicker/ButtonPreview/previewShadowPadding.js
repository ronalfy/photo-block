/**
 * Preview padding helpers for scaled global style hover previews.
 */

export const PREVIEW_PADDING = 8;

/**
 * Convert a preview value to a number.
 *
 * @param {*}      value    Raw value.
 * @param {number} fallback Fallback when the value is empty.
 * @return {number} Numeric value.
 */
const toPreviewNumber = ( value, fallback = 0 ) => {
	if ( '' === value || null === value || undefined === value ) {
		return fallback;
	}

	const parsed = Number( value );
	return Number.isNaN( parsed ) ? fallback : parsed;
};

/**
 * Extra space a drop shadow needs outside the preview box.
 *
 * offsetWidth and offsetHeight exclude shadows, so the scaled wrapper
 * must reserve this room before clipping.
 *
 * @param {Object} shadow Drop shadow attributes.
 * @return {{ top: number, right: number, bottom: number, left: number }} Unscaled overflow in pixels.
 */
export const getDropShadowOverflow = ( shadow = {} ) => {
	if ( ! shadow?.enabled || shadow.inset ) {
		return { top: 0, right: 0, bottom: 0, left: 0 };
	}

	const horizontal = toPreviewNumber( shadow.horizontal );
	const vertical = toPreviewNumber( shadow.vertical );
	const blur = Math.max( 0, toPreviewNumber( shadow.blur ) );
	const spread = toPreviewNumber( shadow.spread );
	const extent = Math.max( 0, blur + spread );

	return {
		top: Math.max( 0, extent - vertical ),
		right: Math.max( 0, extent + horizontal ),
		bottom: Math.max( 0, extent + vertical ),
		left: Math.max( 0, extent - horizontal ),
	};
};

/**
 * Padding that keeps the scaled shadow visible inside the clipped preview.
 *
 * @param {Object} shadow Drop shadow attributes.
 * @param {number} scale  Preview scale factor.
 * @return {{ paddingTop: number, paddingRight: number, paddingBottom: number, paddingLeft: number }} Padding in pixels.
 */
export const getPreviewShadowPadding = ( shadow = {}, scale = 1 ) => {
	const overflow = getDropShadowOverflow( shadow );
	const previewScale = toPreviewNumber( scale, 1 );

	return {
		paddingTop: PREVIEW_PADDING + Math.ceil( overflow.top * previewScale ),
		paddingRight: PREVIEW_PADDING + Math.ceil( overflow.right * previewScale ),
		paddingBottom: PREVIEW_PADDING + Math.ceil( overflow.bottom * previewScale ),
		paddingLeft: PREVIEW_PADDING + Math.ceil( overflow.left * previewScale ),
	};
};

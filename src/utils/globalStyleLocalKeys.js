/**
 * Photo Advanced attributes that stay with the block, not a global style.
 */
export const PHOTO_LOCAL_ADVANCED_KEYS = [
	'htmlAnchor',
	'figureCSSClasses',
	'imageCSSClasses',
	'customAttributes',
	'skipLazyLoading',
	'imageProtectionEnabled',
	'hideOnMobile',
	'hideOnTablet',
	'hideOnDesktop',
];

/**
 * Caption Advanced attributes that stay with the block, not a global style.
 */
export const CAPTION_LOCAL_ADVANCED_KEYS = [
	'htmlAnchor',
	'captionCSSClasses',
	'customAttributes',
	'hideOnMobile',
	'hideOnTablet',
	'hideOnDesktop',
];

/**
 * Remove per-block Advanced keys from a global style attribute object.
 *
 * @param {Object} attributes Attribute object.
 * @param {string} type       photo|caption.
 * @return {Object} Attributes without local Advanced keys.
 */
export const omitLocalAdvancedKeys = ( attributes = {}, type = 'photo' ) => {
	const next = { ...attributes };
	const keys = 'caption' === type ? CAPTION_LOCAL_ADVANCED_KEYS : PHOTO_LOCAL_ADVANCED_KEYS;
	keys.forEach( ( key ) => {
		delete next[ key ];
	} );
	if ( 'photo' === type ) {
		delete next.cssGramFilter;
	}
	return next;
};

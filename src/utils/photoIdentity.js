/**
 * Photo attributes that belong to the image, not a global style.
 */
export const PHOTO_IDENTITY_KEYS = [
	'imageData',
	'photoMode',
	'imageSize',
	'imageSizeOverride',
];

/**
 * Remove photo identity keys from a style attribute object.
 *
 * @param {Object} attributes Attribute object.
 * @return {Object} Attributes without photo identity keys.
 */
export const omitPhotoIdentity = ( attributes = {} ) => {
	const next = { ...attributes };
	PHOTO_IDENTITY_KEYS.forEach( ( key ) => {
		delete next[ key ];
	} );
	return next;
};

/**
 * Pick photo identity keys from a block attribute object.
 *
 * @param {Object} attributes Attribute object.
 * @return {Object} Photo identity attributes.
 */
export const pickPhotoIdentity = ( attributes = {} ) => {
	const identity = {};
	PHOTO_IDENTITY_KEYS.forEach( ( key ) => {
		if ( undefined !== attributes[ key ] ) {
			identity[ key ] = attributes[ key ];
		}
	} );
	return identity;
};

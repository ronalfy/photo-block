import { isURL as wpIsURL, isValidFragment, isValidPath } from '@wordpress/url';

/**
 * Whether a value is a site-relative path (leading slash).
 *
 * @param {string} value Value to check.
 * @return {boolean} True when the value is a valid relative path.
 */
export const isRelativePath = ( value ) => {
	if ( ! value || '/' !== value.charAt( 0 ) ) {
		return false;
	}

	const hashIndex = value.indexOf( '#' );
	if ( -1 === hashIndex ) {
		return isValidPath( value );
	}

	return isValidPath( value.slice( 0, hashIndex ) ) && isValidFragment( value.slice( hashIndex ) );
};

/**
 * Whether a value is a full URL or a hash fragment.
 *
 * @param {string} value Value to check.
 * @return {boolean} True when the value is a valid URL or hash.
 */
const isURL = ( value ) => {
	if ( '' === value ) {
		return false;
	}

	const isUrl = wpIsURL( value );

	// If URL is a valid anchor link, return true.
	if ( ! isUrl && isValidFragment( value ) ) {
		return true;
	}

	return isUrl;
};

export default isURL;

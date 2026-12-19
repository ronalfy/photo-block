import {
	isURL as wpIsURL,
	isValidFragment,
	isValidPath,
	isValidQueryString,
} from '@wordpress/url';

/**
 * Whether a value is a site-relative path (leading slash).
 *
 * Accepts a path, optional query string, and optional hash fragment.
 *
 * @param {string} value Value to check.
 * @return {boolean} True when the value is a valid relative path.
 */
export const isRelativePath = ( value ) => {
	if ( ! value || '/' !== value.charAt( 0 ) ) {
		return false;
	}

	let pathAndQuery = value;
	const hashIndex = value.indexOf( '#' );

	if ( -1 !== hashIndex ) {
		if ( ! isValidFragment( value.slice( hashIndex ) ) ) {
			return false;
		}
		pathAndQuery = value.slice( 0, hashIndex );
	}

	const queryIndex = pathAndQuery.indexOf( '?' );
	if ( -1 === queryIndex ) {
		return isValidPath( pathAndQuery );
	}

	return (
		isValidPath( pathAndQuery.slice( 0, queryIndex ) ) &&
		isValidQueryString( pathAndQuery.slice( queryIndex + 1 ) )
	);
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

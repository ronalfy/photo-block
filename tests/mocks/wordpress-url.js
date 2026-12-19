/**
 * Jest stand-in for @wordpress/url using the same validators as WordPress.
 */

export const isURL = ( url ) => {
	try {
		new URL( url );
		return true;
	} catch {
		return false;
	}
};

export const isValidPath = ( path ) => {
	if ( ! path ) {
		return false;
	}

	return /^[^\s#?]+$/.test( path );
};

export const isValidFragment = ( fragment ) => {
	if ( ! fragment ) {
		return false;
	}

	return /^#[^\s#?\/]*$/.test( fragment );
};

export const isValidQueryString = ( queryString ) => {
	if ( ! queryString ) {
		return false;
	}

	return /^[^\s#?\/]+$/.test( queryString );
};

export const filterURLForDisplay = ( url ) => url;

import isURL, { isRelativePath } from './isURL';

const isValidLink = ( value ) => isURL( value ) || isRelativePath( value );

describe( 'custom link validation', () => {
	it.each( [
		[ '#section', true ],
		[ '/', true ],
		[ '/page#section', true ],
		[ '/page?foo=bar', true ],
		[ '/page?foo=bar#section', true ],
		[ 'https://example.com/path', true ],
		[ 'https://example.com/path?foo=bar', true ],
		[ 'https://example.com/path#hash', true ],
		[ 'About page', false ],
		[ 'page', false ],
		[ '', false ],
	] )( 'treats %s as valid=%s', ( value, expected ) => {
		expect( isValidLink( value ) ).toBe( expected );
	} );

	it( 'accepts hash fragments without treating them as full URLs', () => {
		expect( isURL( '#section' ) ).toBe( true );
		expect( isRelativePath( '#section' ) ).toBe( false );
	} );

	it( 'accepts the root path and hashed relative paths', () => {
		expect( isRelativePath( '/' ) ).toBe( true );
		expect( isRelativePath( '/page#section' ) ).toBe( true );
	} );

	it( 'accepts relative paths with query strings', () => {
		expect( isRelativePath( '/page?foo=bar' ) ).toBe( true );
		expect( isRelativePath( '/page?foo=bar#section' ) ).toBe( true );
	} );
} );

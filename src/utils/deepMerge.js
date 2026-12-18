/**
 * Recursively merge source into target, matching PHP array_replace_recursive().
 *
 * Later values win. Nested objects merge; arrays and scalars replace.
 *
 * @param {Object} target Base object.
 * @param {Object} source Override object.
 * @return {Object} Merged object.
 */
const deepMerge = ( target, source ) => {
	if ( ! source || 'object' !== typeof source || Array.isArray( source ) ) {
		return undefined === source ? target : source;
	}

	const output = ( target && 'object' === typeof target && ! Array.isArray( target ) ) ? { ...target } : {};

	Object.keys( source ).forEach( ( key ) => {
		const sourceValue = source[ key ];
		if ( sourceValue && 'object' === typeof sourceValue && ! Array.isArray( sourceValue ) ) {
			output[ key ] = deepMerge( output[ key ], sourceValue );
		} else if ( undefined !== sourceValue ) {
			output[ key ] = sourceValue;
		}
	} );

	return output;
};

export default deepMerge;

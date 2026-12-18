import shorthandCSS from './ShorthandCSS';
import rgb2hex from 'rgb2hex';
import hexToRgba from 'hex-to-rgba';

/**
 * Whether a responsive value is explicitly set.
 *
 * @param {*} value Value to test.
 * @return {boolean} True when the value should be treated as set.
 */
export const isExplicitValue = ( value ) => {
	if ( typeof value === 'boolean' ) {
		return true;
	}
	if ( value === null || typeof value === 'undefined' ) {
		return false;
	}
	if ( typeof value === 'string' && '' === value ) {
		return false;
	}
	return true;
};

const shorthandCSSUnits = ( top, topUnit, right, rightUnit, bottom, bottomUnit, left, leftUnit ) => {
	if ( '' === top && '' === right && '' === bottom && '' === left ) {
		return;
	}

	// Check if top, right, bottom, left are the strings.
	if ( 'string' !== typeof top ) {
		top = ( parseFloat( top ) != 0 && '' !== top ) ? parseFloat( top ) + topUnit + ' ' : '0 '; // eslint-disable-line eqeqeq
	} else {
		top = `${ top }${ topUnit } `;
	}
	if ( 'string' !== typeof right ) {
		right = ( parseFloat( right ) != 0 && '' !== right ) ? parseFloat( right ) + rightUnit + ' ' : '0 '; // eslint-disable-line eqeqeq
	} else {
		right = `${ right }${ rightUnit } `;
	}
	if ( 'string' !== typeof bottom ) {
		bottom = ( parseFloat( bottom ) != 0 && '' !== bottom ) ? parseFloat( bottom ) + bottomUnit + ' ' : '0 '; // eslint-disable-line eqeqeq
	} else {
		bottom = `${ bottom }${ bottomUnit } `;
	}
	if ( 'string' !== typeof left ) {
		left = ( parseFloat( left ) != 0 && '' !== left ) ? parseFloat( left ) + leftUnit + ' ' : '0 '; // eslint-disable-line eqeqeq
	} else {
		left = `${ left }${ leftUnit } `;
	}

	if ( right === left ) {
		left = '';

		if ( top === bottom ) {
			bottom = '';

			if ( top === right ) {
				right = '';
			}
		}
	}

	const output = top + right + bottom + left;

	return output.trim();
};

/**
 * Get a value with unit based on screen size.
 *
 * @param {string} screenSize  desktop|tablet|mobile.
 * @param {Object} valueObject Value object with unit.
 *
 * @return {string} CSS value for screen size.
 */
export const getValueWithUnit = ( screenSize, valueObject ) => {
	if ( typeof valueObject === 'undefined' ) {
		return '';
	}
	const width = geHierarchicalPlaceholderValue( valueObject, screenSize, valueObject[ screenSize ]?.width, 'width' ); // Width is misleading as it can also be height.

	if ( ! isExplicitValue( width ) ) {
		return '';
	}

	const unit = getHierarchicalValueUnit( valueObject, screenSize, valueObject[ screenSize ]?.unit, 'unit' );

	// Get RegEx to check for numbers only. IF not a match, then unit should be empty.
	const numberOnly = String( width ).match( /^(-)?[0-9]*\.?[0-9]+$/ );
	if ( numberOnly ) {
		return `${ width }${ unit };`;
	}

	// Build CSS.
	return `${ width };`;
};

/**
 * Build CSS rules for dimensions and screen size.
 *
 * @param {Object} props      Dimensions object.
 * @param {string} screenSize mobile|tablet|desktop.
 *
 * @return {string} CSS rules.
 */
export function buildDimensionsCSS( props, screenSize ) {
	if ( typeof screenSize === 'undefined' || typeof props === 'undefined' ) {
		return '';
	}
	screenSize = screenSize.toLowerCase();
	const dimensions = props[ screenSize ];
	if ( ! dimensions ) {
		return '';
	}

	if ( 'desktop' === screenSize ) {
		const unitSync = dimensions.unitSync;
		if ( unitSync ) {
			return shorthandCSS( dimensions.top, dimensions.top, dimensions.top, dimensions.top, dimensions.topUnit ) || '';
		}
		const top = dimensions.top;
		const topUnit = dimensions.topUnit;
		const right = dimensions.right;
		const rightUnit = dimensions.rightUnit;
		const bottom = dimensions.bottom;
		const bottomUnit = dimensions.bottomUnit;
		const left = dimensions.left;
		const leftUnit = dimensions.leftUnit;

		return shorthandCSSUnits( top, topUnit, right, rightUnit, bottom, bottomUnit, left, leftUnit ) || '';
	}

	if ( 'tablet' === screenSize || 'mobile' === screenSize ) {
		if ( true === getHierarchicalValueUnitSync( props, screenSize, dimensions.unitSync ) ) {
			const topValue = geHierarchicalPlaceholderValue( props, screenSize, dimensions.top, 'top' );
			const topUnit = geHierarchicalPlaceholderValue( props, screenSize, dimensions.topUnit, 'topUnit' );
			return shorthandCSS( topValue, topValue, topValue, topValue, topUnit ) || '';
		}
		const top = geHierarchicalPlaceholderValue( props, screenSize, dimensions.top, 'top' );
		const topUnit = geHierarchicalPlaceholderValue( props, screenSize, dimensions.topUnit, 'topUnit' );
		const right = geHierarchicalPlaceholderValue( props, screenSize, dimensions.right, 'right' );
		const rightUnit = geHierarchicalPlaceholderValue( props, screenSize, dimensions.rightUnit, 'rightUnit' );
		const bottom = geHierarchicalPlaceholderValue( props, screenSize, dimensions.bottom, 'bottom' );
		const bottomUnit = geHierarchicalPlaceholderValue( props, screenSize, dimensions.bottomUnit, 'bottomUnit' );
		const left = geHierarchicalPlaceholderValue( props, screenSize, dimensions.left, 'left' );
		const leftUnit = geHierarchicalPlaceholderValue( props, screenSize, dimensions.leftUnit, 'leftUnit' );

		return shorthandCSSUnits( top, topUnit, right, rightUnit, bottom, bottomUnit, left, leftUnit ) || '';
	}

	return '';
}

/**
 * Return a color based on passed alpha value.
 *
 * @param {string} colorValue   hex, rgb, rgba, or CSS var.
 * @param {number} opacityValue The opacity (from 0 - 1).
 * @return {string} The color in hex, rgba, or CSS var format.
 */
const getColor = ( colorValue, opacityValue = 1 ) => {
	if ( ! colorValue ) {
		return '';
	}
	// Test for CSS var values in color value.
	if ( colorValue.indexOf( 'var(' ) === 0 ) {
		return colorValue;
	}
	opacityValue = parseFloat( opacityValue );

	// Test for RGBA at the beginning, and return value.
	if ( colorValue.indexOf( 'rgba' ) === 0 ) {
		// Calculate hex value from rgba.
		const hex = rgb2hex( colorValue ).hex;
		return hexToRgba( hex, opacityValue );
	}

	// Test for RGB at the beginning, and return hex if found.
	if ( colorValue.indexOf( 'rgb' ) === 0 ) {
		return hexToRgba( rgb2hex( colorValue ).hex, opacityValue );
	}

	if ( opacityValue < 1 ) {
		return hexToRgba( colorValue, opacityValue );
	}

	return colorValue;
};

/**
 * Build CSS rules for border and screen size.
 *
 * @param {Object} props      Dimensions object.
 * @param {string} screenSize mobile|tablet|desktop.
 * @param {string} prefix     Prefix for CSS rules.
 *
 * @return {string} CSS rules.
 */
export function buildBorderCSS( props, screenSize, prefix ) {
	if ( typeof screenSize === 'undefined' || typeof props === 'undefined' ) {
		return '';
	}
	screenSize = screenSize.toLowerCase();
	const border = props[ screenSize ];
	if ( ! border ) {
		return '';
	}

	if ( true === getHierarchicalValueUnitSync( props, screenSize, border.unitSync ) ) {
		const topValue = geHierarchicalPlaceholderValue( props, screenSize, border.top.width, 'top', 'width' );
		const topUnit = geHierarchicalPlaceholderValue( props, screenSize, border.top.unit, 'top', 'unit' );
		const topColor = getColor(
			geHierarchicalPlaceholderValue( props, screenSize, border.top.color, 'top', 'color' ),
			geHierarchicalPlaceholderValue( props, screenSize, border.top.opacity, 'top', 'opacity' )
		);
		const topBorderStyle = geHierarchicalPlaceholderValue( props, screenSize, border.top.borderStyle, 'top', 'borderStyle' );

		let CSSRule = '';
		CSSRule += `${ prefix }-border-top: ${ topValue }${ topUnit ? topUnit : 'px' } ${ topBorderStyle } ${ topColor };`;
		CSSRule += `${ prefix }-border-right: ${ topValue }${ topUnit ? topUnit : 'px' } ${ topBorderStyle } ${ topColor };`;
		CSSRule += `${ prefix }-border-bottom: ${ topValue }${ topUnit ? topUnit : 'px' } ${ topBorderStyle } ${ topColor };`;
		CSSRule += `${ prefix }-border-left: ${ topValue }${ topUnit ? topUnit : 'px' } ${ topBorderStyle } ${ topColor };`;
		return CSSRule;
	}

	const top = geHierarchicalPlaceholderValue( props, screenSize, border.top.width, 'top', 'width' );
	const topUnit = geHierarchicalPlaceholderValue( props, screenSize, border.top.unit, 'top', 'unit' );
	const topColor = getColor(
		geHierarchicalPlaceholderValue( props, screenSize, border.top.color, 'top', 'color' ),
		geHierarchicalPlaceholderValue( props, screenSize, border.top.opacity, 'top', 'opacity' )
	);
	const topBorderStyle = geHierarchicalPlaceholderValue( props, screenSize, border.top.borderStyle, 'top', 'borderStyle' );
	const right = geHierarchicalPlaceholderValue( props, screenSize, border.right.width, 'right', 'width' );
	const rightUnit = geHierarchicalPlaceholderValue( props, screenSize, border.right.unit, 'right', 'unit' );
	const rightColor = getColor(
		geHierarchicalPlaceholderValue( props, screenSize, border.right.color, 'right', 'color' ),
		geHierarchicalPlaceholderValue( props, screenSize, border.right.opacity, 'right', 'opacity' )
	);
	const rightBorderStyle = geHierarchicalPlaceholderValue( props, screenSize, border.right.borderStyle, 'right', 'borderStyle' );
	const bottom = geHierarchicalPlaceholderValue( props, screenSize, border.bottom.width, 'bottom', 'width' );
	const bottomUnit = geHierarchicalPlaceholderValue( props, screenSize, border.bottom.unit, 'bottom', 'unit' );
	const bottomColor = getColor(
		geHierarchicalPlaceholderValue( props, screenSize, border.bottom.color, 'bottom', 'color' ),
		geHierarchicalPlaceholderValue( props, screenSize, border.bottom.opacity, 'bottom', 'opacity' )
	);
	const bottomBorderStyle = geHierarchicalPlaceholderValue( props, screenSize, border.bottom.borderStyle, 'bottom', 'borderStyle' );
	const left = geHierarchicalPlaceholderValue( props, screenSize, border.left.width, 'left', 'width' );
	const leftUnit = geHierarchicalPlaceholderValue( props, screenSize, border.left.unit, 'left', 'unit' );
	const leftColor = getColor(
		geHierarchicalPlaceholderValue( props, screenSize, border.left.color, 'left', 'color' ),
		geHierarchicalPlaceholderValue( props, screenSize, border.left.opacity, 'left', 'opacity' )
	);
	const leftBorderStyle = geHierarchicalPlaceholderValue( props, screenSize, border.left.borderStyle, 'left', 'borderStyle' );
	let CSSRule = '';
	CSSRule += `${ prefix }-border-top: ${ top }${ topUnit ? topUnit : '' } ${ topBorderStyle } ${ topColor };`;
	CSSRule += `${ prefix }-border-right: ${ right }${ rightUnit ? rightUnit : '' } ${ rightBorderStyle } ${ rightColor };`;
	CSSRule += `${ prefix }-border-bottom: ${ bottom }${ bottomUnit ? bottomUnit : '' } ${ bottomBorderStyle } ${ bottomColor };`;
	CSSRule += `${ prefix }-border-left: ${ left }${ leftUnit ? leftUnit : '' } ${ leftBorderStyle } ${ leftColor };`;
	return CSSRule;
}

/**
 * Get a value placeholder based on hierarchy. If the value is not set, get the value from the parent.
 *
 * @param {Object} props      Values object.
 * @param {string} screenSize mobile|tablet|desktop.
 * @param {string} value      Current value.
 * @param {string} type       Type of value (fontFamily, fontSize, fontWeight, letterSpacing, etc.).
 * @param {string} subType    Sub type of value (top: width, unit, color).
 *
 * @return {string} Value placeholder.
 */
export function geHierarchicalPlaceholderValue( props, screenSize, value, type, subType = '' ) {
	if ( isExplicitValue( value ) ) {
		return value;
	}

	const hierarchyChain = {
		mobile: [ 'tablet', 'desktop' ],
		tablet: [ 'desktop' ],
		desktop: [],
	};

	const chain = hierarchyChain[ screenSize ] || [];

	for ( const device of chain ) {
		if ( subType ) {
			const nestedValue = props[ device ]?.[ type ]?.[ subType ];
			if ( isExplicitValue( nestedValue ) ) {
				return nestedValue;
			}
			const directSubValue = props[ device ]?.[ subType ];
			if ( isExplicitValue( directSubValue ) ) {
				return directSubValue;
			}
		} else {
			const deviceValue = props[ device ]?.[ type ];
			if ( isExplicitValue( deviceValue ) ) {
				return deviceValue;
			}
		}
	}

	return '';
}

/**
 * Get the hierarchical value unit.
 *
 * @param {Object} values   The values object.
 * @param {string} device   The device type.
 * @param {string} value    The value to check.
 * @param {string} valueKey The value key to check.
 * @param {string} subType  Nested key, used by border units.
 *
 * @return {string} The hierarchical value unit.
 */
export const getHierarchicalValueUnit = ( values, device, value, valueKey, subType = '' ) => {
	if ( isExplicitValue( value ) ) {
		return value;
	}

	const hierarchyChain = {
		mobile: [ 'tablet', 'desktop' ],
		tablet: [ 'desktop' ],
		desktop: [],
	};

	const chain = hierarchyChain[ device ] || [];

	for ( const fallbackDevice of chain ) {
		const fallbackValue = subType
			? values[ fallbackDevice ]?.[ valueKey ]?.[ subType ]
			: values[ fallbackDevice ]?.[ valueKey ];
		if ( isExplicitValue( fallbackValue ) ) {
			return fallbackValue;
		}
	}

	if ( 'unitSync' === valueKey || 'boolean' === typeof value ) {
		return false;
	}

	return 'px';
};

/**
 * Get a value based on hierarchy. If the value is not set, get the value from the parent.
 *
 * @param {Object} props      Values object.
 * @param {string} screenSize mobile|tablet|desktop.
 * @param {string} value      Current value.
 *
 * @return {boolean} Value default or hierarchical value.
 */
export function getHierarchicalValueUnitSync( props, screenSize, value ) {
	if ( isExplicitValue( value ) ) {
		const topValue = props?.[ screenSize ]?.top;
		if ( ( 'mobile' === screenSize || 'tablet' === screenSize ) && true === value && ! isExplicitValue( topValue ) ) {
			value = null;
		} else {
			return value;
		}
	}

	if ( 'mobile' === screenSize ) {
		if ( isExplicitValue( props?.tablet?.unitSync ) ) {
			const tabletTop = props?.tablet?.top;
			if ( ! ( true === props.tablet.unitSync && ! isExplicitValue( tabletTop ) ) ) {
				return props.tablet.unitSync;
			}
		}
		return props?.desktop?.unitSync;
	}
	if ( 'tablet' === screenSize ) {
		return props?.desktop?.unitSync;
	}
	if ( ! isExplicitValue( value ) ) {
		return true;
	}
	return value;
}

/**
 * Resolve a flat responsive value such as aspect ratio.
 *
 * @param {Object} values     Device keyed values.
 * @param {string} screenSize Device key.
 * @return {*} Resolved value.
 */
export function getHierarchicalFlatValue( values, screenSize ) {
	if ( ! values ) {
		return '';
	}
	if ( isExplicitValue( values[ screenSize ] ) ) {
		return values[ screenSize ];
	}
	if ( 'mobile' === screenSize && isExplicitValue( values.tablet ) ) {
		return values.tablet;
	}
	return values.desktop ?? '';
}

/**
 * Wrap desktop/tablet/mobile CSS in the shared cascade.
 *
 * @param {Function} getDeviceStyles Callback that returns CSS for one device.
 * @return {string} Combined CSS.
 */
export function wrapResponsiveStyles( getDeviceStyles ) {
	const desktop = getDeviceStyles( 'desktop' ) || '';
	const tablet = getDeviceStyles( 'tablet' ) || '';
	const mobile = getDeviceStyles( 'mobile' ) || '';
	let css = desktop;
	if ( tablet ) {
		css += `@media (max-width: 1024px) { ${ tablet } }`;
	}
	if ( mobile ) {
		css += `@media (max-width: 767px) { ${ mobile } }`;
	}
	return css;
}

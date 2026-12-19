/**
 * Photo Block drop shadow presets.
 *
 * These map onto the existing single-shadow photoDropShadow fields.
 */
import { __ } from '@wordpress/i18n';
import hexToRgba from 'hex-to-rgba';
import rgb2hex from 'rgb2hex';

export const DROP_SHADOW_PRESETS = [
	{
		slug: 'default',
		name: __( 'Default', 'photo-block' ),
		color: '#3F3F37',
		opacity: 0.85,
		horizontal: 2,
		vertical: 2,
		blur: 10,
		spread: 2,
		inset: false,
	},
	{
		slug: 'soft',
		name: __( 'Soft', 'photo-block' ),
		color: '#000000',
		opacity: 0.12,
		horizontal: 0,
		vertical: 2,
		blur: 8,
		spread: 0,
		inset: false,
	},
	{
		slug: 'natural',
		name: __( 'Natural', 'photo-block' ),
		color: '#000000',
		opacity: 0.2,
		horizontal: 6,
		vertical: 6,
		blur: 9,
		spread: 0,
		inset: false,
	},
	{
		slug: 'deep',
		name: __( 'Deep', 'photo-block' ),
		color: '#000000',
		opacity: 0.4,
		horizontal: 12,
		vertical: 12,
		blur: 50,
		spread: 0,
		inset: false,
	},
	{
		slug: 'sharp',
		name: __( 'Sharp', 'photo-block' ),
		color: '#000000',
		opacity: 0.2,
		horizontal: 6,
		vertical: 6,
		blur: 0,
		spread: 0,
		inset: false,
	},
];

/**
 * Normalize a shadow color to lowercase hex.
 *
 * @param {string} color Hex, rgb, or rgba color.
 * @return {string} Lowercase hex color, or an empty string.
 */
export const normalizeDropShadowColor = ( color ) => {
	if ( ! color || 'string' !== typeof color ) {
		return '';
	}

	if ( color.startsWith( 'rgba' ) || color.startsWith( 'rgb' ) ) {
		try {
			return rgb2hex( color ).hex.toLowerCase();
		} catch ( error ) {
			return color.toLowerCase();
		}
	}

	return color.toLowerCase();
};

/**
 * Convert a drop shadow value to a comparable number.
 *
 * @param {*}      value    Raw value.
 * @param {number} fallback Fallback when the value is empty.
 * @return {number} Numeric value.
 */
const toNumber = ( value, fallback = 0 ) => {
	if ( '' === value || null === value || undefined === value ) {
		return fallback;
	}

	const parsed = Number( value );
	return Number.isNaN( parsed ) ? fallback : parsed;
};

/**
 * Build a CSS box-shadow value from photoDropShadow fields.
 *
 * @param {Object} shadow Drop shadow attribute object.
 * @return {string} CSS box-shadow value.
 */
export const getDropShadowCss = ( shadow = {} ) => {
	const color = normalizeDropShadowColor( shadow.color ) || '#000000';
	const opacity = toNumber( shadow.opacity, 1 );
	const rgba = hexToRgba( color, opacity );
	const inset = shadow.inset ? 'inset ' : '';

	return `${ inset }${ toNumber( shadow.horizontal ) }px ${ toNumber( shadow.vertical ) }px ${ toNumber( shadow.blur ) }px ${ toNumber( shadow.spread ) }px ${ rgba }`;
};

/**
 * Whether two drop shadow values describe the same shadow.
 *
 * @param {Object} shadow Drop shadow attribute object.
 * @param {Object} preset Preset or other shadow values.
 * @return {boolean} True when the comparable fields match.
 */
export const dropShadowMatchesPreset = ( shadow = {}, preset = {} ) => {
	return (
		normalizeDropShadowColor( shadow.color ) === normalizeDropShadowColor( preset.color ) &&
		toNumber( shadow.opacity, 1 ) === toNumber( preset.opacity, 1 ) &&
		toNumber( shadow.horizontal ) === toNumber( preset.horizontal ) &&
		toNumber( shadow.vertical ) === toNumber( preset.vertical ) &&
		toNumber( shadow.blur ) === toNumber( preset.blur ) &&
		toNumber( shadow.spread ) === toNumber( preset.spread ) &&
		Boolean( shadow.inset ) === Boolean( preset.inset )
	);
};

/**
 * Find the preset that matches the current drop shadow values.
 *
 * @param {Object} shadow Drop shadow attribute object.
 * @return {Object|null} Matching preset, or null when the shadow is custom.
 */
export const getMatchingDropShadowPreset = ( shadow = {} ) => {
	return DROP_SHADOW_PRESETS.find( ( preset ) => dropShadowMatchesPreset( shadow, preset ) ) || null;
};

/**
 * Copy preset values onto the current drop shadow object.
 *
 * @param {Object} shadow Current drop shadow attributes.
 * @param {Object} preset Preset to apply.
 * @return {Object} Updated drop shadow attributes.
 */
export const applyDropShadowPreset = ( shadow = {}, preset = {} ) => {
	return {
		...shadow,
		color: preset.color,
		opacity: preset.opacity,
		horizontal: preset.horizontal,
		vertical: preset.vertical,
		blur: preset.blur,
		spread: preset.spread,
		inset: preset.inset,
		enabled: true,
	};
};

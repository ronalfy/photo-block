import { getValueWithUnit, buildDimensionsCSS, buildBorderCSS, getHierarchicalFlatValue, wrapResponsiveStyles, isExplicitValue } from '../../utils/TypographyHelper';
import hexToRgba from 'hex-to-rgba';
import rgb2hex from 'rgb2hex';
import { getAspectRatio, aspectRatioRegex } from '../../utils/AspectRatioHelper';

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
	if ( colorValue.indexOf( 'var(' ) === 0 ) {
		return colorValue;
	}

	if ( colorValue.indexOf( 'rgba' ) === 0 ) {
		const hex = rgb2hex( colorValue ).hex;
		return hexToRgba( hex, opacityValue );
	}

	if ( colorValue.indexOf( 'rgb' ) === 0 ) {
		return hexToRgba( rgb2hex( colorValue ).hex, opacityValue );
	}

	if ( opacityValue < 1 ) {
		return hexToRgba( colorValue, opacityValue );
	}

	return colorValue;
};

const cssDecl = ( property, value ) => {
	if ( ! isExplicitValue( value ) && 0 !== value && '0' !== value ) {
		return '';
	}
	const normalized = String( value ).endsWith( ';' ) ? String( value ).slice( 0, -1 ) : value;
	if ( ! isExplicitValue( normalized ) && 0 !== normalized && '0' !== normalized ) {
		return '';
	}
	return `${ property }: ${ normalized };`;
};

const getDeviceStyles = ( attributes, deviceType, uniqueId ) => {
	const {
		containerWidth,
		containerHeight,
		containerMinWidth,
		containerMinHeight,
		containerMaxWidth,
		containerMaxHeight,
		captionPosition,
		photoPaddingSize,
		photoMarginSize,
		photoBorderRadius,
		photoDropShadow,
		photoObjectPosition,
		photoOpacity,
		photoAspectRatio,
		photoBackgroundColor,
		photoBackgroundColorOpacity,
		photoObjectPositionCustom,
		photoBorder,
		photoBlur,
		photoObjectFit,
	} = attributes;

	const prefix = `.${ uniqueId }`;
	let styles = '';

	if ( 'overlay' === captionPosition ) {
		styles += `
			${ prefix } .dlx-photo-block__image-wrapper {
				${ cssDecl( '--photo-block-photo-background-color', getColor( photoBackgroundColor, photoBackgroundColorOpacity ) ) }
				${ cssDecl( '--photo-block-image-width', getValueWithUnit( deviceType, containerWidth, 'width' ) ) }
				${ cssDecl( '--photo-block-image-height', getValueWithUnit( deviceType, containerHeight, 'height' ) ) }
				${ cssDecl( '--photo-block-image-min-width', getValueWithUnit( deviceType, containerMinWidth, 'min-width' ) ) }
				${ cssDecl( '--photo-block-image-min-height', getValueWithUnit( deviceType, containerMinHeight, 'min-height' ) ) }
				${ cssDecl( '--photo-block-image-max-width', getValueWithUnit( deviceType, containerMaxWidth, 'max-width' ) ) }
				${ cssDecl( '--photo-block-image-max-height', getValueWithUnit( deviceType, containerMaxHeight, 'max-height' ) ) }
				${ cssDecl( '--photo-block-image-padding', buildDimensionsCSS( photoPaddingSize, deviceType ) ) }
				${ cssDecl( '--photo-block-image-margin', buildDimensionsCSS( photoMarginSize, deviceType ) ) }
				${ buildBorderCSS( photoBorder, deviceType, '--photo-block-image' ) }
				${ cssDecl( '--photo-block-photo-border-radius', buildDimensionsCSS( photoBorderRadius, deviceType ) ) }
			}
			${ prefix } .dlx-photo-block__image-wrapper img {
				${ cssDecl( '--photo-block-image-opacity', photoOpacity ) }
				${ cssDecl( '--photo-block-image-object-fit', photoObjectFit ) }
				${ cssDecl( '--photo-block-blur', `${ photoBlur }px` ) }
				${ cssDecl( '--photo-block-image-width', 'none' !== photoObjectFit ? '100%' : '' ) }
				${ cssDecl( '--photo-block-image-height', 'none' !== photoObjectFit ? '100%' : '' ) }
				${ cssDecl( '--photo-block-image-object-position', 'custom' === photoObjectPosition ? photoObjectPositionCustom : photoObjectPosition ) }
			}
		`;
		if ( photoDropShadow?.enabled ) {
			styles += `
				${ prefix } .dlx-photo-block__image-wrapper {
					--photo-block-image-drop-shadow-horizontal: ${ photoDropShadow.horizontal }px;
					--photo-block-image-drop-shadow-vertical: ${ photoDropShadow.vertical }px;
					--photo-block-image-drop-shadow-blur: ${ photoDropShadow.blur }px;
					--photo-block-image-drop-shadow-spread: ${ photoDropShadow.spread }px;
					--photo-block-image-drop-shadow-color: ${ getColor( photoDropShadow.color, photoDropShadow.opacity ) };
				}
			`;
		}
	} else {
		styles += `
			${ prefix } .dlx-photo-block__image-wrapper {
				${ cssDecl( '--photo-block-photo-background-color', getColor( photoBackgroundColor, photoBackgroundColorOpacity ) ) }
				${ cssDecl( '--photo-block-image-width', getValueWithUnit( deviceType, containerWidth, 'width' ) ) }
				${ cssDecl( '--photo-block-image-height', getValueWithUnit( deviceType, containerHeight, 'height' ) ) }
				${ cssDecl( '--photo-block-image-min-width', getValueWithUnit( deviceType, containerMinWidth, 'min-width' ) ) }
				${ cssDecl( '--photo-block-image-min-height', getValueWithUnit( deviceType, containerMinHeight, 'min-height' ) ) }
				${ cssDecl( '--photo-block-image-max-width', getValueWithUnit( deviceType, containerMaxWidth, 'max-width' ) ) }
				${ cssDecl( '--photo-block-image-max-height', getValueWithUnit( deviceType, containerMaxHeight, 'max-height' ) ) }
				${ cssDecl( '--photo-block-photo-border-radius', buildDimensionsCSS( photoBorderRadius, deviceType ) ) }
			}
			${ prefix } .dlx-photo-block__image-wrapper img {
				${ cssDecl( '--photo-block-image-opacity', photoOpacity ) }
				${ cssDecl( '--photo-block-image-object-fit', photoObjectFit ) }
				${ cssDecl( '--photo-block-blur', `${ photoBlur }px` ) }
				${ cssDecl( '--photo-block-image-width', 'none' !== photoObjectFit ? '100%' : '' ) }
				${ cssDecl( '--photo-block-image-height', 'none' !== photoObjectFit ? '100%' : '' ) }
				${ cssDecl( '--photo-block-image-object-position', 'custom' === photoObjectPosition ? photoObjectPositionCustom : photoObjectPosition ) }
				${ cssDecl( '--photo-block-image-padding', buildDimensionsCSS( photoPaddingSize, deviceType ) ) }
				${ cssDecl( '--photo-block-image-margin', buildDimensionsCSS( photoMarginSize, deviceType ) ) }
				${ buildBorderCSS( photoBorder, deviceType, '--photo-block-image' ) }
				${ cssDecl( '--photo-block-photo-border-radius', buildDimensionsCSS( photoBorderRadius, deviceType ) ) }
			}
		`;
	}

	styles += `${ prefix } .dlx-photo-block__figure { ${ cssDecl( '--photo-block-figure-margin', buildDimensionsCSS( photoMarginSize, deviceType ) ) } }`;
	if ( photoDropShadow?.enabled ) {
		styles += `
			.dlx-has-drop-shadow ${ prefix } img,
			${ prefix }.dlx-has-drop-shadow img {
				--photo-block-image-drop-shadow-horizontal: ${ photoDropShadow.horizontal }px;
				--photo-block-image-drop-shadow-vertical: ${ photoDropShadow.vertical }px;
				--photo-block-image-drop-shadow-blur: ${ photoDropShadow.blur }px;
				--photo-block-image-drop-shadow-spread: ${ photoDropShadow.spread }px;
				--photo-block-image-drop-shadow-color: ${ getColor( photoDropShadow.color, photoDropShadow.opacity ) };
			}
		`;
	}

	const aspectRatio = getHierarchicalFlatValue( photoAspectRatio, deviceType );
	if ( aspectRatio && aspectRatioRegex.test( aspectRatio ) ) {
		styles += `
			${ prefix } .dlx-photo-block__image-wrapper img {
				--photo-block-image-aspect-ratio: ${ getAspectRatio( aspectRatio ) } !important;
			}
		`;
	}

	return styles;
};

const getStyles = ( attributes, deviceType, uniqueId ) => {
	if ( ! attributes || attributes.length === 0 ) {
		return '';
	}
	if ( 'undefined' !== typeof attributes.isStackedOnMobile ) {
		return '';
	}

	return wrapResponsiveStyles( ( screenSize ) => getDeviceStyles( attributes, screenSize, uniqueId ) );
};

export default getStyles;

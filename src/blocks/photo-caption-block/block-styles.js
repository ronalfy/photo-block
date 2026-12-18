import { getValueWithUnit, buildDimensionsCSS, buildBorderCSS, geHierarchicalPlaceholderValue, getHierarchicalValueUnit, wrapResponsiveStyles, isExplicitValue } from '../../utils/TypographyHelper';
import { escapeEditableHTML } from '@wordpress/escape-html';
import { isURL } from '@wordpress/url';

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

const getDeviceCaptionStyles = ( attributes, deviceType, uniqueId ) => {
	const {
		containerWidth,
		containerHeight,
		containerMinWidth,
		containerMinHeight,
		containerMaxWidth,
		captionBackgroundColor,
		captionPaddingSize,
		captionMarginSize,
		captionBorderRadius,
		captionBorder,
		captionTextColor,
		captionTextColorOverlay,
		captionTypography,
		captionAlign,
		captionLinkColor,
		captionLinkHoverColor,
		captionAccentColor,
		captionSecondaryColor,
		captionTextFontFamily,
		captionHeadingsFontFamily,
		captionBaseFontSize,
		overlayDisplayOnHover,
		overlayBackgroundType,
		overlayBackgroundColor,
		overlayBackgroundColorHover,
		overlayBackgroundGradient,
		overlayBackgroundGradientOpacity,
		overlayBackgroundGradientOpacityHover,
		overlayBackgroundImage,
		overlayBorderRadius,
		overlayBorder,
		mode,
		photoMode,
		captionPosition,
		enableSmartStyles,
	} = attributes;

	const prefix = `.${ uniqueId }`;
	const captionSelector = `${ prefix } .dlx-photo-block__caption-wrapper figcaption.dlx-photo-block__caption`;
	const overlaySelector = `${ prefix } .dlx-photo-block__caption-overlay`;

	let styles = `
		${ captionSelector } {
			${ cssDecl( '--photo-block-caption-width', getValueWithUnit( deviceType, containerWidth, 'width' ) ) }
			${ cssDecl( '--photo-block-caption-height', getValueWithUnit( deviceType, containerHeight, 'height' ) ) }
			${ cssDecl( '--photo-block-caption-min-width', getValueWithUnit( deviceType, containerMinWidth, 'min-width' ) ) }
			${ cssDecl( '--photo-block-caption-min-height', getValueWithUnit( deviceType, containerMinHeight, 'min-height' ) ) }
			${ cssDecl( '--photo-block-caption-max-width', getValueWithUnit( deviceType, containerMaxWidth, 'max-width' ) ) }
			${ cssDecl( '--photo-block-caption-padding', buildDimensionsCSS( captionPaddingSize, deviceType ) ) }
			${ cssDecl( '--photo-block-caption-margin', buildDimensionsCSS( captionMarginSize, deviceType ) ) }
			${ cssDecl( '--photo-block-caption-border-radius', buildDimensionsCSS( captionBorderRadius, deviceType ) ) }
			${ buildBorderCSS( captionBorder, deviceType, '--photo-block-caption' ) }
		}
	`;

	if ( enableSmartStyles || 'single' === mode || 'data' === photoMode || 'featuredImage' === photoMode ) {
		styles += `
			${ captionSelector } {
				${ cssDecl( '--photo-block-caption-background-color', captionBackgroundColor ) }
			}`;
	}

	if ( 'single' === mode || 'data' === photoMode || 'featuredImage' === photoMode ) {
		styles += `
			${ captionSelector } {
				${ cssDecl( '--photo-block-caption-text-color', 'overlay' === captionPosition ? captionTextColorOverlay : captionTextColor ) }
				${ cssDecl( '--photo-block-caption-font-size', `${ geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.fontSize, 'fontSize' ) }${ getHierarchicalValueUnit( captionTypography, deviceType, captionTypography[ deviceType ]?.fontSizeUnit, 'fontSizeUnit' ) }` ) }
				${ cssDecl( '--photo-block-caption-font-weight', geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.fontWeight, 'fontWeight' ) ) }
				${ cssDecl( '--photo-block-caption-line-height', `${ geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.lineHeight, 'lineHeight' ) }${ getHierarchicalValueUnit( captionTypography, deviceType, captionTypography[ deviceType ]?.lineHeightUnit, 'lineHeightUnit' ) }` ) }
				${ cssDecl( '--photo-block-caption-text-transform', geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.textTransform, 'textTransform' ) ) }
				${ cssDecl( '--photo-block-caption-letter-spacing', `${ geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.letterSpacing, 'letterSpacing' ) }${ getHierarchicalValueUnit( captionTypography, deviceType, captionTypography[ deviceType ]?.letterSpacingUnit, 'letterSpacingUnit' ) }` ) }
				${ cssDecl( '--photo-block-caption-text-align', captionAlign ) }
			}
			${ captionSelector } a {
				${ cssDecl( '--photo-block-caption-link-color', captionLinkColor ) }
			}
			${ captionSelector } a:hover {
				${ cssDecl( '--photo-block-caption-link-color-hover', captionLinkHoverColor ) }
			}
		`;
	}

	const fontFamilySlug = geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.fontFamilySlug, 'fontFamilySlug' );
	if ( 'custom' === fontFamilySlug ) {
		styles += `
			${ captionSelector } {
				${ cssDecl( '--photo-block-caption-font-family', captionTypography?.captionCustomTypography ) }
			}
		`;
	} else if ( 'single' === mode || 'data' === photoMode || 'featuredImage' === photoMode ) {
		styles += `
			${ captionSelector } {
				${ cssDecl( '--photo-block-caption-font-family', geHierarchicalPlaceholderValue( captionTypography, deviceType, captionTypography[ deviceType ]?.fontFamily, 'fontFamily' ) ) }
			}
		`;
	}

	if ( 'advanced' === mode && 'data' !== photoMode && 'featuredImage' !== photoMode && enableSmartStyles ) {
		styles += `
			${ captionSelector } {
				${ cssDecl( '--photo-block-caption-text-color', 'overlay' === captionPosition ? captionTextColorOverlay : captionTextColor ) }
				${ cssDecl( '--photo-block-caption-link-color', captionAccentColor ) }
				${ cssDecl( '--photo-block-caption-link-color-hover', captionSecondaryColor ) }
				${ cssDecl( '--photo-block-caption-font-family', captionTextFontFamily ) }
				${ cssDecl( '--photo-block-caption-headings-font-family', captionHeadingsFontFamily ) }
				${ cssDecl( '--photo-block-caption-font-size', `${ geHierarchicalPlaceholderValue( captionBaseFontSize, deviceType, captionBaseFontSize[ deviceType ]?.value, 'value' ) }${ getHierarchicalValueUnit( captionBaseFontSize, deviceType, captionBaseFontSize[ deviceType ]?.unit, 'unit' ) }` ) }
			}
		`;
	}

	if ( 'overlay' === captionPosition && 'solid' === overlayBackgroundType ) {
		if ( ! overlayDisplayOnHover ) {
			styles += `
				${ overlaySelector }:before {
					${ cssDecl( '--photo-block-caption-overlay-background-color', overlayBackgroundColor ) }
				}
			`;
		}
		styles += `
			${ prefix } .dlx-photo-block__caption-wrapper:hover .dlx-photo-block__caption-overlay:before {
				${ cssDecl( '--photo-block-caption-overlay-background-color-hover', overlayBackgroundColorHover ) }
			}
			${ overlaySelector }:before {
				${ cssDecl( '--photo-block-caption-overlay-border-radius', buildDimensionsCSS( overlayBorderRadius, deviceType ) ) }
			}
		`;
	}

	if ( 'overlay' === captionPosition && 'gradient' === overlayBackgroundType ) {
		styles += `
			${ overlaySelector }:before {
				${ cssDecl( '--photo-block-caption-overlay-background-gradient', overlayBackgroundGradient ) }
				${ cssDecl( '--photo-block-caption-overlay-background-gradient-opacity', overlayBackgroundGradientOpacity ) }
				z-index: 1;
			}
			${ overlaySelector }:hover:before {
				${ cssDecl( '--photo-block-caption-overlay-background-gradient-opacity-hover', overlayBackgroundGradientOpacityHover ) }
			}
			${ overlaySelector }:before {
				${ cssDecl( '--photo-block-caption-overlay-border-radius', buildDimensionsCSS( overlayBorderRadius, deviceType ) ) }
			}
		`;
	}

	if ( 'overlay' === captionPosition && 'image' === overlayBackgroundType && overlayBackgroundImage?.url && isURL( overlayBackgroundImage.url ) ) {
		styles += `
			${ overlaySelector }:before {
				${ cssDecl( '--photo-block-caption-overlay-background-color', overlayBackgroundImage.backgroundColor ) }
				${ cssDecl( '--photo-block-caption-overlay-background-image-url', `url('${ decodeURIComponent( encodeURIComponent( overlayBackgroundImage.url ) ) } ')` ) }
				${ cssDecl( '--photo-block-caption-overlay-background-image-position', escapeEditableHTML( overlayBackgroundImage.backgroundPosition ) ) }
				${ cssDecl( '--photo-block-caption-overlay-background-image-repeat', escapeEditableHTML( overlayBackgroundImage.backgroundRepeat ) ) }
				${ cssDecl( '--photo-block-caption-overlay-background-image-size', escapeEditableHTML( overlayBackgroundImage.backgroundSize ) ) }
				${ cssDecl( '--photo-block-caption-overlay-background-image-opacity', parseFloat( overlayBackgroundImage.backgroundOpacity ) ) }
			}
			${ overlaySelector }:hover:before {
				${ cssDecl( '--photo-block-caption-overlay-background-image-opacity-hover', parseFloat( overlayBackgroundImage.backgroundOpacityHover ) ) }
			}
			${ overlaySelector }:before {
				${ cssDecl( '--photo-block-caption-overlay-border-radius', buildDimensionsCSS( overlayBorderRadius, deviceType ) ) }
			}
		`;
	}

	if ( 'overlay' === captionPosition ) {
		styles += `
			${ overlaySelector } {
				${ cssDecl( '--photo-block-caption-overlay-border-radius', buildDimensionsCSS( captionBorderRadius, deviceType ) ) }
				${ buildBorderCSS( overlayBorder, deviceType, '--photo-block-caption' ) }
				overflow: hidden;
			}
		`;
	}

	return styles;
};

const getCaptionStyles = ( attributes, deviceType, uniqueId ) => {
	if ( ! attributes || attributes.length === 0 ) {
		return '';
	}

	return wrapResponsiveStyles( ( screenSize ) => getDeviceCaptionStyles( attributes, screenSize, uniqueId ) );
};

export default getCaptionStyles;

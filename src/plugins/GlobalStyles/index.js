import { registerPlugin } from '@wordpress/plugins';
import { addFilter } from '@wordpress/hooks';
import { select } from '@wordpress/data';
import deepMerge from '../../utils/deepMerge';
import { omitPhotoIdentity } from '../../utils/photoIdentity';
import { omitLocalAdvancedKeys } from '../../utils/globalStyleLocalKeys';

import globalStylesStore from '../../store/global-styles';

/**
 * Merge saved global style attributes onto a block.
 *
 * @param {Object} propAttributes Block attributes.
 * @param {string} globalStyle    Global style slug.
 * @param {string} clientId       Block client ID.
 * @param {string} type           photo|caption.
 * @return {Object} Merged attributes.
 */
const returnRealtimeBlockAttributes = ( propAttributes, globalStyle, clientId, type ) => {
	if ( 'undefined' === typeof ( globalStyle ) || 'none' === globalStyle || '' === globalStyle ) {
		return propAttributes;
	}

	const maybeGlobalStyle = select( globalStylesStore ).getGlobalStyleBySlug( globalStyle );

	if ( Object.keys( maybeGlobalStyle ).length === 0 ) {
		return propAttributes;
	}

	let newAttributes = {};
	if ( 'caption' === type ) {
		newAttributes = omitLocalAdvancedKeys( { ...maybeGlobalStyle.content.captionAttributes }, 'caption' );
		newAttributes.globalStyle = globalStyle;
	} else {
		newAttributes = omitLocalAdvancedKeys( omitPhotoIdentity( { ...maybeGlobalStyle.content.photoAttributes } ), 'photo' );
		if ( propAttributes.mediaLinkOverride ) {
			newAttributes.mediaLinkOverride = propAttributes.mediaLinkOverride;
			newAttributes.mediaLinkType = propAttributes.mediaLinkType;
			newAttributes.mediaLinkTitle = propAttributes.mediaLinkTitle;
			newAttributes.mediaLinkNewTab = propAttributes.mediaLinkNewTab;
			newAttributes.mediaLinkUrl = propAttributes.mediaLinkUrl;
			newAttributes.lightboxCaption = propAttributes.lightboxCaption;
			newAttributes.lightboxEnabled = propAttributes.lightboxEnabled;
			newAttributes.lightboxShowCaption = propAttributes.lightboxShowCaption;
		}
	}

	return deepMerge( propAttributes, newAttributes );
};

addFilter( 'dlx_photo_block_attributes', 'dlx_photo_block', returnRealtimeBlockAttributes );

const returnBlockAttributes = ( attributes, blockType ) => {
	const { name } = blockType;
	switch ( name ) {
		case 'dlxplugins/photo-block':
			if ( 'undefined' !== typeof ( attributes.globalStyle ) && 'none' !== attributes.globalStyle && '' !== attributes.globalStyle ) {
				const globalStyle = select( globalStylesStore ).getGlobalStyleBySlug( attributes.globalStyle );

				if ( Object.keys( globalStyle ).length > 0 ) {
					const globalStyleAttributes = omitLocalAdvancedKeys( omitPhotoIdentity( { ...globalStyle.content.photoAttributes } ), 'photo' );

					if ( true === attributes.mediaLinkOverride ) {
						globalStyleAttributes.mediaLinkOverride = attributes.mediaLinkOverride;
						globalStyleAttributes.mediaLinkType = attributes.mediaLinkType;
						globalStyleAttributes.mediaLinkTitle = attributes.mediaLinkTitle;
						globalStyleAttributes.mediaLinkUrl = attributes.mediaLinkUrl;
						globalStyleAttributes.mediaLinkAnchorId = attributes.mediaLinkAnchorId;
						globalStyleAttributes.mediaLinkClass = attributes.mediaLinkClass;
						globalStyleAttributes.mediaLinkRel = attributes.mediaLinkRel;
						globalStyleAttributes.mediaLinkNewTab = attributes.mediaLinkNewTab;
						globalStyleAttributes.lightboxCaption = attributes.lightboxCaption;
						globalStyleAttributes.lightboxEnabled = attributes.lightboxEnabled;
						globalStyleAttributes.lightboxShowCaption = attributes.lightboxShowCaption;
					}

					return deepMerge( attributes, globalStyleAttributes );
				}
			}

			break;
		case 'dlxplugins/photo-caption-block':
			if ( 'undefined' !== typeof ( attributes.globalStyle ) && 'none' !== attributes.globalStyle && '' !== attributes.globalStyle ) {
				const globalStyle = select( globalStylesStore ).getGlobalStyleBySlug( attributes.globalStyle );

				if ( Object.keys( globalStyle ).length > 0 ) {
					const globalStyleAttributes = omitLocalAdvancedKeys( { ...globalStyle.content.captionAttributes }, 'caption' );
					return deepMerge( attributes, globalStyleAttributes );
				}
			}
			break;
		default:
			break;
	}
	return attributes;
};
addFilter(
	'blocks.getBlockAttributes',
	'dlxplugins/photo-block',
	returnBlockAttributes
);

registerPlugin(
	'photo-block-global-styles',
	{
		render: () => null,
	}
);

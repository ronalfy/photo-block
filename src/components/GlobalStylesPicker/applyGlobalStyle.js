import { createBlock } from '@wordpress/blocks';
import { dispatch, select } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { blockStore } from '../../store/index';

/**
 * Apply a saved global style to a photo block and its caption.
 *
 * @param {Object}   args               Apply arguments.
 * @param {Object}   args.globalStyle   Saved global style object.
 * @param {Object}   args.attributes    Current photo block attributes.
 * @param {string}   args.clientId      Photo block client ID.
 * @param {Function} args.setAttributes Photo block setAttributes callback.
 */
const applyGlobalStyle = ( { globalStyle, attributes, clientId, setAttributes } ) => {
	const { setHasCaption } = dispatch( blockStore( attributes.uniqueId ? attributes.uniqueId : null ) );
	const { insertBlock, updateBlockAttributes } = dispatch( blockEditorStore );

	let hasCaption = false;
	if ( globalStyle.content?.photoAttributes?.hasCaption || attributes.hasCaption ) {
		setHasCaption( true );
		hasCaption = true;
	}

	setAttributes( {
		globalStyle: globalStyle.slug,
		hasCaption,
	} );

	const children = select( 'core/block-editor' ).getBlocksByClientId( clientId )[ 0 ]?.innerBlocks || [];
	const captionBlock = children.find( ( block ) => 'dlxplugins/photo-caption-block' === block.name );
	const captionAttributes = globalStyle.content.captionAttributes || {};

	if ( ! captionBlock && Object.keys( captionAttributes ).length > 0 ) {
		const newBlocks = createBlock( 'dlxplugins/photo-caption-block', {
			globalStyle: globalStyle.slug,
			uniqueId: attributes.uniqueId,
		} );
		insertBlock( newBlocks, undefined, clientId );
		setAttributes( { hasCaption: true } );
	}

	if ( captionBlock ) {
		updateBlockAttributes( captionBlock.clientId, {
			globalStyle: globalStyle.slug,
			uniqueId: attributes.uniqueId,
		} );
	}
};

export default applyGlobalStyle;

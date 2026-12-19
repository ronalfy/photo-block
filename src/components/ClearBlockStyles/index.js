import './editor.scss';

import { Button } from '@wordpress/components';
import { createBlock } from '@wordpress/blocks';
import { useDispatch, useSelect, select } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { __ } from '@wordpress/i18n';
import globalStylesStore from '../../store/global-styles';

/**
 * Reset photo and caption styles to block defaults.
 *
 * @param {Object}  props            Component props.
 * @param {Object}  props.attributes Photo block attributes.
 * @param {string}  props.clientId   Photo block client ID.
 * @param {boolean} props.standalone Whether the button is rendered outside a panel.
 * @return {JSX.Element|null} Clear button, or null when a global style is applied.
 */
const ClearBlockStyles = ( { attributes, clientId, standalone = false } ) => {
	const { hasGlobalStyle } = useSelect( ( selectStore ) => {
		return {
			hasGlobalStyle: selectStore( globalStylesStore ).hasGlobalStyle,
		};
	} );
	const { updateBlockAttributes } = useDispatch( blockEditorStore );

	if ( hasGlobalStyle( attributes.globalStyle ) ) {
		return null;
	}

	return (
		<div className={ standalone ? 'photo-block-global-styles-clear-block-styles is-standalone' : 'photo-block-global-styles-clear-block-styles' }>
			<Button
				variant="primary"
				isDestructive={ true }
				label={ __( 'Clear Block Styles', 'photo-block' ) }
				onClick={ () => {
					const newBlock = createBlock( 'dlxplugins/photo-block' );
					const newCaption = createBlock( 'dlxplugins/photo-caption-block' );

					const oldPhotoAttributes = {
						uniqueId: attributes.uniqueId,
						screen: attributes.screen,
						imageData: attributes.imageData,
						globalStyle: attributes.globalStyle,
						dataScreen: attributes.dataScreen,
						altText: attributes.altText,
						htmlAnchor: attributes.htmlAnchor,
						photoMode: attributes.photoMode,
					};

					const children = select( 'core/block-editor' ).getBlocksByClientId( clientId )[ 0 ]?.innerBlocks || [];

					let oldCaptionAttributes = {};

					if ( children.length > 0 ) {
						oldCaptionAttributes = {
							uniqueId: children[ 0 ].attributes.uniqueId,
							globalStyle: children[ 0 ].attributes.globalStyle,
							captionManual: children[ 0 ].attributes.captionManual,
						};
					}

					updateBlockAttributes(
						clientId,
						{
							...newBlock.attributes,
							...oldPhotoAttributes,
						}
					);

					if ( children.length > 0 ) {
						const captionBlock = children[ 0 ];
						if ( captionBlock ) {
							updateBlockAttributes(
								captionBlock.clientId,
								{
									...newCaption.attributes,
									...oldCaptionAttributes,
								}
							);
						}
					}
				} }
			>
				{ __( 'Clear Block Styles', 'photo-block' ) }
			</Button>
		</div>
	);
};

export default ClearBlockStyles;

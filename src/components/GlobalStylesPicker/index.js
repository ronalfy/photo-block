import './editor.scss';
import React, { useState } from 'react';
import { useSelect, useDispatch } from '@wordpress/data';
import { __ } from '@wordpress/i18n';
import {
	PanelBody,
	Modal,
	Button,
	CheckboxControl,
	SelectControl,
} from '@wordpress/components';
import { CircleMinus, Palette } from 'lucide-react';
import { store as blockEditorStore } from '@wordpress/block-editor';
import globalStylesStore from '../../store/global-styles';
import GlobalStylesButtonPreview from './ButtonPreview';
import applyGlobalStyle from './applyGlobalStyle';
import ClearBlockStyles from '../ClearBlockStyles';
import { omitPhotoIdentity, pickPhotoIdentity } from '../../utils/photoIdentity';
import { omitLocalAdvancedKeys, PHOTO_LOCAL_ADVANCED_KEYS, CAPTION_LOCAL_ADVANCED_KEYS } from '../../utils/globalStyleLocalKeys';

const GlobalStylesPicker = ( props ) => {
	const [ isRemoveModalOpen, setIsRemoveModalOpen ] = useState( false );

	const {
		globalStyles,
		getGlobalStyleBySlug,
		hasGlobalStyle,
	} = useSelect( ( select ) => {
		return {
			globalStyles: select( globalStylesStore ).getGlobalStyles(),
			getGlobalStyleBySlug: select( globalStylesStore ).getGlobalStyleBySlug,
			hasGlobalStyle: select( globalStylesStore ).hasGlobalStyle,
		};
	} );

	const {	updateBlockAttributes } = useDispatch( blockEditorStore );
	const { getBlock } = useSelect( ( select ) => {
		return {
			getBlock: select( blockEditorStore ).getBlock,
		};
	} );

	const clearBlockStyles = (
		<ClearBlockStyles attributes={ props.attributes } clientId={ props.clientId } />
	);

	// Keep the reset control available even when no saved styles exist.
	if ( Object.keys( globalStyles ).length === 0 ) {
		return (
			<ClearBlockStyles
				attributes={ props.attributes }
				clientId={ props.clientId }
				standalone={ true }
			/>
		);
	}

	const getGlobalStyles = () => {
		if ( hasGlobalStyle( props.attributes.globalStyle ) ) {
			const globalStyle = getGlobalStyleBySlug( props.attributes.globalStyle );

			// Make sure the global style is not empty.
			if ( Object.keys( globalStyle ).length === 0 ) {
				return null;
			}

			// Return global style interface.
			return (
				<div className="photo-block-global-styles-selected">
					<div className="photo-block-global-styles-selected-title">
						<SelectControl
							label={ __( 'Global Style', 'photo-block' ) }
							hideLabelFromVision={ true }
							value={ props.attributes.globalStyle }
							options={ Object.values( globalStyles ).map( ( style ) => ( {
								label: style.title,
								value: style.slug,
							} ) ) }
							onChange={ ( slug ) => {
								if ( slug === props.attributes.globalStyle ) {
									return;
								}
								const nextStyle = getGlobalStyleBySlug( slug );
								if ( Object.keys( nextStyle ).length === 0 ) {
									return;
								}
								applyGlobalStyle( {
									globalStyle: nextStyle,
									attributes: props.attributes,
									clientId: props.clientId,
									setAttributes: props.setAttributes,
								} );
							} }
						/>
					</div>
					<div className="photo-block-global-styles-selected-actions">
						<Button
							onClick={ () => {
								setIsRemoveModalOpen( true );
							} }
							icon={ <CircleMinus /> }
							label={ __( 'Remove the Global Style', 'photo-block' ) }
						/>
					</div>
				</div>
			);
		}
		return (
			<>
				<div className="photo-block-global-styles-picker-button-group">
					{
						Object.values( globalStyles ).map( ( globalStyle ) => {
							return (
								<GlobalStylesButtonPreview
									key={ globalStyle.slug }
									globalStyle={ globalStyle }
									{ ...props }
								/>
							);
						} )
					}
				</div>
			</>
		);
	};
	return (
		<>
			{
				isRemoveModalOpen && (
					<Modal
						title={ __( 'Remove Global Style', 'photo-block' ) }
						onRequestClose={ () => setIsRemoveModalOpen( false ) }
						className="photo-block-global-styles-modal"
						shouldCloseOnClickOutside={ false }
					>
						<form>
							<p>
								{ __( 'Remove the global style from this photo.', 'photo-block' ) }
							</p>
							<p>
								{ __( 'The current global style will be applied to the image.', 'photo-block' ) }
							</p>
							<Button
								onClick={ () => {
									if ( hasGlobalStyle( props.attributes.globalStyle ) ) {
										const globalStyle = getGlobalStyleBySlug( props.attributes.globalStyle );

										// Keep the current look, but leave photo identity on the block.
										const photoAttributes = {
											...omitLocalAdvancedKeys( omitPhotoIdentity( globalStyle.content.photoAttributes ), 'photo' ),
											...pickPhotoIdentity( props.attributes ),
											uniqueId: props.attributes.uniqueId,
											screen: props.attributes.screen,
											dataScreen: props.attributes.dataScreen,
											altText: props.attributes.altText,
											globalStyle: 'none',
										};
										PHOTO_LOCAL_ADVANCED_KEYS.forEach( ( key ) => {
											photoAttributes[ key ] = props.attributes[ key ];
										} );
										const captionBlock = getBlock( props.clientId )?.innerBlocks?.[ 0 ];
										const captionAttributes = {
											...omitLocalAdvancedKeys( globalStyle.content.captionAttributes || {}, 'caption' ),
											globalStyle: 'none',
										};
										if ( captionBlock?.attributes ) {
											CAPTION_LOCAL_ADVANCED_KEYS.forEach( ( key ) => {
												captionAttributes[ key ] = captionBlock.attributes[ key ];
											} );
										}

										delete photoAttributes.inQueryLoop;
										delete captionAttributes.inQueryLoop;

										// Need to apply global styles to the photo.
										updateBlockAttributes( props.clientId, photoAttributes );

										// Get the caption block. No need to create caption block here.
										const block = getBlock( props.clientId );
										const captionInnerBlocks = block?.innerBlocks;
										if ( captionInnerBlocks.length > 0 ) {
											const captionBlockClientId = block?.innerBlocks[ 0 ].clientId || null;
											// Need to apply global styles to the caption.
											updateBlockAttributes( captionBlockClientId, captionAttributes );
										}
									}
									setIsRemoveModalOpen( false );
								} }
								variant="primary"
								className="photo-block-global-styles-modal-apply-button"
							>
								{ __( 'Remove Global Style', 'photo-block' ) }
							</Button>
							<Button
								onClick={ () => setIsRemoveModalOpen( false ) }
								variant="secondary"
							>
								{ __( 'Cancel', 'photo-block' ) }
							</Button>
						</form>
					</Modal>
				)
			}
			<PanelBody
				title={ __( 'Available Global Styles' ) }
				initialOpen={ true }
				icon={ <Palette /> }
				className="photo-block__inspector-panel"
			>
				{ getGlobalStyles() }
				{ clearBlockStyles }
			</PanelBody>
		</>
	);
};

export default GlobalStylesPicker;

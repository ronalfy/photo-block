/**
 * This plugin adds a toolbar to the caption block that allows you to select the parent caption block.
 * It also adds a toolbar to the caption block that allows you to select the parent photo block.
 */

import { addFilter } from '@wordpress/hooks';
import { BlockControls } from '@wordpress/block-editor';
import { ToolbarGroup, ToolbarButton } from '@wordpress/components';
import { useSelect, dispatch } from '@wordpress/data';
import { createHigherOrderComponent } from '@wordpress/compose';
import { __ } from '@wordpress/i18n';
import { ArrowUpLeft } from 'lucide-react';
import ImageEditIcon from '../../components/Icons/ImageEdit';

const CAPTION_BLOCK_NAME = 'dlxplugins/photo-caption-block';
const PHOTO_BLOCK_NAME = 'dlxplugins/photo-block';

const CaptionIcon = () => {
	return (
		<svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" 	width="24" height="24" viewBox="0 0 48 48">
			<path d="M 10.5 6 C 7.468 6 5 8.468 5 11.5 L 5 36 C 5 39.309 7.691 42 11 42 L 22.605469 42 C 22.858469 41.042 23.225516 39.759 23.728516 38 L 11 38 C 9.897 38 9 37.103 9 36 L 9 16 L 39 16 L 39 22.521484 C 39.427 22.340484 39.8615 22.188422 40.3125 22.107422 C 40.7065 22.036422 41.102859 21.992953 41.505859 22.001953 C 42.015859 22.001953 42.515 22.067641 43 22.181641 L 43 11.5 C 43 8.468 40.532 6 37.5 6 L 10.5 6 z M 13.5 20 A 1.50015 1.50015 0 1 0 13.5 23 L 15.5 23 A 1.50015 1.50015 0 1 0 15.5 20 L 13.5 20 z M 21.5 20 C 20.672 20 20 20.671 20 21.5 C 20 22.329 20.672 23 21.5 23 L 34.5 23 C 35.328 23 36 22.329 36 21.5 C 36 20.671 35.328 20 34.5 20 L 21.5 20 z M 41.498047 24 C 41.224047 24.001 40.946969 24.025172 40.667969 24.076172 C 39.783969 24.235172 38.939563 24.696156 38.226562 25.410156 L 26.427734 37.208984 C 26.070734 37.565984 25.807969 38.011141 25.667969 38.494141 L 24.097656 43.974609 C 24.025656 44.164609 23.993 44.365406 24 44.566406 C 24.013 44.929406 24.155594 45.288406 24.433594 45.566406 C 24.710594 45.843406 25.067688 45.986 25.429688 46 C 25.630688 46.007 25.834391 45.975344 26.025391 45.902344 L 31.505859 44.332031 C 31.988859 44.192031 32.431062 43.930266 32.789062 43.572266 L 44.589844 31.773438 C 45.303844 31.060437 45.764828 30.216031 45.923828 29.332031 C 45.973828 29.053031 45.997047 28.775953 45.998047 28.501953 C 46.001047 27.307953 45.540687 26.179312 44.679688 25.320312 C 43.820687 24.460313 42.692047 23.998 41.498047 24 z M 13.5 26 A 1.50015 1.50015 0 1 0 13.5 29 L 15.5 29 A 1.50015 1.50015 0 1 0 15.5 26 L 13.5 26 z M 21.5 26 C 20.672 26 20 26.671 20 27.5 C 20 28.329 20.672 29 21.5 29 L 31.808594 29 L 34.779297 26.027344 C 34.688297 26.010344 34.596 26 34.5 26 L 21.5 26 z M 13.5 32 A 1.50015 1.50015 0 1 0 13.5 35 L 15.5 35 A 1.50015 1.50015 0 1 0 15.5 32 L 13.5 32 z M 21.5 32 C 20.672 32 20 32.671 20 33.5 C 20 34.329 20.672 35 21.5 35 L 25.808594 35 L 28.808594 32 L 21.5 32 z"></path>
		</svg>
	);
};

const withCaptionToolbar = createHigherOrderComponent( ( BlockEdit ) => {
	return ( props ) => {
		const { isParentCaptionBlock, isParentPhotoBlock, captionBlockClientId, photoBlockClientId } = useSelect( ( select ) => {
			const editor = select( 'core/block-editor' );
			const clientId = editor.getSelectedBlockClientId();
			const maybeCaptionBlock = editor.getBlock( clientId );
			const maybeCaptionBlockClientIds = select( 'core/block-editor' ).getBlockParentsByBlockName( clientId, CAPTION_BLOCK_NAME );
			let parentBlock = null;
			let parentPhotoBlock = null;
			let hasPhotoBlockAsParent = false;
			if ( null !== maybeCaptionBlockClientIds && maybeCaptionBlockClientIds.length > 0 ) {
				parentBlock = select( 'core/block-editor' ).getBlock( maybeCaptionBlockClientIds[ 0 ] );
			}
			if ( null !== maybeCaptionBlock && maybeCaptionBlock.name === CAPTION_BLOCK_NAME ) {
				hasPhotoBlockAsParent = true;
				const maybePhotoBlockClientIds = select( 'core/block-editor' ).getBlockParentsByBlockName( maybeCaptionBlock.clientId, PHOTO_BLOCK_NAME );
				if ( null !== maybePhotoBlockClientIds && maybePhotoBlockClientIds.length > 0 ) {
					parentPhotoBlock = select( 'core/block-editor' ).getBlock( maybePhotoBlockClientIds[ 0 ] );
				}
			}
			return {
				isParentCaptionBlock: parentBlock?.name === CAPTION_BLOCK_NAME,
				captionBlockClientId: parentBlock?.clientId,
				isParentPhotoBlock: false, //hasPhotoBlockAsParent,
				photoBlockClientId: parentPhotoBlock?.clientId,
			};
		}, [] );
		return (
			<>
				<BlockEdit key="edit" { ...props } />
				{ isParentCaptionBlock && (
					<>
						<BlockControls>
							<ToolbarGroup>
								<ToolbarButton
									icon={ <CaptionIcon /> }
									label={ __( 'Select Parent Caption Block', 'photo-block' ) }
									showTooltip={ true }
									onClick={ () => {
										dispatch( 'core/block-editor' ).selectBlock( captionBlockClientId );
									} }
								/>
							</ToolbarGroup>
						</BlockControls>
					</>
				) }
				{ isParentPhotoBlock && (
					<>
						<BlockControls>
							<ToolbarGroup>
								<ToolbarButton
									icon={ <ImageEditIcon /> }
									label={ __( 'Select Parent Photo Block', 'photo-block' ) }
									showTooltip={ true }
									onClick={ () => {
										dispatch( 'core/block-editor' ).selectBlock( photoBlockClientId );
									} }
								/>
							</ToolbarGroup>
						</BlockControls>
					</>
				) }
			</>
		);
	};
}, 'withMyPluginControls' );

addFilter(
	'editor.BlockEdit',
	'dlxplugins/photo-caption-toolbar',
	withCaptionToolbar,
	1
);

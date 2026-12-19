/**
 * Upload data row including Upload|Media Library|URL|Data.
 */
import './editor.scss';

import {
	Button,
	Popover,
} from '@wordpress/components';

import { useState } from '@wordpress/element';

import { __ } from '@wordpress/i18n';

import PhotoBlockPreview from './photo-block-preview';
import ErrorBoundary from '../../ErrorBoundary';
import applyGlobalStyle from '../applyGlobalStyle';
/**
 * GlobalStylesButtonPreview component.
 *
 * @param {Object} props - Component props.
 * @return {Function} Component.
 */
const GlobalStylesButtonPreview = ( props ) => {
	const { attributes, globalStyle } = props;

	const [ buttonRef, setButtonRef ] = useState( null );
	const [ showPopOver, setShowPopOver ] = useState( false );
	const [ blockPreview, setBlockPreview ] = useState( null );

	const handlePopoverOpen = () => {
		setShowPopOver( true );
		buttonRef.focus();
	};

	const handlePopoverClose = () => {
		setShowPopOver( false );
	};

	return (
		<>
			<ErrorBoundary
				fallback={
					<p>
						{ __( 'An error occurred while trying to load the preview.', 'photo-block' ) }
					</p>
				}
			>
				<Button
					variant={ globalStyle === globalStyle?.slug ? 'primary' : 'secondary' }
					onClick={ () => {
						applyGlobalStyle( {
							globalStyle,
							attributes,
							clientId: props.clientId,
							setAttributes: props.setAttributes,
						} );
					} }
					onMouseEnter={ () => handlePopoverOpen( true ) }
					onMouseLeave={ () => handlePopoverClose( false ) }
					ref={ setButtonRef }
				>
					{ globalStyle.title }
				</Button>
				{
					showPopOver && (
						<Popover
							className="dlx-photo-block__global-styles-image-popover"
							placement="left-start"
							anchor={ buttonRef }
							onClose={ () => {
								setShowPopOver( false );
							} }
							offset={ 10 }
							noArrow={ false }
						>
							<div className="dlx-photo-block__global-styles-image-popover-wrapper">
								<PhotoBlockPreview
									uniqueId={ attributes.uniqueId }
									globalStyle={ globalStyle.slug }
									photoAttributes={ globalStyle.content.photoAttributes }
									captionAttributes={ globalStyle.content.captionAttributes }
								/>
							</div>
						</Popover>
					)
				}
			</ErrorBoundary>
		</>

	);
};
export default GlobalStylesButtonPreview;

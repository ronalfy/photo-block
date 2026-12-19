import classnames from 'classnames';
import { useSelect } from '@wordpress/data';
import { useLayoutEffect, useRef, useState } from '@wordpress/element';
import getStyles from '../../../blocks/photo-block/block-styles';
import getCaptionStyles from '../../../blocks/photo-caption-block/block-styles';
import { blockStore } from '../../../store';
import CaptionBlockPreview from './caption-block-preview';
import globalStylesStore from '../../../store/global-styles';
import { getPreviewShadowPadding } from './previewShadowPadding';

const PREVIEW_MAX_WIDTH = 180;
const PREVIEW_MAX_HEIGHT = 220;
const PREVIEW_FALLBACK_WIDTH = 240;

/**
 * Whether the style sets an explicit desktop image width.
 *
 * @param {Object} photoAttributes Photo block attributes.
 * @return {boolean} True when a desktop width is set.
 */
const hasExplicitDesktopWidth = ( photoAttributes ) => {
	const width = photoAttributes?.containerWidth?.desktop?.width;
	return '' !== width && undefined !== width && null !== width;
};

const PhotoBlockPreview = ( { globalStyle, photoAttributes, captionAttributes, uniqueId } ) => {
	const previewRef = useRef( null );
	const [ previewScale, setPreviewScale ] = useState( 1 );
	const [ previewSize, setPreviewSize ] = useState( { width: 0, height: 0 } );

	const {
		imageData,
	} = useSelect( ( select ) => {
		return {
			imageData: select( blockStore( uniqueId ) ).getImageData(),
		};
	} );

	const { globalStyleCSSClassName } = useSelect( ( newSelect ) => {
		const maybeGlobalStyle = newSelect( globalStylesStore ).getGlobalStyleBySlug( globalStyle );
		if ( Object.keys( maybeGlobalStyle ).length === 0 ) {
			return '';
		}
		return {
			globalStyleCSSClassName: maybeGlobalStyle.css_class,
		};
	} );

	useLayoutEffect( () => {
		const node = previewRef.current;
		if ( ! node ) {
			return undefined;
		}

		const updateScale = () => {
			const width = node.offsetWidth;
			const height = node.offsetHeight;
			if ( ! width || ! height ) {
				return;
			}

			const nextScale = Math.min( 1, PREVIEW_MAX_WIDTH / width, PREVIEW_MAX_HEIGHT / height );
			setPreviewScale( nextScale );
			setPreviewSize( {
				width: Math.ceil( width * nextScale ),
				height: Math.ceil( height * nextScale ),
			} );
		};

		updateScale();

		const images = Array.from( node.querySelectorAll( 'img' ) );
		images.forEach( ( img ) => {
			if ( ! img.complete ) {
				img.addEventListener( 'load', updateScale );
			}
		} );

		let observer;
		if ( typeof ResizeObserver !== 'undefined' ) {
			observer = new ResizeObserver( updateScale );
			observer.observe( node );
		}

		return () => {
			images.forEach( ( img ) => img.removeEventListener( 'load', updateScale ) );
			observer?.disconnect();
		};
	}, [ photoAttributes, captionAttributes, imageData, globalStyle ] );

	if ( 'undefined' === typeof photoAttributes ) {
		return null;
	}
	let styles = getStyles( photoAttributes, 'desktop', 'photo-block-preview' );
	styles += getCaptionStyles( captionAttributes, 'desktop', 'photo-block-preview' );
	const {
		photoDropShadow,
	} = photoAttributes;

	const {
		captionPosition,
	} = captionAttributes;

	/**
	 * Return an image URL. If in data mode, use a placeholder image.
	 *
	 * @return {string} Image URL.
	 */
	const getImageUrl = () => {
		const { url, id } = imageData;
		if ( ! url || 0 === id ) {
			const defaultImageUrl = photoBlock.defaultImagePlacheolder;
			return defaultImageUrl;
		}
		return url;
	};

	const classes = classnames( 'photo-block-preview dlx-photo-block', {
		'dlx-has-drop-shadow': photoDropShadow.enabled,
		'has-explicit-width': hasExplicitDesktopWidth( photoAttributes ),
	} );
	const shadowPadding = getPreviewShadowPadding( photoDropShadow, previewScale );

	const photoImg = (
		<img
			src={ getImageUrl() }
			className="dlx-photo-block__image"
			alt=""
			width={ imageData.width }
			height={ imageData.height }
		/>
	);

	return (
		<>
			<style>{ styles }</style>
			<div
				className="photo-block-preview-scale"
				style={ {
					...( previewSize.width
						? {
							width: previewSize.width,
							height: previewSize.height,
						}
						: {} ),
					...shadowPadding,
				} }
			>
				<div
					ref={ previewRef }
					className={ classes }
					id="photo-block-preview"
					style={ {
						transform: `scale(${ previewScale })`,
						transformOrigin: 'top left',
						maxWidth: hasExplicitDesktopWidth( photoAttributes ) ? undefined : PREVIEW_FALLBACK_WIDTH,
					} }
				>
					<figure className={ `dlx-photo-block__screen-edit-image-wrapper dlx-photo-block__figure ${ globalStyleCSSClassName }` }>
						{ 'top' === captionPosition && (
							<div
								className="dlx-photo-block__screen-edit-caption dlx-photo-block__caption"
							>
								<CaptionBlockPreview
									photoAttributes={ photoAttributes }
									captionAttributes={ captionAttributes }
									uniqueId={ 'photo-block-preview' }
								/>
							</div>
						) }
						<div className="dlx-photo-block__screen-edit-image dlx-photo-block__image-wrapper">
							<div className="dlx-photo-block__screen-edit-image-inner">
								{ photoImg }
								{ 'overlay' === captionPosition && (
									<div
										className="dlx-photo-block__screen-edit-caption dlx-photo-block__caption dlx-photo-block__caption--has-overlay"
									>
										<CaptionBlockPreview
											photoAttributes={ photoAttributes }
											captionAttributes={ captionAttributes }
											uniqueId={ 'photo-block-preview' }
										/>
									</div>
								) }
							</div>
						</div>
						{ 'bottom' === captionPosition && (
							<div
								className="dlx-photo-block__screen-edit-caption dlx-photo-block__caption"
							>
								<CaptionBlockPreview
									photoAttributes={ photoAttributes }
									captionAttributes={ captionAttributes }
									uniqueId={ 'photo-block-preview' }
								/>
							</div>
						) }
					</figure>
				</div>
			</div>
		</>
	);
};
export default PhotoBlockPreview;

import './editor.scss';
import {
	ToggleControl,
	SelectControl,
	RangeControl,
	PanelRow,
	TextControl,
	BaseControl,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import {
	Shrink,
	Droplet,
	Maximize,
	Globe,
} from 'lucide-react';
import { useMemo } from '@wordpress/element';
import rgb2hex from 'rgb2hex';
import { useSelect } from '@wordpress/data';
import ColorPickerControl from '../../components/ColorPicker';
import DropShadowControl from '../../components/DropShadow';
import AspectRatioResponsiveControl from '../../components/AspectRatioResponsive';
import SizeResponsiveControl from '../../components/SizeResponsive';
import useDeviceType from '../../hooks/useDeviceType';
import DimensionsResponsiveControl from '../../components/DimensionsResponsive';
import BorderResponsiveControl from '../../components/BorderResponsive';
import PanelBodyControl from '../../components/PanelBody';
import GlobalStyles from '../GlobalStyles';
import globalStylesStore from '../../store/global-styles';

const canSavePresets = photoBlockUser.canSavePresets;

const isRgba = ( color ) => {
	return color.startsWith( 'rgba' );
};

/**
 * Height units.
 */
const heightUnits = [ 'px', 'em', 'rem', '%', 'vh' ];

const SidebarImageInspectorControl = ( props ) => {
	const {
		attributes = {},
		setAttributes = () => {},
		blockUniqueId,
	} = props;
	const {
		uniqueId,
		photoOpacity,
		photoBlur,
		photoObjectFit,
		photoObjectPosition,
		photoObjectPositionCustom,
		photoDropShadow,
		photoBackgroundColor,
		photoBackgroundColorOpacity,
		photoAspectRatio,
		containerHeight,
		containerMaxWidth,
		containerMaxHeight,
		containerMinWidth,
		containerMinHeight,
		photoPaddingSize,
		photoMarginSize,
		globalStyle,
		photoBorderRadius,
		photoBorder,
		containerWidth,
	} = attributes;

	const [ deviceType ] = useDeviceType( 'Desktop' );

	// Get global style data.
	const {
		hasGlobalStyle,
	} = useSelect( ( select ) => {
		return {
			hasGlobalStyle: select( globalStylesStore ).hasGlobalStyle,
		};
	} );

	const photoBackgroundColorRgb = useMemo( () => {
		if ( isRgba( attributes.photoBackgroundColor ) ) {
			const hexParams = rgb2hex( attributes.photoBackgroundColor );
			return hexParams.hex;
		}
		return attributes.photoBackgroundColor;
	}, [ attributes.photoBackgroundColor ] );

	const stylesInspectorControls = (
		<>
			{ ! hasGlobalStyle( globalStyle ) && (
				<>
					<PanelBodyControl
						title={ __( 'Image Styles', 'photo-block' ) }
						icon={ <Droplet /> }
						className="photo-block__inspector-panel"
						id="photo-block__photo-image-styles"
						uniqueId={ uniqueId }
						initialOpen={ true }
						scrollAfterOpen={ false }
					>
						<ColorPickerControl
							value={ photoBackgroundColorRgb }
							key={ 'background-color-photo' }
							onChange={ ( slug, newColorValue ) => {
								setAttributes( { photoBackgroundColor: newColorValue } );
							} }
							onOpacityChange={ ( newValue ) => {
								setAttributes( {
									photoBackgroundColorOpacity: newValue,
								} );
							} }
							opacity={ photoBackgroundColorOpacity }
							label={ __( 'Background Color', 'photo-block' ) }
							defaultColors={ photoBlock.palette }
							defaultColor={ 'transparent' }
							slug={ 'background-color-photo' }
							alpha={ true }
						/>
						<RangeControl
							__next40pxDefaultSize={ true }
							__nextHasNoMarginBottom={ true }
							label={ __( 'Opacity', 'photo-block' ) }
							value={ photoOpacity }
							onChange={ ( newOpacity ) => {
								setAttributes( { photoOpacity: newOpacity } );
							} }
							min={ 0 }
							max={ 1 }
							step={ 0.01 }
						/>
						<RangeControl
							__next40pxDefaultSize={ true }
							__nextHasNoMarginBottom={ true }
							label={ __( 'Blur', 'photo-block' ) }
							value={ photoBlur }
							onChange={ ( newBlur ) => {
								setAttributes( { photoBlur: newBlur } );
							} }
							min={ 0 }
							max={ 10 }
							step={ 0.01 }
						/>
						<ToggleControl
							__nextHasNoMarginBottom={ true }
							label={ __( 'Enable Dropshadow', 'photo-block' ) }
							checked={ photoDropShadow.enabled }
							onChange={ ( newDropShadowEnabled ) => {
								setAttributes( {
									photoDropShadow: {
										...photoDropShadow,
										enabled: newDropShadowEnabled,
									},
								} );
							} }
						/>
						{ photoDropShadow.enabled && (
							<DropShadowControl
								label={ __( 'Drop Shadow', 'photo-block' ) }
								attributes={ attributes }
								setAttributes={ setAttributes }
							/>
						) }
					</PanelBodyControl>
					<PanelBodyControl
						title={ __( 'Padding, Margin, and Border', 'photo-block' ) }
						initialOpen={ false }
						icon={ <Maximize /> }
						className="photo-block__inspector-panel"
						id="photo-block__photo-dimensions-styles"
						uniqueId={ uniqueId }
						scrollAfterOpen={ false }
					>
						<DimensionsResponsiveControl
							label={ __( 'Photo Padding', 'photo-block' ) }
							values={ photoPaddingSize }
							onValuesChange={ ( values ) => {
								const photoPaddingSizeValues = { ...photoPaddingSize };
								photoPaddingSizeValues[ deviceType ] = values[ deviceType ];
								setAttributes( { photoPaddingSize: photoPaddingSizeValues } );
							} }
							labelTop={ __( 'Top Padding', 'photo-block' ) }
							labelRight={ __( 'Right Padding', 'photo-block' ) }
							labelBottom={ __( 'Bottom Padding', 'photo-block' ) }
							labelLeft={ __( 'Left Padding', 'photo-block' ) }
							labelAll={ __( 'Change Padding', 'photo-block' ) }
							allowNegatives={ false }
							screenSize={ deviceType }
						/>
						<DimensionsResponsiveControl
							label={ __( 'Photo Margin', 'photo-block' ) }
							values={ photoMarginSize }
							onValuesChange={ ( values ) => {
								const photoMarginSizeValues = { ...photoMarginSize };
								photoMarginSizeValues[ deviceType ] = values[ deviceType ];
								setAttributes( { photoMarginSize: photoMarginSizeValues } );
							} }
							labelTop={ __( 'Top Margin', 'photo-block' ) }
							labelRight={ __( 'Right Margin', 'photo-block' ) }
							labelBottom={ __( 'Bottom Margin', 'photo-block' ) }
							labelLeft={ __( 'Left Margin', 'photo-block' ) }
							labelAll={ __( 'Change Margin', 'photo-block' ) }
							allowNegatives={ true }
							screenSize={ deviceType }
						/>
						<BorderResponsiveControl
							label={ __( 'Photo Border', 'photo-block' ) }
							values={ photoBorder }
							onValuesChange={ ( values ) => {
								const photoBorderValues = { ...photoBorder };
								photoBorderValues[ deviceType ] = values[ deviceType ];
								setAttributes( { photoBorder: photoBorderValues } );
							} }
							labelTop={ __( 'Top Border', 'photo-block' ) }
							labelRight={ __( 'Right Border', 'photo-block' ) }
							labelBottom={ __( 'Bottom Border', 'photo-block' ) }
							labelLeft={ __( 'Left Border', 'photo-block' ) }
							labelAll={ __( 'Change Border', 'photo-block' ) }
							allowNegatives={ false }
							screenSize={ deviceType }
						/>
						<DimensionsResponsiveControl
							label={ __( 'Photo Border Radius', 'photo-block' ) }
							values={ photoBorderRadius }
							onValuesChange={ ( values ) => {
								const photoBorderRadiusValues = { ...photoBorderRadius };
								photoBorderRadiusValues[ deviceType ] = values[ deviceType ];
								setAttributes( { photoBorderRadius: photoBorderRadiusValues } );
							} }
							labelTop={ __( 'Top-left Radius', 'photo-block' ) }
							labelRight={ __( 'Top-right Radius', 'photo-block' ) }
							labelBottom={ __( 'Bottom-right Radius', 'photo-block' ) }
							labelLeft={ __( 'Bottom-left Radius', 'photo-block' ) }
							labelAll={ __( 'Change Border Radius', 'photo-block' ) }
							isBorderRadius={ true }
							allowNegatives={ false }
							screenSize={ deviceType }
						/>

					</PanelBodyControl>
					<PanelBodyControl
						title={ __( 'Container Sizing', 'photo-block' ) }
						initialOpen={ false }
						icon={ <Shrink /> }
						className="photo-block__inspector-panel"
						id="photo-block__photo-container-styles"
						uniqueId={ uniqueId }
						scrollAfterOpen={ false }
					>
						<PanelRow>
							<SelectControl
								__next40pxDefaultSize={ true }
								__nextHasNoMarginBottom={ true }
								label={ __( 'Object Fit', 'photo-block' ) }
								value={ photoObjectFit }
								options={ [
									{ label: __( 'None', 'photo-block' ), value: 'none' },
									{ label: __( 'Inherit', 'photo-block' ), value: 'inherit' },
									{ label: __( 'Fill', 'photo-block' ), value: 'fill' },
									{ label: __( 'Contain', 'photo-block' ), value: 'contain' },
									{ label: __( 'Cover', 'photo-block' ), value: 'cover' },
									{ label: __( 'Scale Down', 'photo-block' ), value: 'scale-down' },
								] }
								onChange={ ( newObjectFit ) => {
									setAttributes( { photoObjectFit: newObjectFit } );
								} }
								help={ __(
									'How the image should be resized to fit its container.',
									'photo-block'
								) }
							/>
						</PanelRow>
						{ 'none' !== photoObjectFit && (
							<PanelRow>
								<SelectControl
									__next40pxDefaultSize={ true }
									__nextHasNoMarginBottom={ true }
									label={ __( 'Object Position', 'photo-block' ) }
									value={ photoObjectPosition }
									options={ [
										{ label: __( 'None', 'photo-block' ), value: 'none' },
										{ label: __( 'Top', 'photo-block' ), value: 'top' },
										{ label: __( 'Right', 'photo-block' ), value: 'right' },
										{ label: __( 'Bottom', 'photo-block' ), value: 'bottom' },
										{ label: __( 'Left', 'photo-block' ), value: 'left' },
										{ label: __( 'Custom', 'photo-block' ), value: 'custom' },
									] }
									onChange={ ( newObjectPosition ) => {
										setAttributes( { photoObjectPosition: newObjectPosition } );
									} }
									help={ __(
										'How the image should be positioned inside the container.',
										'photo-block'
									) }
								/>
							</PanelRow>
						) }
						{ ( 'none' !== photoObjectFit && 'custom' === photoObjectPosition ) && (
							<PanelRow>
								<TextControl
									__next40pxDefaultSize={ true }
									__nextHasNoMarginBottom={ true }
									label={ __( 'Custom Object Position', 'photo-block' ) }
									value={ photoObjectPositionCustom }
									onChange={ ( newObjectPositionCustom ) => {
										setAttributes( {
											photoObjectPositionCustom: newObjectPositionCustom,
										} );
									} }
									help={ __(
										'Enter a custom object position in CSS format.',
										'photo-block'
									) }
								/>
							</PanelRow>
						) }
						<AspectRatioResponsiveControl
							label={ __( 'Aspect Ratio', 'photo-block' ) }
							screenSize={ deviceType }
							values={ photoAspectRatio }
							onValuesChange={ ( newValues ) => {
								const photoAspectRatioValues = { ...photoAspectRatio };
								photoAspectRatioValues[ deviceType ] = newValues[ deviceType ];
								setAttributes( { photoAspectRatio: newValues } );
							} }
						/>
						<div className="dlx-photo-block__container-width">
							<SizeResponsiveControl
								label={ __( 'Width', 'photo-block' ) }
								values={ containerWidth }
								screenSize={ deviceType }
								onValuesChange={ ( newValues ) => {
									const containerWidthValues = { ...containerWidth };
									containerWidthValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerWidth: containerWidthValues } );
								} }
							/>
						</div>
						<div className="dlx-photo-block__container-height">
							<SizeResponsiveControl
								label={ __( 'Height', 'photo-block' ) }
								values={ containerHeight }
								screenSize={ deviceType }
								units={ heightUnits }
								onValuesChange={ ( newValues ) => {
									const containerHeightValues = { ...containerHeight };
									containerHeightValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerHeight: containerHeightValues } );
								} }
							/>
						</div>
						<div className="dlx-photo-block__container-min-width">
							<SizeResponsiveControl
								label={ __( 'Min Width', 'photo-block' ) }
								values={ containerMinWidth }
								screenSize={ deviceType }
								onValuesChange={ ( newValues ) => {
									const containerMinWidthValues = { ...containerMinWidth };
									containerMinWidthValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerMinWidth: containerMinWidthValues } );
								} }
							/>
						</div>
						<div className="dlx-photo-block__container-min-height">
							<SizeResponsiveControl
								label={ __( 'Min Height', 'photo-block' ) }
								values={ containerMinHeight }
								screenSize={ deviceType }
								units={ heightUnits }
								onValuesChange={ ( newValues ) => {
									const containerMinHeightValues = { ...containerMinHeight };
									containerMinHeightValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerMinHeight: containerMinHeightValues } );
								} }
							/>
						</div>
						<div className="dlx-photo-block__container-max-width">
							<SizeResponsiveControl
								label={ __( 'Max Width', 'photo-block' ) }
								values={ containerMaxWidth }
								screenSize={ deviceType }
								onValuesChange={ ( newValues ) => {
									const containerMaxWidthValues = { ...containerMaxWidth };
									containerMaxWidthValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerMaxWidth: containerMaxWidthValues } );
								} }
							/>
						</div>
						<div className="dlx-photo-block__containermax-height">
							<SizeResponsiveControl
								label={ __( 'Max Height', 'photo-block' ) }
								values={ containerMaxHeight }
								screenSize={ deviceType }
								units={ heightUnits }
								onValuesChange={ ( newValues ) => {
									const containerMaxHeightValues = { ...containerMaxHeight };
									containerMaxHeightValues[ deviceType ] = newValues[ deviceType ];
									setAttributes( { containerMaxHeight: containerMaxHeightValues } );
								} }
							/>
						</div>
					</PanelBodyControl>
				</>
			) }
			{ canSavePresets && (
				<PanelBodyControl
					title={ __( 'Global Styles', 'photo-block' ) }
					initialOpen={ false }
					icon={ <Globe /> }
					className="photo-block__inspector-panel"
					id="photo-block__photo-global-styles"
					uniqueId={ uniqueId }
					scrollAfterOpen={ false }
				>
					<PanelRow>
						<BaseControl
							__nextHasNoMarginBottom={ true }
							label={ __( 'Global Styles', 'photo-block' ) }
							id="photo-block-global-styles"
							className="photo-block-global-styles"
						>
							<GlobalStyles { ...props } globalStyle={ props.globalStyle } />
						</BaseControl>
					</PanelRow>
				</PanelBodyControl>
			) }
		</>
	);
	return (
		<>
			{ stylesInspectorControls }
		</>
	);
};

export default SidebarImageInspectorControl;

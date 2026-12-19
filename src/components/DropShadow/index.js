/**
 * Drop shadow presets and editable shadow fields.
 */
import './editor.scss';
import { useEffect, useMemo, useState } from '@wordpress/element';
import {
	TextControl,
	ToggleControl,
	BaseControl,
	RangeControl,
	Dropdown,
	Tooltip,
	Button,
	Icon,
} from '@wordpress/components';

import { __ } from '@wordpress/i18n';
import { check, pencil } from '@wordpress/icons';

import rgb2hex from 'rgb2hex';

import ColorPickerControl from '../ColorPicker';
import {
	DROP_SHADOW_PRESETS,
	applyDropShadowPreset,
	getDropShadowCss,
	getMatchingDropShadowPreset,
} from './presets';

const isRgba = ( color ) => {
	return 'string' === typeof color && color.startsWith( 'rgba' );
};

/**
 * Whether a node is inside the drop shadow editor or its nested color picker.
 *
 * @param {EventTarget|null} node Node to check.
 * @return {boolean} True when the node belongs to the open drop shadow UI.
 */
const isInsideDropShadowUi = ( node ) => {
	return (
		node instanceof Element &&
		!! node.closest(
			'.dlx-photo-block__drop-shadow-edit, .dlx-photo-block__drop-shadow-popover, .components-popover.photo-block-component-color-picker'
		)
	);
};

/**
 * DropShadow component.
 *
 * @param {Object} props - Component props.
 * @return {Function} Component.
 */
const DropShadowControl = ( props ) => {
	const { attributes, setAttributes } = props;
	const [ isEditing, setIsEditing ] = useState( false );
	const matchingPreset = getMatchingDropShadowPreset( attributes.photoDropShadow );

	const newColor = useMemo( () => {
		if ( isRgba( attributes.photoDropShadow.color ) ) {
			const hexParams = rgb2hex( attributes.photoDropShadow.color );
			return hexParams.hex;
		}
		return attributes.photoDropShadow.color;
	}, [ attributes.photoDropShadow.color ] );

	const updateDropShadow = ( nextValues ) => {
		setAttributes( {
			photoDropShadow: {
				...attributes.photoDropShadow,
				...nextValues,
			},
		} );
	};

	const shadowFields = (
		<div className="dlx-photo-block__drop-shadow-control__settings">
			<div className="dlx-photo-block__drop-shadow-control__settings__color">
				<ColorPickerControl
					label={ __( 'Color', 'photo-block' ) }
					value={ newColor }
					opacity={ attributes.photoDropShadow.opacity || 1 }
					onChange={ ( slug, color ) => {
						updateDropShadow( { color } );
					} }
					onOpacityChange={ ( value ) => {
						updateDropShadow( { opacity: value } );
					} }
					slug="photoDropShadow"
					defaultColors={ photoBlock.palette }
					defaultColor={ '#000000' }
					alpha={ true }
				/>
			</div>
			<div className="dlx-photo-block__drop-shadow-control__settings__offset">
				<div className="dlx-photo-block__drop-shadow-control__settings__offset__wrapper">
					<div className="dlx-photo-block__drop-shadow-control__settings__offset__x">
						<TextControl
							__next40pxDefaultSize={ true }
							__nextHasNoMarginBottom={ true }
							label={ __( 'X Offset', 'photo-block' ) }
							value={ attributes.photoDropShadow.horizontal }
							type="number"
							onChange={ ( value ) => {
								updateDropShadow( { horizontal: value } );
							} }
						/>
					</div>
					<div className="dlx-photo-block__drop-shadow-control__settings__offset__y">
						<TextControl
							__next40pxDefaultSize={ true }
							__nextHasNoMarginBottom={ true }
							label={ __( 'Y Offset', 'photo-block' ) }
							value={ attributes.photoDropShadow.vertical }
							type="number"
							onChange={ ( value ) => {
								updateDropShadow( { vertical: value } );
							} }
						/>
					</div>
				</div>
			</div>
			<div className="dlx-photo-block__drop-shadow-control__settings__blur">
				<div className="dlx-photo-block__drop-shadow-control__settings__blur__wrapper">
					<RangeControl
						__next40pxDefaultSize={ true }
						__nextHasNoMarginBottom={ true }
						label={ __( 'Blur', 'photo-block' ) }
						value={ attributes.photoDropShadow.blur }
						onChange={ ( value ) => {
							updateDropShadow( { blur: value } );
						} }
						min={ 0 }
						max={ 100 }
						step={ 1 }
					/>
				</div>
			</div>
			<div className="dlx-photo-block__drop-shadow-control__settings__spread">
				<div className="dlx-photo-block__drop-shadow-control__settings__spread__wrapper">
					<RangeControl
						__next40pxDefaultSize={ true }
						__nextHasNoMarginBottom={ true }
						label={ __( 'Spread', 'photo-block' ) }
						value={ attributes.photoDropShadow.spread }
						onChange={ ( value ) => {
							updateDropShadow( { spread: value } );
						} }
						min={ -25 }
						max={ 25 }
						step={ 1 }
					/>
				</div>
			</div>
			<div className="dlx-photo-block__drop-shadow-control__settings__inset">
				<ToggleControl
					__nextHasNoMarginBottom={ true }
					label={ __( 'Inset', 'photo-block' ) }
					checked={ attributes.photoDropShadow.inset }
					onChange={ ( value ) => {
						updateDropShadow( { inset: value } );
					} }
				/>
			</div>
		</div>
	);

	return (
		<BaseControl className="dlx-photo-block__drop-shadow-control" __nextHasNoMarginBottom={ true }>
			<h3 className="dlx-photo-block__drop-shadow-control__title">{ __( 'Drop Shadow', 'photo-block' ) }</h3>
			<div className="dlx-photo-block__drop-shadow-presets">
				<div
					className="dlx-photo-block__drop-shadow-preset-group"
					role="group"
					aria-label={ __( 'Drop shadows', 'photo-block' ) }
				>
					{ DROP_SHADOW_PRESETS.map( ( preset ) => {
						const isActive = matchingPreset?.slug === preset.slug;

						return (
							<Tooltip key={ preset.slug } text={ preset.name }>
								<button
									type="button"
									aria-label={ preset.name }
									aria-pressed={ isActive }
									className={
										isActive
											? 'dlx-photo-block__drop-shadow-preset is-active'
											: 'dlx-photo-block__drop-shadow-preset'
									}
									style={ { boxShadow: getDropShadowCss( preset ) } }
									onClick={ () => {
										setAttributes( {
											photoDropShadow: applyDropShadowPreset(
												attributes.photoDropShadow,
												preset
											),
										} );
									} }
								>
									{ isActive && <Icon icon={ check } size={ 18 } /> }
								</button>
							</Tooltip>
						);
					} ) }
				</div>
				<Dropdown
					className="dlx-photo-block__drop-shadow-edit"
					open={ isEditing }
					popoverProps={ {
						placement: 'left-start',
						className: 'dlx-photo-block__drop-shadow-popover',
					} }
					onToggle={ setIsEditing }
					renderToggle={ ( { isOpen, onToggle } ) => (
						<Tooltip text={ __( 'Edit drop shadow', 'photo-block' ) }>
							<Button
								className={
									! matchingPreset || isOpen || isEditing
										? 'dlx-photo-block__drop-shadow-preset dlx-photo-block__drop-shadow-edit-toggle is-active'
										: 'dlx-photo-block__drop-shadow-preset dlx-photo-block__drop-shadow-edit-toggle'
								}
								aria-expanded={ isOpen }
								aria-label={ __( 'Edit drop shadow', 'photo-block' ) }
								onClick={ onToggle }
								style={ { boxShadow: getDropShadowCss( attributes.photoDropShadow ) } }
							>
								<Icon icon={ pencil } size={ 16 } />
							</Button>
						</Tooltip>
					) }
					renderContent={ () => (
						<div className="dlx-photo-block__drop-shadow-popover-content">
							<h3>{ __( 'Drop Shadow', 'photo-block' ) }</h3>
							{ shadowFields }
						</div>
					) }
				/>
			</div>
		</BaseControl>
	);
};
export default DropShadowControl;

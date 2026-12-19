import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { ENTER } from '@wordpress/keycodes';

import URLPicker from './index';
import SendCommand from '../../utils/SendCommand';

jest.mock( '../../utils/SendCommand', () => jest.fn() );

jest.mock( 'lucide-react', () => ( {
	Search: () => null,
	CornerDownLeft: () => null,
	XCircle: () => null,
	ExternalLink: () => null,
	Link: () => null,
	File: () => null,
	FileText: () => null,
} ) );

const renderPicker = ( onItemSelect ) => {
	const container = document.createElement( 'div' );
	document.body.appendChild( container );
	const root = createRoot( container );

	act( () => {
		root.render(
			<URLPicker
				restNonce="nonce"
				restEndpoint="/search/pages"
				onItemSelect={ onItemSelect }
				savedValue=""
			/>
		);
	} );

	return {
		container,
		unmount: () => {
			act( () => {
				root.unmount();
			} );
			container.remove();
		},
	};
};

const setInputValue = ( input, value ) => {
	const valueSetter = Object.getOwnPropertyDescriptor(
		window.HTMLInputElement.prototype,
		'value'
	).set;

	act( () => {
		valueSetter.call( input, value );
		input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
	} );
};

describe( 'URLPicker custom links', () => {
	beforeAll( () => {
		global.IS_REACT_ACT_ENVIRONMENT = true;
	} );

	beforeEach( () => {
		jest.useFakeTimers();
		SendCommand.mockReset();
		SendCommand.mockResolvedValue( {
			data: {
				data: [
					{
						value: 12,
						label: 'About',
						permalink: 'https://example.com/about',
						type: 'page',
					},
				],
			},
		} );
	} );

	afterEach( () => {
		jest.runOnlyPendingTimers();
		jest.useRealTimers();
		document.body.innerHTML = '';
	} );

	it.each( [ '#section', '/', '/page#section', '/page?foo=bar' ] )(
		'saves %s from Apply Link and Enter',
		async ( link ) => {
			const applySelect = jest.fn();
			const applyRender = renderPicker( applySelect );
			const applyInput = applyRender.container.querySelector( 'input' );

			expect( applyInput ).not.toBeNull();
			setInputValue( applyInput, link );

			await act( async () => {
				jest.advanceTimersByTime( 200 );
			} );

			const applyButton = applyRender.container.querySelector(
				'.photo-block-pub-url-input__apply-button'
			);
			expect( applyButton ).not.toBeNull();

			act( () => {
				applyButton.click();
			} );

			expect( applySelect ).toHaveBeenCalledWith( expect.anything(), link );
			applyRender.unmount();

			const enterSelect = jest.fn();
			const enterRender = renderPicker( enterSelect );
			const enterInput = enterRender.container.querySelector( 'input' );

			expect( enterInput ).not.toBeNull();
			setInputValue( enterInput, link );

			act( () => {
				enterInput.dispatchEvent(
					new KeyboardEvent( 'keydown', {
						key: 'Enter',
						keyCode: ENTER,
						bubbles: true,
					} )
				);
			} );

			expect( enterSelect ).toHaveBeenCalledWith( expect.anything(), link );
			expect( enterSelect.mock.calls[ 0 ][ 1 ] ).toBe(
				applySelect.mock.calls[ 0 ][ 1 ]
			);
			enterRender.unmount();
		}
	);

	it( 'searches pages when the value is ordinary text', async () => {
		const onItemSelect = jest.fn();
		const { container, unmount } = renderPicker( onItemSelect );
		const input = container.querySelector( 'input' );

		expect( input ).not.toBeNull();
		setInputValue( input, 'About page' );

		await act( async () => {
			jest.advanceTimersByTime( 200 );
		} );

		expect( SendCommand ).toHaveBeenCalled();
		expect( onItemSelect ).not.toHaveBeenCalled();
		expect(
			container.querySelector( '.photo-block-pub-url-input__apply-button' )
		).toBeNull();
		expect(
			container.querySelector( '.photo-block-pub-url-input__search-button' )
		).not.toBeNull();

		unmount();
	} );
} );

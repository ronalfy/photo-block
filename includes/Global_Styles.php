<?php
/**
 * Set up Preset post type and functionality.
 *
 * @package PhotoBlock
 */

namespace DLXPlugins\PhotoBlock;

if ( ! defined( 'ABSPATH' ) ) {
	die();
}

/**
 * Global Styles class.
 */
class Global_Styles {


	/**
	 * Main class runner.
	 */
	public static function run() {
		$self = new self();
		add_action( 'init', array( static::class, 'register_post_type' ) );
		add_action( 'wp_ajax_dlx_photo_block_load_global_styles', array( static::class, 'ajax_load_global_styles' ) );
		add_action( 'wp_ajax_dlx_photo_block_save_edited_global_style', array( static::class, 'ajax_save_edited_global_style' ) ); // For Updating an existing global style (like title).
		add_action( 'wp_ajax_dlx_photo_block_save_global_styles', array( static::class, 'ajax_save_global_styles' ) ); // For saving new global styles.
		add_action( 'wp_ajax_dlx_photo_block_delete_global_style', array( static::class, 'ajax_delete_global_style' ) );
		add_action( 'wp_ajax_dlx_photo_block_override_global_style', array( static::class, 'ajax_override_global_style' ) ); // For overwriting an existing global style.

		// For generating a new global styles file.
		add_action( 'wp_ajax_dlx_photo_block_generate_global_styles', array( static::class, 'generate_global_styles' ) );

		// Filter for adding localized vars to output.
		add_filter( 'dlx_photo_block_localized_vars', array( static::class, 'add_localized_vars' ) );

		return $self;
	}

	/**
	 * Return localized vars for use when saving and retrieving presets.
	 *
	 * @param array $vars The existing localized vars.
	 *
	 * @return array $vars The updated localized vars.
	 */
	public static function add_localized_vars( $vars ) {
		$vars['globalStylesLoadNonce']     = wp_create_nonce( 'dlx_photo_block_load_global_styles' );
		$vars['globalStylesSaveNewNonce']  = wp_create_nonce( 'dlx_photo_block_save_new_global_styles' );
		$vars['globalStylesCanEditor']     = current_user_can( 'edit_others_posts' );
		$vars['globalStylesGenerateNonce'] = wp_create_nonce( 'dlx_photo_block_generate_global_styles' );

		// Get the default preset (if any), and return it as localized variable.
		$default_global_styles = wp_cache_get( 'dlx_pb_global_styles_posts' ); // can be false (empty) or array.
		if ( ! empty( $default_global_styles ) && false !== $default_global_styles ) {
			$vars['globalStyles'] = $default_global_styles;
		}
		if ( false === $default_global_styles ) {
			$post_args = array(
				'post_type'      => 'dlx_pb_global_styles',
				'post_status'    => 'publish',
				'posts_per_page' => 50, /* lets hope there's not more than this */
				'order'          => 'ASC',
				'orderby'        => 'title',
			);
			$posts     = get_posts( $post_args );
			$preset    = array();
			if ( $posts ) {
				$global_styles = array();
				foreach ( $posts as $post ) {
					$content = json_decode( $post->post_content, true );
					if ( null === $content ) {
						continue;
					}
					$css_class = get_post_meta( $post->ID, '_dlx_pb_css_class', true );
					$global_styles[ sanitize_key( $post->post_name ) ] = array(
						'id'           => $post->ID,
						'title'        => $post->post_title,
						'slug'         => $post->post_name,
						'css_class'    => $css_class ? $css_class : '',
						'content'      => Functions::sanitize_array_recursive( $content ),
						'delete_nonce' => wp_create_nonce( 'dlx_photo_block_delete_global_styles_' . $post->ID ),
						'save_nonce'   => wp_create_nonce( 'dlx_photo_block_save_global_styles_' . $post->ID ),
					);
				}
				wp_cache_set( 'dlx_pb_global_styles_posts', $global_styles, 'photo-block', 12 * HOUR_IN_SECONDS ); // Content would be attributes with key values `photoAttributes` and `captionAttributes`.
				$vars['globalStyles'] = $global_styles;
			} else {
				wp_cache_set( 'dlx_pb_global_styles_posts', array() );
			}
		}
		return $vars;
	}

	/**
	 * Loads the presets and returns via Ajax.
	 */
	public static function ajax_load_global_styles() {
		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_load_global_styles' ) || ! current_user_can( 'edit_posts' ) ) {
			wp_send_json_error( array() );
		}

		$return = self::return_saved_global_styles();

		wp_send_json_success( array( 'globalStyles' => $return ) );
	}

	/**
	 * Return saved presets.
	 *
	 * @return array $return The saved presets.
	 */
	private static function return_saved_global_styles() {
		// Get the presets.
		$args          = array(
			'post_type'      => 'dlx_pb_global_styles',
			'post_status'    => 'publish',
			'posts_per_page' => 100,
			'order'          => 'ASC',
			'orderby'        => 'title',
		);
		$global_styles = get_posts( $args );

		// Build the return array.
		$return = array();
		if ( $global_styles ) {
			foreach ( $global_styles as $global_style ) {
				// Format content that is JSON into an array.
				$content = json_decode( $global_style->post_content, true ); // Decode JSON here, then $content will be re-encoded in the return array.
				if ( null === $content ) {
					continue;
				}
				if ( isset( $content['attributes'] ) ) {
					$content = $content['attributes'];
				} else {
					continue;
				}
				$css_class_name = get_post_meta( $global_style->ID, '_dlx_pb_css_class', true );
				$content        = Functions::sanitize_array_recursive( $content );
				$return[]       = array(
					'id'           => $global_style->ID,
					'title'        => $global_style->post_title,
					'slug'         => $global_style->post_name,
					'css_class'    => $css_class_name ? $css_class_name : '',
					'content'      => $content, // No need to escape here because it will be re-encoded in the return array.
					'delete_nonce' => wp_create_nonce( 'dlx_photo_block_delete_global_styles_' . $global_style->ID ),
					'save_nonce'   => wp_create_nonce( 'dlx_photo_block_save_global_styles_' . $global_style->ID ),
				);
			}
		}
		return $return;
	}

	/**
	 * Saves a new preset and returns all via Ajax.
	 */
	public static function ajax_save_global_styles() {
		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_save_new_global_styles' ) || ! current_user_can( 'publish_posts' ) ) {
			wp_send_json_error( array( 'message' => __( 'You do not have permissions to save global styles.', 'photo-block' ) ) );
		}

		// Get attributes JSON.
		$attributes = json_decode( sanitize_text_field( wp_unslash( $_POST['attributes'] ) ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated

		// Get photo attributes and strip out data.
		$photo_attributes = array();
		foreach ( $attributes['photoAttributes'] as $key => $value ) {
			// If data makes up the first part of the key, then we want to strip it out.
			if ( 0 === strpos( $key, 'data' ) ) {
				continue;
			}
			$photo_keys_to_ignore = array_merge(
				array(
					'uniqueId',
					'screen',
					'imageData',
					'imageSize',
					'imageSizeOverride',
					'globalStyle',
					'dataScreen',
					'altText',
					'photoMode',
					'hideCaption',
					'lightboxGallerySlug',
					'inQueryLoop',
					'lightboxCaption',
					'customLinkLightboxCaption',
					'mediaLinkOverride',
					'mediaLinkRel',
					'mediaLinkAnchorId',
					'mediaLinkUrl',
					'mediaLinkClass',
					'mediaLinkTitle',
					'mediaLinkNewTab',
					'dataMediaLinkRel',
					'dataMediaLinkUrl',
					'dataMediaLinkClass',
					'dataMediaLinkNewTab',
					'cssGramFilter',
				),
				Functions::get_photo_local_advanced_keys()
			);
			/**
			 * Filter the photo keys to ignore when saving presets.
			 * This prevents attribute overrides.
			 *
			 * @param array $photo_keys_to_ignore Array of keys to ignore.
			 */
			$photo_keys_to_ignore = apply_filters( 'dlx_photo_block_photo_keys_to_ignore', $photo_keys_to_ignore );
			if ( in_array( $key, $photo_keys_to_ignore, true ) ) {
				continue;
			}
			// Store the media link type, but ignore custom URLs.
			if ( 'mediaLinkType' === $key && 'custom' === $value ) {
				continue;
			}
			$photo_attributes[ $key ] = $value;
		}
		$photo_attributes = Functions::sanitize_array_recursive( $photo_attributes );

		// Get caption attributes and strip out data.
		$caption_attributes = array();
		foreach ( $attributes['captionAttributes'] as $key => $value ) {
			// If data makes up the first part of the key, then we want to strip it out.
			if ( 0 === strpos( $key, 'data' ) ) {
				continue;
			}
			$caption_keys_to_ignore = array_merge(
				array(
					'captionManual',
					'uniqueId',
				),
				Functions::get_caption_local_advanced_keys()
			);
			/**
			 * Filter the caption keys to ignore when saving presets.
			 * This prevents attribute overrides.
			 *
			 * @param array $caption_keys_to_ignore Array of keys to ignore.
			 */
			$caption_keys_to_ignore = apply_filters( 'dlx_photo_block_caption_keys_to_ignore', $caption_keys_to_ignore );
			if ( in_array( $key, $caption_keys_to_ignore, true ) ) {
				continue;
			}
			$caption_attributes[ $key ] = $value;
		}
		$caption_attributes = Functions::sanitize_array_recursive( $caption_attributes );

		// Get form data.
		$form_data = json_decode( sanitize_text_field( wp_unslash( $_POST['formData'] ) ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated

		// Get the preset title.
		$title          = isset( $form_data['globalStyleLabel'] ) ? sanitize_text_field( $form_data['globalStyleLabel'] ) : '';
		$slug           = isset( $form_data['globalStyleCSSClass'] ) ? sanitize_text_field( $form_data['globalStyleCSSClass'] ) : '';
		$slug_sanitized = sanitize_title( $slug );
		$css_class_name = isset( $form_data['globalStyleCSSClass'] ) ? sanitize_text_field( $form_data['globalStyleCSSClass'] ) : '';

		// Check if slug already exists.
		$maybe_slug_exists = get_page_by_path( $slug_sanitized, OBJECT, 'dlx_pb_global_styles' );
		if ( $maybe_slug_exists ) {
			wp_send_json_error( array( 'message' => __( 'A global style with that slug already exists.', 'photo-block' ) ) );
		}

		// Gather attributes.
		$attributes = array(
			'photoAttributes'   => $photo_attributes,
			'captionAttributes' => $caption_attributes,
		);

		// Insert new post with preset data.
		$post_id = wp_insert_post(
			array(
				'post_title'   => $title,
				'post_name'    => $slug_sanitized,
				'post_content' => wp_json_encode( $attributes, 1048 ),
				'post_status'  => 'publish',
				'post_type'    => 'dlx_pb_global_styles',
			)
		);
		if ( is_wp_error( $post_id ) ) {
			wp_send_json_error( array( 'message' => $post_id->get_error_message() ) );
		}

		// Add CSS class to post meta.
		if ( ! empty( $css_class_name ) ) {
			update_post_meta( $post_id, '_dlx_pb_css_class', $css_class_name );
		}

		// Get post.
		$global_style = get_post( $post_id );

		$return_global_style = array(
			'id'           => $global_style->ID,
			'title'        => $global_style->post_title,
			'slug'         => $global_style->post_name,
			'css_class'    => $css_class_name ? $css_class_name : '',
			'content'      => Functions::sanitize_array_recursive( json_decode( $global_style->post_content, true ), ),
			'delete_nonce' => wp_create_nonce( 'dlx_photo_block_delete_global_styles_' . $global_style->ID ),
			'save_nonce'   => wp_create_nonce( 'dlx_photo_block_save_global_styles_' . $global_style->ID ),
		);

		self::purge_global_style_caches( $global_style->post_name );

		// Return the preset name and slug.
		wp_send_json_success( $return_global_style );
	}

	/**
	 * Purge defaults from the presets.
	 */
	private static function remove_default_global_styles() {
		if ( ! current_user_can( 'edit_others_posts' ) ) {
			return;
		}
		$args    = array(
			'post_type'      => 'dlx_pb_global_styles',
			'post_status'    => 'publish',
			'posts_per_page' => 100, /* if there's more presets than that, we have issues */
			'order'          => 'ASC',
			'orderby'        => 'title',
		);
		$presets = get_posts( $args );
		if ( $presets ) {
			foreach ( $presets as $preset ) {
				delete_post_meta( $preset->ID, '_dlx_pb_is_default' );
			}
		}
	}

	/**
	 * Overrides a global style and returns all saved presets.
	 */
	public static function ajax_override_global_style() {
		// Get preset post ID.
		$global_style_id = absint( filter_input( INPUT_POST, 'editId', FILTER_VALIDATE_INT ) );

		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_save_new_global_styles' ) || ! current_user_can( 'edit_others_posts' ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'You do not have permissions to save global styles.', 'photo-block' ),
				)
			);
		}

		// Get attributes JSON.
		$attributes = json_decode( sanitize_text_field( wp_unslash( $_POST['attributes'] ) ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotValidated

		// Get photo attributes and strip out data.
		$photo_attributes = array();
		foreach ( $attributes['photoAttributes'] as $key => $value ) {
			// If data makes up the first part of the key, then we want to strip it out.
			if ( 0 === strpos( $key, 'data' ) ) {
				continue;
			}
			$photo_keys_to_ignore = array_merge(
				array(
					'uniqueId',
					'screen',
					'imageData',
					'imageSize',
					'imageSizeOverride',
					'dataScreen',
					'altText',
					'globalStyle',
					'inQueryLoop',
					'photoMode',
					'hideCaption',
					'lightboxCaption',
					'lightboxGallerySlug',
					'customLinkLightboxCaption',
					'mediaLinkOverride',
					'mediaLinkRel',
					'mediaLinkAnchorId',
					'mediaLinkUrl',
					'mediaLinkClass',
					'mediaLinkTitle',
					'mediaLinkNewTab',
					'dataMediaLinkRel',
					'dataMediaLinkUrl',
					'dataMediaLinkClass',
					'dataMediaLinkNewTab',
					'cssGramFilter',
				),
				Functions::get_photo_local_advanced_keys()
			);
			/**
			 * Filter the photo keys to ignore when saving presets.
			 * This prevents attribute overrides.
			 *
			 * @param array $photo_keys_to_ignore Array of keys to ignore.
			 */
			$photo_keys_to_ignore = apply_filters( 'dlx_photo_block_photo_keys_to_ignore', $photo_keys_to_ignore );
			if ( in_array( $key, $photo_keys_to_ignore, true ) ) {
				continue;
			}
			// Store the media link type, but ignore custom URLs.
			if ( 'mediaLinkType' === $key && 'custom' === $value ) {
				continue;
			}
			$photo_attributes[ $key ] = $value;
		}
		$photo_attributes = Functions::sanitize_array_recursive( $photo_attributes );

		// Get caption attributes and strip out data.
		$caption_attributes = array();
		foreach ( $attributes['captionAttributes'] as $key => $value ) {
			// If data makes up the first part of the key, then we want to strip it out.
			if ( 0 === strpos( $key, 'data' ) ) {
				continue;
			}
			$caption_keys_to_ignore = array_merge(
				array(
					'captionManual',
					'uniqueId',
					'globalStyle',
				),
				Functions::get_caption_local_advanced_keys()
			);
			/**
			 * Filter the caption keys to ignore when saving presets.
			 * This prevents attribute overrides.
			 *
			 * @param array $caption_keys_to_ignore Array of keys to ignore.
			 */
			$caption_keys_to_ignore = apply_filters( 'dlx_photo_block_caption_keys_to_ignore', $caption_keys_to_ignore );
			if ( in_array( $key, $caption_keys_to_ignore, true ) ) {
				continue;
			}
			$caption_attributes[ $key ] = $value;
		}
		$caption_attributes = Functions::sanitize_array_recursive( $caption_attributes );

		// Gather attributes.
		$attributes = array(
			'photoAttributes'   => $photo_attributes,
			'captionAttributes' => $caption_attributes,
		);

		// Update post with new attribute data.
		wp_update_post(
			array(
				'ID'           => $global_style_id,
				'post_content' => wp_json_encode( $attributes, 1048 ),
			)
		);

		// Get the post.
		$global_style = get_post( $global_style_id );

		// Get the default CSS class.
		$css_class_name = get_post_meta( $global_style_id, '_dlx_pb_css_class', true );

		// Get the presets.
		$return_global_style = array(
			'id'           => $global_style_id,
			'title'        => sanitize_text_field( $global_style->post_title ),
			'slug'         => sanitize_text_field( $global_style->post_name ),
			'css_class'    => $css_class_name ? $css_class_name : '',
			'content'      => Functions::sanitize_array_recursive( json_decode( $global_style->post_content, true ), ),
			'delete_nonce' => wp_create_nonce( 'dlx_photo_block_delete_global_styles_' . $global_style_id ),
			'save_nonce'   => wp_create_nonce( 'dlx_photo_block_save_global_styles_' . $global_style_id ),
		);

		self::purge_global_style_caches( $global_style->post_name );

		// Send json response.
		wp_send_json_success( $return_global_style );
	}

	/**
	 * Save a preset and return all via Ajax.
	 */
	public static function ajax_save_edited_global_style() {
		// Get preset post ID.
		$global_style_id = absint( filter_input( INPUT_POST, 'editId', FILTER_VALIDATE_INT ) );

		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_save_global_styles_' . $global_style_id ) || ! current_user_can( 'edit_others_posts' ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'You do not have permissions to save global styles.', 'photo-block' ),
				)
			);
		}

		// Get the preset title.
		$title = sanitize_text_field( filter_input( INPUT_POST, 'title', FILTER_SANITIZE_SPECIAL_CHARS ) );

		// Get the default CSS class.
		$css_class_name = sanitize_text_field( filter_input( INPUT_POST, 'cssClass', FILTER_SANITIZE_SPECIAL_CHARS ) );

		// Update the post title.
		wp_update_post(
			array(
				'ID'         => $global_style_id,
				'post_title' => $title,
			)
		);

		// Get the post.
		$global_style = get_post( $global_style_id );

		// Add CSS class to post meta.
		if ( ! empty( $css_class_name ) ) {
			update_post_meta( $global_style_id, '_dlx_pb_css_class', $css_class_name );
		}

		$return_global_style = array(
			'id'           => $global_style_id,
			'title'        => $title,
			'slug'         => $global_style->post_name,
			'css_class'    => $css_class_name ? $css_class_name : '',
			'content'      => Functions::sanitize_array_recursive( json_decode( $global_style->post_content, true ), ),
			'delete_nonce' => wp_create_nonce( 'dlx_photo_block_delete_global_styles_' . $global_style_id ),
			'save_nonce'   => wp_create_nonce( 'dlx_photo_block_save_global_styles_' . $global_style_id ),
		);

		self::purge_global_style_caches( $global_style->post_name );

		// Send json response.
		wp_send_json_success( $return_global_style );
	}

	/**
	 * Delete a preset and return all via Ajax.
	 */
	public static function ajax_delete_global_style() {
		// Get preset post ID.
		$group_id = absint( filter_input( INPUT_POST, 'editId', FILTER_VALIDATE_INT ) );

		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_delete_global_styles_' . $group_id ) || ! current_user_can( 'edit_others_posts' ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'You do not have permissions to save global styles.', 'photo-block' ),
				)
			);
		}

		$global_style = get_post( $group_id );
		$slug         = $global_style ? $global_style->post_name : '';

		// Remove the post.
		wp_delete_post( $group_id, true );

		self::purge_global_style_caches( $slug );

		// Retrieve all presets.
		$return = self::return_saved_global_styles();

		// Send json response.
		wp_send_json_success( array( 'globalStyles' => $return ) );
	}

	/**
	 * Registers the Global Styles Post type.
	 */
	public static function register_post_type() {
		$labels = array(
			'name'               => __( 'Global Styles (Photo Block)', 'photo-block' ),
			'singular_name'      => __( 'Global Styles', 'photo-block' ),
			'add_new'            => __( 'Add New', 'photo-block' ),
			'add_new_item'       => __( 'Add New Global Style', 'photo-block' ),
			'edit_item'          => __( 'Edit Global Style', 'photo-block' ),
			'new_item'           => __( 'New Global Style', 'photo-block' ),
			'all_items'          => __( 'All Global Styles', 'photo-block' ),
			'view_item'          => __( 'View Global Style', 'photo-block' ),
			'search_items'       => __( 'Search Global Styles', 'photo-block' ),
			'not_found'          => __( 'No presets found', 'photo-block' ),
			'not_found_in_trash' => __( 'No presets found in Trash', 'photo-block' ),
			'parent_item_colon'  => '',
			'menu_name'          => __( 'Global Styles (Photo Block)', 'photo-block' ),
		);

		// Get Debug Mode option.
		$debug_mode_enabled = (bool) Options::get_options( false, 'debugModeEnabled' );

		$args = array(
			'labels'                  => $labels,
			'public'                  => false,
			'publicly_queryable'      => false,
			'show_ui'                 => $debug_mode_enabled,
			'show_in_menu'            => $debug_mode_enabled,
			'query_var'               => false,
			'rewrite'                 => false,
			'dlx_photo_block_archive' => false,
			'hierarchical'            => false,
			'menu_icon'               => 'dashicons-format-image',
			'menu_position'           => 100,
		);

		register_post_type( 'dlx_pb_global_styles', $args );
	}

	/**
	 * Delete cached global style lists and per-slug posts.
	 *
	 * @param string $slug Optional global style slug.
	 */
	private static function purge_global_style_caches( $slug = '' ) {
		wp_cache_delete( 'dlx_pb_global_styles_posts', 'photo-block' );

		if ( $slug ) {
			wp_cache_delete( 'dlx_pb_global_style_' . sanitize_key( $slug ), 'photo-block' );
			return;
		}

		$posts = get_posts(
			array(
				'post_type'      => 'dlx_pb_global_styles',
				'post_status'    => 'publish',
				'posts_per_page' => 100,
				'fields'         => 'ids',
			)
		);

		foreach ( $posts as $post_id ) {
			$post = get_post( $post_id );
			if ( $post ) {
				wp_cache_delete( 'dlx_pb_global_style_' . sanitize_key( $post->post_name ), 'photo-block' );
			}
		}
	}

	/**
	 * Generate the global styles.
	 */
	public static function generate_global_styles() {
		// Verify nonce.
		if ( ! wp_verify_nonce( sanitize_text_field( filter_input( INPUT_POST, 'nonce', FILTER_SANITIZE_SPECIAL_CHARS ) ), 'dlx_photo_block_generate_global_styles' ) || ! current_user_can( 'edit_others_posts' ) ) {
			wp_send_json_error(
				array(
					'message' => __( 'You do not have permissions to save global styles.', 'photo-block' ),
				)
			);
		}

		// Global styles are applied at runtime from saved preset data. No CSS file is written.
		self::purge_global_style_caches();

		wp_send_json_success(
			array(
				'message' => __( 'Global styles updated.', 'photo-block' ),
			)
		);
	}
}

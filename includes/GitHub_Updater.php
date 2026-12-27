<?php
/**
 * GitHub release updater for Photo Block.
 *
 * @package PhotoBlock
 */

namespace DLXPlugins\PhotoBlock;

if ( ! defined( 'ABSPATH' ) ) {
	die();
}

/**
 * Provides native WordPress plugin updates from GitHub releases.
 */
class GitHub_Updater {

	/**
	 * Trusted Update URI.
	 *
	 * @var string
	 */
	const UPDATE_URI = 'https://github.com/ronalfy/photo-block';

	/**
	 * GitHub latest-release API endpoint.
	 *
	 * @var string
	 */
	const API_URL = 'https://api.github.com/repos/ronalfy/photo-block/releases/latest';

	/**
	 * GitHub API base for this repository.
	 *
	 * @var string
	 */
	const API_BASE = 'https://api.github.com/repos/ronalfy/photo-block';

	/**
	 * Expected plugin basename.
	 *
	 * @var string
	 */
	const PLUGIN_FILE = 'photo-block/photo-block.php';

	/**
	 * Expected plugin slug.
	 *
	 * @var string
	 */
	const PLUGIN_SLUG = 'photo-block';

	/**
	 * Expected release asset filename.
	 *
	 * @var string
	 */
	const ASSET_NAME = 'photo-block.zip';

	/**
	 * Successful release transient key.
	 *
	 * @var string
	 */
	const CACHE_KEY = 'photo_block_github_release';

	/**
	 * Failed release transient key.
	 *
	 * @var string
	 */
	const ERROR_CACHE_KEY = 'photo_block_github_release_error';

	/**
	 * Successful cache lifetime in seconds.
	 *
	 * @var int
	 */
	const SUCCESS_TTL = 43200;

	/**
	 * Failed cache lifetime in seconds.
	 *
	 * @var int
	 */
	const FAILURE_TTL = 900;

	/**
	 * Maximum rate-limit cache lifetime in seconds.
	 *
	 * @var int
	 */
	const MAX_RATE_LIMIT_TTL = 43200;

	/**
	 * HTTP request timeout in seconds.
	 *
	 * @var int
	 */
	const REQUEST_TIMEOUT = 10;

	/**
	 * Package download timeout in seconds.
	 *
	 * @var int
	 */
	const DOWNLOAD_TIMEOUT = 300;

	/**
	 * Whether Photo Block is downloading a release package.
	 *
	 * @var bool
	 */
	private static $enforce_download_hosts = false;

	/**
	 * Register updater hooks.
	 *
	 * @since 2.0.0
	 *
	 * @return void
	 */
	public static function run() {
		add_filter( 'update_plugins_github.com', array( static::class, 'filter_update' ), 100, 4 );
		add_filter( 'plugins_api', array( static::class, 'filter_plugin_info' ), 100, 3 );
		add_filter( 'upgrader_pre_download', array( static::class, 'filter_pre_download' ), 10, 4 );
		add_filter( 'pre_http_request', array( static::class, 'restrict_download_request' ), 10, 3 );
		add_action( 'requests-requests.before_redirect', array( static::class, 'restrict_download_redirect' ), 10, 1 );
		add_action( 'load-update-core.php', array( static::class, 'maybe_clear_cache_on_force_check' ), 1 );
		add_action( 'delete_site_transient_update_plugins', array( static::class, 'clear_cache' ) );
	}

	/**
	 * Filter the GitHub-hosted plugin update response.
	 *
	 * Photo Block always owns the response for its plugin file so an earlier
	 * callback cannot substitute a different package URL.
	 *
	 * @since 2.0.0
	 *
	 * @param array|false $update      The plugin update data. Default false.
	 * @param array       $plugin_data Plugin headers.
	 * @param string      $plugin_file Plugin filename.
	 * @param string[]    $locales     Installed locales. Unused.
	 * @return array|false Update metadata, the original response, or false.
	 */
	public static function filter_update( $update, $plugin_data, $plugin_file, $locales ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Required by the update_plugins_{$hostname} signature.
		if ( self::PLUGIN_FILE !== $plugin_file ) {
			return $update;
		}

		$update_uri = isset( $plugin_data['UpdateURI'] ) ? (string) $plugin_data['UpdateURI'] : '';
		if ( self::UPDATE_URI !== $update_uri ) {
			return false;
		}

		$release = self::get_release();
		if ( false === $release ) {
			return false;
		}

		return self::build_update_payload( $release );
	}

	/**
	 * Provide plugin information for the View Details dialog.
	 *
	 * @since 2.0.0
	 *
	 * @param false|object|array $result The result object or array. Default false.
	 * @param string             $action The type of information being requested.
	 * @param object             $args   Plugin API arguments.
	 * @return false|object|\WP_Error Plugin information, an error, or the original result.
	 */
	public static function filter_plugin_info( $result, $action, $args ) {
		if ( 'plugin_information' !== $action ) {
			return $result;
		}

		$slug = '';
		if ( is_object( $args ) && isset( $args->slug ) ) {
			$slug = (string) $args->slug;
		}

		if ( self::PLUGIN_SLUG !== $slug || ! self::is_photo_block_installed() ) {
			return $result;
		}

		$release = self::get_release();
		if ( false === $release ) {
			return new \WP_Error(
				'photo_block_plugin_info_unavailable',
				__( 'Photo Block could not retrieve plugin information from GitHub.', 'photo-block' )
			);
		}

		return self::build_plugin_info( $release );
	}

	/**
	 * Revalidate and verify a Photo Block package before WordPress installs it.
	 *
	 * @since 2.0.0
	 *
	 * @param false|string|\WP_Error $reply      Short-circuit value from earlier filters.
	 * @param string                 $package    Package URL or local path.
	 * @param object                 $upgrader   Upgrader instance.
	 * @param array                  $hook_extra Extra upgrade arguments.
	 * @return false|string|\WP_Error Local package path, an error, or the original reply.
	 */
	public static function filter_pre_download( $reply, $package, $upgrader, $hook_extra ) {
		if ( ! self::is_photo_block_upgrade( $package, $hook_extra ) ) {
			return $reply;
		}

		if ( is_wp_error( $reply ) ) {
			return $reply;
		}

		$tag = self::get_package_tag( $package );
		if ( false === $tag ) {
			return new \WP_Error(
				'photo_block_untrusted_package',
				__( 'Photo Block refused an unexpected update package URL.', 'photo-block' )
			);
		}

		$release = self::get_release_for_tag( $tag );
		if ( false === $release ) {
			return new \WP_Error(
				'photo_block_update_unavailable',
				__( 'Photo Block could not revalidate the GitHub release before downloading.', 'photo-block' )
			);
		}

		$expected = self::build_package_url( $release['tag'] );
		if ( false === $expected || $package !== $expected || ! self::is_valid_package_url( $package, $release['tag'] ) ) {
			return new \WP_Error(
				'photo_block_untrusted_package',
				__( 'Photo Block refused an unexpected update package URL.', 'photo-block' )
			);
		}

		$file = self::resolve_download_file( $reply, $expected, $upgrader );
		if ( is_wp_error( $file ) ) {
			return $file;
		}

		if ( ! is_string( $file ) || ! self::package_matches_digest( $file, $release['sha256'] ) ) {
			if ( is_string( $file ) && file_exists( $file ) ) {
				wp_delete_file( $file );
			}

			return new \WP_Error(
				'photo_block_package_hash_mismatch',
				__( 'Photo Block refused an update package that did not match the GitHub SHA-256 digest.', 'photo-block' )
			);
		}

		return $file;
	}

	/**
	 * Block Photo Block package downloads that leave the GitHub allowlist.
	 *
	 * This checks the first request URL. Redirect destinations are checked
	 * separately because WordPress follows them inside the HTTP library.
	 *
	 * @since 2.0.0
	 *
	 * @param false|array|\WP_Error $preempt Whether to preempt the request.
	 * @param array                 $args    Request arguments.
	 * @param string                $url     Request URL.
	 * @return false|array|\WP_Error Original value, or an error for a disallowed host.
	 */
	public static function restrict_download_request( $preempt, $args, $url ) { // phpcs:ignore Generic.CodeAnalysis.UnusedFunctionParameter.FoundAfterLastUsed -- Required by the pre_http_request signature.
		if ( ! self::$enforce_download_hosts ) {
			return $preempt;
		}

		if ( is_wp_error( $preempt ) ) {
			return $preempt;
		}

		if ( self::is_allowed_download_request_url( $url ) ) {
			return $preempt;
		}

		return new \WP_Error(
			'photo_block_disallowed_download_host',
			__( 'Photo Block refused an update download from an unexpected host.', 'photo-block' )
		);
	}

	/**
	 * Block Photo Block package download redirects that leave the GitHub allowlist.
	 *
	 * @since 2.0.0
	 *
	 * @throws \WpOrg\Requests\Exception When the Requests exception class is available.
	 * @throws \RuntimeException         When the Requests exception class is unavailable.
	 *
	 * @param string $location Redirect URL.
	 * @return void
	 */
	public static function restrict_download_redirect( $location ) {
		if ( ! self::$enforce_download_hosts ) {
			return;
		}

		if ( is_string( $location ) && self::is_allowed_download_request_url( $location ) ) {
			return;
		}

		$message = __( 'Photo Block refused an update download from an unexpected host.', 'photo-block' );

		if ( class_exists( '\WpOrg\Requests\Exception' ) ) {
			throw new \WpOrg\Requests\Exception( $message, 'photo_block_disallowed_download_host' ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- Exception message is not rendered as HTML.
		}

		throw new \RuntimeException( $message ); // phpcs:ignore WordPress.Security.EscapeOutput.ExceptionNotEscaped -- Exception message is not rendered as HTML.
	}

	/**
	 * Clear cached release data during a forced update check.
	 *
	 * @since 2.0.0
	 *
	 * @return void
	 */
	public static function maybe_clear_cache_on_force_check() {
		if ( ! current_user_can( 'update_plugins' ) ) {
			return;
		}

		$force_check = isset( $_GET['force-check'] ) ? sanitize_text_field( wp_unslash( $_GET['force-check'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Core update screen query argument.
		if ( '1' !== $force_check ) {
			return;
		}

		self::clear_cache();
	}

	/**
	 * Delete Photo Block GitHub release transients.
	 *
	 * @since 2.0.0
	 *
	 * @return void
	 */
	public static function clear_cache() {
		delete_site_transient( self::CACHE_KEY );
		delete_site_transient( self::ERROR_CACHE_KEY );
	}

	/**
	 * Retrieve validated release metadata, using the cache when available.
	 *
	 * @since 2.0.0
	 *
	 * @return array|false Normalized release data, or false on failure.
	 */
	public static function get_release() {
		$cached = get_site_transient( self::CACHE_KEY );
		if ( is_array( $cached ) && self::is_normalized_release( $cached ) ) {
			return $cached;
		}

		$error_cached = get_site_transient( self::ERROR_CACHE_KEY );
		if ( false !== $error_cached ) {
			return false;
		}

		$release = self::request_latest_release();
		if ( false === $release ) {
			return false;
		}

		set_site_transient( self::CACHE_KEY, $release, self::SUCCESS_TTL );
		delete_site_transient( self::ERROR_CACHE_KEY );

		return $release;
	}

	/**
	 * Request and validate the latest GitHub release.
	 *
	 * @since 2.0.0
	 *
	 * @return array|false Normalized release data, or false on failure.
	 */
	public static function request_latest_release() {
		$release = self::request_release( self::API_URL, true );
		if ( false === $release ) {
			return false;
		}

		return $release;
	}

	/**
	 * Retrieve a published release for a specific tag.
	 *
	 * The latest-release cache is reused only when it already describes this tag.
	 * Tag lookups never replace that cache.
	 *
	 * @since 2.0.0
	 *
	 * @param string $tag Release tag name.
	 * @return array|false Normalized release data, or false on failure.
	 */
	public static function get_release_for_tag( $tag ) {
		if ( ! is_string( $tag ) || false === self::normalize_version( $tag ) ) {
			return false;
		}

		$cached = get_site_transient( self::CACHE_KEY );
		if ( is_array( $cached ) && self::is_normalized_release( $cached ) && $tag === $cached['tag'] ) {
			return $cached;
		}

		return self::request_release( self::API_BASE . '/releases/tags/' . rawurlencode( $tag ), false );
	}

	/**
	 * Extract the release tag from a Photo Block package URL.
	 *
	 * @since 2.0.0
	 *
	 * @param string $url Package URL.
	 * @return string|false Release tag, or false if the URL is not trusted.
	 */
	public static function get_package_tag( $url ) {
		if ( ! is_string( $url ) || '' === $url ) {
			return false;
		}

		$parts = wp_parse_url( $url );
		if ( ! is_array( $parts ) || empty( $parts['path'] ) ) {
			return false;
		}

		if ( ! preg_match( '#^/ronalfy/photo-block/releases/download/([^/]+)/' . preg_quote( self::ASSET_NAME, '#' ) . '$#', $parts['path'], $matches ) ) {
			return false;
		}

		$tag = $matches[1];
		if ( ! self::is_valid_package_url( $url, $tag ) ) {
			return false;
		}

		return $tag;
	}

	/**
	 * Request and validate a GitHub release.
	 *
	 * @since 2.0.0
	 *
	 * @param string $url          Release API URL.
	 * @param bool   $cache_errors Whether failures should be cached for latest-release lookups.
	 * @return array|false Normalized release data, or false on failure.
	 */
	private static function request_release( $url, $cache_errors ) {
		$response = self::request_github( $url, 'application/vnd.github+json' );
		if ( is_wp_error( $response ) ) {
			if ( $cache_errors ) {
				self::cache_failure( self::FAILURE_TTL );
			}
			return false;
		}

		$status_code = (int) wp_remote_retrieve_response_code( $response );
		if ( 403 === $status_code || 429 === $status_code ) {
			if ( $cache_errors ) {
				self::cache_failure( self::get_rate_limit_ttl( $response ) );
			}
			return false;
		}

		if ( 200 !== $status_code ) {
			if ( $cache_errors ) {
				self::cache_failure( self::FAILURE_TTL );
			}
			return false;
		}

		$body = wp_remote_retrieve_body( $response );
		$data = json_decode( $body, true );
		if ( ! is_array( $data ) ) {
			if ( $cache_errors ) {
				self::cache_failure( self::FAILURE_TTL );
			}
			return false;
		}

		$release = self::normalize_release( $data );
		if ( false === $release ) {
			if ( $cache_errors ) {
				self::cache_failure( self::FAILURE_TTL );
			}
			return false;
		}

		return $release;
	}

	/**
	 * Perform a GitHub API GET request.
	 *
	 * @since 2.0.0
	 *
	 * @param string $url    Request URL.
	 * @param string $accept Accept header value.
	 * @return array|\WP_Error HTTP response, or an error.
	 */
	private static function request_github( $url, $accept ) {
		return wp_safe_remote_get(
			$url,
			array(
				'timeout'             => self::REQUEST_TIMEOUT,
				'limit_response_size' => MB_IN_BYTES,
				'headers'             => array(
					'Accept'               => $accept,
					'X-GitHub-Api-Version' => '2022-11-28',
					'User-Agent'           => 'PhotoBlock/' . DLX_PHOTO_BLOCK_VERSION,
				),
			)
		);
	}

	/**
	 * Validate and normalize a GitHub release payload.
	 *
	 * @since 2.0.0
	 *
	 * @param array $data Decoded GitHub release response.
	 * @return array|false Normalized release data, or false if invalid.
	 */
	public static function normalize_release( $data ) {
		if ( ! is_array( $data ) ) {
			return false;
		}

		if ( ! isset( $data['draft'], $data['prerelease'], $data['tag_name'], $data['assets'] ) ) {
			return false;
		}

		if ( true === $data['draft'] || true === $data['prerelease'] ) {
			return false;
		}

		if ( ! is_string( $data['tag_name'] ) || ! is_array( $data['assets'] ) ) {
			return false;
		}

		$version = self::normalize_version( $data['tag_name'] );
		if ( false === $version ) {
			return false;
		}

		$asset = self::find_package_asset( $data['assets'], $data['tag_name'] );
		if ( false === $asset ) {
			return false;
		}

		$html_url      = self::get_release_url( $data, $data['tag_name'] );
		$body          = isset( $data['body'] ) && is_string( $data['body'] ) ? $data['body'] : '';
		$published_at  = isset( $data['published_at'] ) && is_string( $data['published_at'] ) ? sanitize_text_field( $data['published_at'] ) : '';
		$compatibility = self::parse_release_compatibility( $body );

		return array(
			'version'      => $version,
			'tag'          => $data['tag_name'],
			'html_url'     => $html_url,
			'package'      => $asset['package'],
			'sha256'       => $asset['sha256'],
			'changelog'    => self::sanitize_changelog( self::strip_release_compatibility_block( $body ) ),
			'published_at' => $published_at,
			'requires'     => $compatibility['requires'],
			'requires_php' => $compatibility['requires_php'],
			'tested'       => $compatibility['tested'],
		);
	}

	/**
	 * Normalize a release tag into a comparable version string.
	 *
	 * @since 2.0.0
	 *
	 * @param string $tag Release tag name.
	 * @return string|false Normalized version, or false if invalid.
	 */
	public static function normalize_version( $tag ) {
		if ( ! is_string( $tag ) ) {
			return false;
		}

		$version = trim( $tag );
		if ( '' === $version ) {
			return false;
		}

		if ( 'v' === strtolower( substr( $version, 0, 1 ) ) ) {
			$version = substr( $version, 1 );
		}

		if ( ! preg_match( '/^\d+\.\d+(\.\d+){0,2}$/', $version ) ) {
			return false;
		}

		return $version;
	}

	/**
	 * Build the expected GitHub package URL for a release tag.
	 *
	 * @since 2.0.0
	 *
	 * @param string $tag Release tag name.
	 * @return string|false Package URL, or false if the tag is invalid.
	 */
	public static function build_package_url( $tag ) {
		if ( ! is_string( $tag ) ) {
			return false;
		}

		$tag = trim( $tag );
		if ( false === self::normalize_version( $tag ) ) {
			return false;
		}

		return 'https://github.com/ronalfy/photo-block/releases/download/' . $tag . '/' . self::ASSET_NAME;
	}

	/**
	 * Determine whether a package URL is the expected GitHub release asset.
	 *
	 * @since 2.0.0
	 *
	 * @param string $url Package URL.
	 * @param string $tag Release tag name.
	 * @return bool True when the URL is valid.
	 */
	public static function is_valid_package_url( $url, $tag ) {
		$expected = self::build_package_url( $tag );
		if ( false === $expected || ! is_string( $url ) || '' === $url ) {
			return false;
		}

		$parts = wp_parse_url( $url );
		if ( ! is_array( $parts ) ) {
			return false;
		}

		if ( empty( $parts['scheme'] ) || 'https' !== strtolower( $parts['scheme'] ) ) {
			return false;
		}

		if ( empty( $parts['host'] ) || 'github.com' !== strtolower( $parts['host'] ) ) {
			return false;
		}

		if ( isset( $parts['user'] ) || isset( $parts['pass'] ) || isset( $parts['port'] ) || isset( $parts['query'] ) || isset( $parts['fragment'] ) ) {
			return false;
		}

		return $expected === $url;
	}

	/**
	 * Determine whether a download or redirect URL is on the GitHub allowlist.
	 *
	 * @since 2.0.0
	 *
	 * @param string $url Request URL.
	 * @return bool True when the URL is allowed.
	 */
	public static function is_allowed_download_request_url( $url ) {
		if ( ! is_string( $url ) || '' === $url ) {
			return false;
		}

		$parts = wp_parse_url( $url );
		if ( ! is_array( $parts ) ) {
			return false;
		}

		if ( empty( $parts['scheme'] ) || 'https' !== strtolower( $parts['scheme'] ) ) {
			return false;
		}

		if ( isset( $parts['user'] ) || isset( $parts['pass'] ) || isset( $parts['fragment'] ) ) {
			return false;
		}

		if ( isset( $parts['port'] ) && 443 !== (int) $parts['port'] ) {
			return false;
		}

		$host = isset( $parts['host'] ) ? strtolower( $parts['host'] ) : '';
		if ( 'github.com' === $host ) {
			if ( isset( $parts['query'] ) ) {
				return false;
			}

			$path = isset( $parts['path'] ) ? $parts['path'] : '';
			if ( ! preg_match( '#^/ronalfy/photo-block/releases/download/([^/]+)/' . preg_quote( self::ASSET_NAME, '#' ) . '$#', $path, $matches ) ) {
				return false;
			}

			return false !== self::normalize_version( $matches[1] );
		}

		$cdn_hosts = array(
			'objects.githubusercontent.com',
			'release-assets.githubusercontent.com',
		);

		return in_array( $host, $cdn_hosts, true );
	}

	/**
	 * Normalize a GitHub asset digest into a SHA-256 hex string.
	 *
	 * @since 2.0.0
	 *
	 * @param mixed $digest GitHub asset digest.
	 * @return string|false Lowercase SHA-256 hash, or false if invalid.
	 */
	public static function normalize_digest( $digest ) {
		if ( ! is_string( $digest ) ) {
			return false;
		}

		if ( ! preg_match( '/^sha256:([A-Fa-f0-9]{64})$/', trim( $digest ), $matches ) ) {
			return false;
		}

		return strtolower( $matches[1] );
	}

	/**
	 * Confirm a downloaded package matches the expected SHA-256 digest.
	 *
	 * @since 2.0.0
	 *
	 * @param string $file   Local package path.
	 * @param string $sha256 Expected SHA-256 hex digest.
	 * @return bool True when the file matches.
	 */
	public static function package_matches_digest( $file, $sha256 ) {
		if ( ! is_string( $file ) || ! is_readable( $file ) || ! is_string( $sha256 ) ) {
			return false;
		}

		if ( ! preg_match( '/^[a-f0-9]{64}$/', $sha256 ) ) {
			return false;
		}

		$actual = hash_file( 'sha256', $file );
		if ( ! is_string( $actual ) ) {
			return false;
		}

		return hash_equals( $sha256, strtolower( $actual ) );
	}

	/**
	 * Convert GitHub release notes into sanitized plain text.
	 *
	 * @since 2.0.0
	 *
	 * @param string $body Raw release notes.
	 * @return string Sanitized plain-text changelog.
	 */
	public static function sanitize_changelog( $body ) {
		if ( ! is_string( $body ) ) {
			return '';
		}

		$text = wp_strip_all_tags( $body );
		$text = html_entity_decode( $text, ENT_QUOTES, 'UTF-8' );
		$text = wp_strip_all_tags( $text );
		$text = preg_replace( "/\r\n|\r/", "\n", $text );
		$text = is_string( $text ) ? trim( $text ) : '';

		return sanitize_textarea_field( $text );
	}

	/**
	 * Parse optional compatibility metadata from a GitHub release body.
	 *
	 * Values are used only when a complete, strictly validated block is present.
	 * Installed-plugin requirements are never substituted for the target release.
	 *
	 * @since 2.0.0
	 *
	 * @param string $body Raw release notes.
	 * @return array Compatibility fields. Empty strings when metadata is absent or invalid.
	 */
	public static function parse_release_compatibility( $body ) {
		$empty = array(
			'requires'     => '',
			'requires_php' => '',
			'tested'       => '',
		);

		if ( ! is_string( $body ) || '' === $body ) {
			return $empty;
		}

		if ( ! preg_match( '/<!--\s*photo-block-compatibility\s*(\{.*?\})\s*-->/s', $body, $matches ) ) {
			return $empty;
		}

		$data = json_decode( $matches[1], true );
		if ( ! is_array( $data ) ) {
			return $empty;
		}

		$requires     = isset( $data['requires'] ) ? self::normalize_requirement_version( $data['requires'] ) : false;
		$requires_php = isset( $data['requires_php'] ) ? self::normalize_requirement_version( $data['requires_php'] ) : false;
		$tested       = isset( $data['tested'] ) ? self::normalize_requirement_version( $data['tested'] ) : false;

		if ( false === $requires || false === $requires_php || false === $tested ) {
			return $empty;
		}

		return array(
			'requires'     => $requires,
			'requires_php' => $requires_php,
			'tested'       => $tested,
		);
	}

	/**
	 * Remove the optional compatibility metadata block from release notes.
	 *
	 * @since 2.0.0
	 *
	 * @param string $body Raw release notes.
	 * @return string Release notes without the metadata block.
	 */
	private static function strip_release_compatibility_block( $body ) {
		if ( ! is_string( $body ) || '' === $body ) {
			return '';
		}

		$stripped = preg_replace( '/<!--\s*photo-block-compatibility\s*\{.*?\}\s*-->/s', '', $body );

		return is_string( $stripped ) ? $stripped : $body;
	}

	/**
	 * Normalize a WordPress or PHP requirement version.
	 *
	 * @since 2.0.0
	 *
	 * @param mixed $version Version string.
	 * @return string|false Normalized version, or false if invalid.
	 */
	private static function normalize_requirement_version( $version ) {
		if ( ! is_string( $version ) ) {
			return false;
		}

		$version = trim( $version );
		if ( ! preg_match( '/^\d+\.\d+(\.\d+){0,2}$/', $version ) ) {
			return false;
		}

		return $version;
	}

	/**
	 * Get locally verified compatibility metadata.
	 *
	 * @since 2.0.0
	 *
	 * @return array Compatibility fields.
	 */
	public static function get_compatibility_data() {
		if ( ! function_exists( 'get_plugin_data' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$plugin_data = get_plugin_data( DLX_PHOTO_BLOCK_FILE, false, false );
		$tested      = self::get_tested_version();

		return array(
			'requires'     => isset( $plugin_data['RequiresWP'] ) ? (string) $plugin_data['RequiresWP'] : '',
			'tested'       => $tested,
			'requires_php' => isset( $plugin_data['RequiresPHP'] ) ? (string) $plugin_data['RequiresPHP'] : '',
		);
	}

	/**
	 * Build the native plugin update payload.
	 *
	 * @since 2.0.0
	 *
	 * @param array $release Normalized release data.
	 * @return array Update payload.
	 */
	private static function build_update_payload( $release ) {
		$payload = array(
			'id'           => self::UPDATE_URI,
			'slug'         => self::PLUGIN_SLUG,
			'plugin'       => self::PLUGIN_FILE,
			'version'      => $release['version'],
			'url'          => $release['html_url'],
			'package'      => $release['package'],
			'tested'       => isset( $release['tested'] ) ? (string) $release['tested'] : '',
			'requires'     => isset( $release['requires'] ) ? (string) $release['requires'] : '',
			'requires_php' => isset( $release['requires_php'] ) ? (string) $release['requires_php'] : '',
		);

		$icons = self::get_update_icons();
		if ( ! empty( $icons ) ) {
			$payload['icons'] = $icons;
		}

		return $payload;
	}

	/**
	 * Get the local plugin icon URLs for the Updates screen.
	 *
	 * @since 2.0.0
	 *
	 * @return array Icon URLs keyed by WordPress size, or an empty array.
	 */
	private static function get_update_icons() {
		$icon_path = Functions::get_plugin_dir( '/assets/shutter.png' );
		if ( ! is_readable( $icon_path ) ) {
			return array();
		}

		$scheme   = wp_parse_url( home_url(), PHP_URL_SCHEME );
		$icon_url = set_url_scheme( Functions::get_plugin_url( 'assets/shutter.png' ), $scheme ? $scheme : null );
		$icon_url = esc_url_raw( $icon_url );
		if ( '' === $icon_url ) {
			return array();
		}

		return array(
			'1x'      => $icon_url,
			'2x'      => $icon_url,
			'default' => $icon_url,
		);
	}

	/**
	 * Build the plugin information object for the details dialog.
	 *
	 * @since 2.0.0
	 *
	 * @param array $release Normalized release data.
	 * @return object Plugin information.
	 */
	private static function build_plugin_info( $release ) {
		if ( ! function_exists( 'get_plugin_data' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$plugin_data = get_plugin_data( DLX_PHOTO_BLOCK_FILE, false, false );
		$author_name = isset( $plugin_data['Author'] ) ? $plugin_data['Author'] : 'Ronald Huereca';
		$author_url  = isset( $plugin_data['AuthorURI'] ) ? $plugin_data['AuthorURI'] : Functions::get_plugin_uri();
		$description = isset( $plugin_data['Description'] ) ? $plugin_data['Description'] : '';
		$changelog   = '' !== $release['changelog'] ? $release['changelog'] : __( 'No changelog is available for this release.', 'photo-block' );

		$info                = new \stdClass();
		$info->name          = isset( $plugin_data['Name'] ) ? $plugin_data['Name'] : 'Photo Block';
		$info->slug          = esc_attr( self::PLUGIN_SLUG );
		$info->version       = esc_html( $release['version'] );
		$info->author        = sprintf(
			'<a href="%s">%s</a>',
			esc_url( $author_url ),
			esc_html( $author_name )
		);
		$info->homepage      = esc_url( Functions::get_plugin_uri() );
		$info->download_link = esc_url( $release['package'] );
		$info->requires      = esc_html( isset( $release['requires'] ) ? (string) $release['requires'] : '' );
		$info->tested        = esc_html( isset( $release['tested'] ) ? (string) $release['tested'] : '' );
		$info->requires_php  = esc_html( isset( $release['requires_php'] ) ? (string) $release['requires_php'] : '' );
		$info->last_updated  = esc_html( $release['published_at'] );
		$info->external      = true;
		$info->sections      = array(
			'description' => '<p>' . esc_html( $description ) . '</p>',
			'changelog'   => '<p>' . nl2br( esc_html( $changelog ), false ) . '</p>',
			'other_notes' => '<p>' . esc_html__( 'Updates are published on GitHub Releases.', 'photo-block' ) . ' <a href="' . esc_url( $release['html_url'] ) . '">' . esc_html__( 'View this release on GitHub', 'photo-block' ) . '</a></p>',
		);

		return $info;
	}

	/**
	 * Locate the uploaded photo-block.zip asset and construct its package URL.
	 *
	 * @since 2.0.0
	 *
	 * @param array  $assets Release assets.
	 * @param string $tag    Release tag name.
	 * @return array|false Package URL and SHA-256 digest, or false.
	 */
	private static function find_package_asset( $assets, $tag ) {
		$expected = self::build_package_url( $tag );
		if ( false === $expected ) {
			return false;
		}

		foreach ( $assets as $asset ) {
			if ( ! is_array( $asset ) ) {
				continue;
			}

			$name   = isset( $asset['name'] ) ? (string) $asset['name'] : '';
			$state  = isset( $asset['state'] ) ? (string) $asset['state'] : '';
			$url    = isset( $asset['browser_download_url'] ) ? (string) $asset['browser_download_url'] : '';
			$sha256 = isset( $asset['digest'] ) ? self::normalize_digest( $asset['digest'] ) : false;

			if ( self::ASSET_NAME !== $name || 'uploaded' !== $state ) {
				continue;
			}

			if ( ! self::is_valid_package_url( $url, $tag ) || false === $sha256 ) {
				continue;
			}

			return array(
				'package' => $expected,
				'sha256'  => $sha256,
			);
		}

		return false;
	}

	/**
	 * Resolve a trusted release details URL.
	 *
	 * @since 2.0.0
	 *
	 * @param array  $data GitHub release data.
	 * @param string $tag  Release tag name.
	 * @return string Release URL.
	 */
	private static function get_release_url( $data, $tag ) {
		$fallback = self::UPDATE_URI . '/releases/tag/' . rawurlencode( $tag );

		if ( empty( $data['html_url'] ) || ! is_string( $data['html_url'] ) ) {
			return esc_url( $fallback );
		}

		$parts = wp_parse_url( $data['html_url'] );
		if ( ! is_array( $parts ) ) {
			return esc_url( $fallback );
		}

		if ( empty( $parts['scheme'] ) || 'https' !== strtolower( $parts['scheme'] ) ) {
			return esc_url( $fallback );
		}

		if ( empty( $parts['host'] ) || 'github.com' !== strtolower( $parts['host'] ) ) {
			return esc_url( $fallback );
		}

		if ( isset( $parts['user'] ) || isset( $parts['pass'] ) || isset( $parts['port'] ) || isset( $parts['query'] ) || isset( $parts['fragment'] ) ) {
			return esc_url( $fallback );
		}

		$path = isset( $parts['path'] ) ? $parts['path'] : '';
		if ( 0 !== strpos( $path, '/ronalfy/photo-block/releases/' ) ) {
			return esc_url( $fallback );
		}

		return esc_url( $data['html_url'] );
	}

	/**
	 * Confirm Photo Block is installed with the expected Update URI.
	 *
	 * @since 2.0.0
	 *
	 * @return bool True when the installed plugin matches.
	 */
	private static function is_photo_block_installed() {
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$plugins = get_plugins();
		if ( ! isset( $plugins[ self::PLUGIN_FILE ] ) ) {
			return false;
		}

		$update_uri = isset( $plugins[ self::PLUGIN_FILE ]['UpdateURI'] ) ? (string) $plugins[ self::PLUGIN_FILE ]['UpdateURI'] : '';

		return self::UPDATE_URI === $update_uri;
	}

	/**
	 * Confirm cached data still matches the normalized release shape.
	 *
	 * @since 2.0.0
	 *
	 * @param array $release Cached release data.
	 * @return bool True when the cache entry is usable.
	 */
	private static function is_normalized_release( $release ) {
		$required = array( 'version', 'tag', 'html_url', 'package', 'sha256', 'changelog', 'published_at', 'requires', 'requires_php', 'tested' );
		foreach ( $required as $key ) {
			if ( ! isset( $release[ $key ] ) || ! is_string( $release[ $key ] ) ) {
				return false;
			}
		}

		if ( false === self::normalize_version( $release['version'] ) ) {
			return false;
		}

		if ( ! preg_match( '/^[a-f0-9]{64}$/', $release['sha256'] ) ) {
			return false;
		}

		foreach ( array( 'requires', 'requires_php', 'tested' ) as $key ) {
			if ( '' !== $release[ $key ] && false === self::normalize_requirement_version( $release[ $key ] ) ) {
				return false;
			}
		}

		return self::is_valid_package_url( $release['package'], $release['tag'] );
	}

	/**
	 * Determine whether an upgrade is installing Photo Block.
	 *
	 * @since 2.0.0
	 *
	 * @param string $package    Package URL or path.
	 * @param array  $hook_extra Extra upgrade arguments.
	 * @return bool True when the upgrade is for Photo Block.
	 */
	private static function is_photo_block_upgrade( $package, $hook_extra ) {
		if ( is_array( $hook_extra ) && isset( $hook_extra['plugin'] ) && self::PLUGIN_FILE === $hook_extra['plugin'] ) {
			return true;
		}

		if ( ! is_string( $package ) ) {
			return false;
		}

		return false !== strpos( $package, 'https://github.com/ronalfy/photo-block/releases/download/' )
			&& false !== strpos( $package, '/' . self::ASSET_NAME );
	}

	/**
	 * Use an existing local package or download the expected GitHub asset.
	 *
	 * @since 2.0.0
	 *
	 * @param false|string $reply    Short-circuit value from earlier filters.
	 * @param string       $expected Expected package URL.
	 * @param object       $upgrader Upgrader instance.
	 * @return string|\WP_Error Local package path, or an error.
	 */
	private static function resolve_download_file( $reply, $expected, $upgrader ) {
		if ( is_string( $reply ) && '' !== $reply && ! preg_match( '!^(http|https|ftp)://!i', $reply ) && file_exists( $reply ) ) {
			return $reply;
		}

		if ( is_object( $upgrader ) && isset( $upgrader->skin ) && is_object( $upgrader->skin ) && method_exists( $upgrader->skin, 'feedback' ) ) {
			$upgrader->skin->feedback( 'downloading_package', $expected );
		}

		if ( ! function_exists( 'download_url' ) ) {
			require_once ABSPATH . 'wp-admin/includes/file.php';
		}

		self::$enforce_download_hosts = true;
		try {
			return download_url( $expected, self::DOWNLOAD_TIMEOUT );
		} finally {
			self::$enforce_download_hosts = false;
		}
	}

	/**
	 * Cache a failed lookup.
	 *
	 * @since 2.0.0
	 *
	 * @param int $ttl Cache lifetime in seconds.
	 * @return void
	 */
	private static function cache_failure( $ttl ) {
		$ttl = (int) $ttl;
		if ( $ttl < self::FAILURE_TTL ) {
			$ttl = self::FAILURE_TTL;
		}
		if ( $ttl > self::MAX_RATE_LIMIT_TTL ) {
			$ttl = self::MAX_RATE_LIMIT_TTL;
		}

		set_site_transient( self::ERROR_CACHE_KEY, 1, $ttl );
	}

	/**
	 * Determine a rate-limit cache lifetime from response headers.
	 *
	 * @since 2.0.0
	 *
	 * @param array $response HTTP response.
	 * @return int Cache lifetime in seconds.
	 */
	private static function get_rate_limit_ttl( $response ) {
		$retry_after = wp_remote_retrieve_header( $response, 'retry-after' );
		if ( is_numeric( $retry_after ) ) {
			return (int) $retry_after;
		}

		$reset = wp_remote_retrieve_header( $response, 'x-ratelimit-reset' );
		if ( is_numeric( $reset ) ) {
			$ttl = (int) $reset - time();
			if ( $ttl > 0 ) {
				return $ttl;
			}
		}

		return self::FAILURE_TTL;
	}

	/**
	 * Read the Tested up to value from readme.txt.
	 *
	 * @since 2.0.0
	 *
	 * @return string Tested WordPress version, or an empty string.
	 */
	private static function get_tested_version() {
		$readme = Functions::get_plugin_dir( '/readme.txt' );
		if ( ! is_readable( $readme ) ) {
			return '';
		}

		$headers = get_file_data(
			$readme,
			array(
				'TestedUpTo' => 'Tested up to',
			)
		);

		if ( empty( $headers['TestedUpTo'] ) ) {
			return '';
		}

		return sanitize_text_field( $headers['TestedUpTo'] );
	}
}

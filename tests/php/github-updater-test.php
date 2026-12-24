<?php
/**
 * GitHub updater tests.
 *
 * Run with:
 * wp eval-file wp-content/plugins/photo-block/tests/php/github-updater-test.php
 *
 * @package PhotoBlock
 */

if ( ! defined( 'ABSPATH' ) ) {
	fwrite( STDERR, "This test file must be loaded through WP-CLI.\n" );
	exit( 1 );
}

if ( ! class_exists( '\DLXPlugins\PhotoBlock\GitHub_Updater' ) ) {
	fwrite( STDERR, "Photo Block GitHub_Updater is not loaded. Activate the plugin and retry.\n" );
	exit( 1 );
}

if ( ! function_exists( 'wp_tempnam' ) ) {
	require_once ABSPATH . 'wp-admin/includes/file.php';
}

/**
 * Minimal test harness for the GitHub updater.
 */
class Photo_Block_GitHub_Updater_Test {

	/**
	 * Number of failed assertions.
	 *
	 * @var int
	 */
	private $failures = 0;

	/**
	 * Number of passed assertions.
	 *
	 * @var int
	 */
	private $passes = 0;

	/**
	 * Mocked HTTP status code.
	 *
	 * @var int
	 */
	private $status_code = 200;

	/**
	 * Mocked HTTP body.
	 *
	 * @var string
	 */
	private $body = '';

	/**
	 * Mocked HTTP headers.
	 *
	 * @var array
	 */
	private $headers = array();

	/**
	 * Whether the next request should time out.
	 *
	 * @var bool
	 */
	private $timeout = false;

	/**
	 * Number of mocked GitHub API requests.
	 *
	 * @var int
	 */
	private $request_count = 0;

	/**
	 * Mocked release payloads keyed by tag.
	 *
	 * @var array
	 */
	private $tag_releases = array();

	/**
	 * Run the test suite.
	 *
	 * @return int Exit code.
	 */
	public function run() {
		add_filter( 'pre_http_request', array( $this, 'mock_http_request' ), 10, 3 );

		$this->test_newer_stable_release();
		$this->test_matching_release();
		$this->test_installed_version_newer_than_latest();
		$this->test_leading_v_tag();
		$this->test_invalid_version();
		$this->test_draft_release();
		$this->test_prerelease();
		$this->test_successful_response_and_cache();
		$this->test_expired_cache();
		$this->test_forced_check_clears_cache();
		$this->test_release_compatibility_metadata();
		$this->test_rate_limit_403();
		$this->test_rate_limit_429();
		$this->test_http_404();
		$this->test_http_500();
		$this->test_timeout();
		$this->test_invalid_json();
		$this->test_malformed_metadata();
		$this->test_missing_zip_asset();
		$this->test_incorrect_zip_filename();
		$this->test_malicious_download_url();
		$this->test_wrong_repository_url();
		$this->test_http_package_url();
		$this->test_missing_digest();
		$this->test_invalid_digest();
		$this->test_malicious_release_notes();
		$this->test_other_github_plugin_is_ignored();
		$this->test_other_plugin_update_response_is_preserved();
		$this->test_hijacked_photo_block_update_is_replaced();
		$this->test_plugin_information_dialog();
		$this->test_plugin_information_does_not_fall_through();
		$this->test_plugin_information_replaces_earlier_result();
		$this->test_download_rejects_rewritten_package_url();
		$this->test_download_accepts_matching_hash();
		$this->test_download_rejects_hash_mismatch();
		$this->test_download_accepts_previous_published_release();
		$this->test_download_host_allowlist();
		$this->test_download_redirect_allowlist();

		remove_filter( 'pre_http_request', array( $this, 'mock_http_request' ), 10 );
		\DLXPlugins\PhotoBlock\GitHub_Updater::clear_cache();

		printf( "Passed: %d\nFailed: %d\n", $this->passes, $this->failures ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.

		return $this->failures > 0 ? 1 : 0;
	}

	/**
	 * Mock GitHub HTTP requests.
	 *
	 * @param false|array|\WP_Error $preempt Whether to preempt the request.
	 * @param array                 $args    Request arguments.
	 * @param string                $url     Request URL.
	 * @return false|array|\WP_Error Mocked response or the original value.
	 */
	public function mock_http_request( $preempt, $args, $url ) {
		if ( preg_match( '#https://api\.github\.com/repos/ronalfy/photo-block/releases/tags/([^/?]+)#', $url, $matches ) ) {
			$tag = rawurldecode( $matches[1] );
			if ( isset( $this->tag_releases[ $tag ] ) ) {
				return $this->mock_response( $this->tag_releases[ $tag ] );
			}

			return $this->mock_response( '{"message":"Not Found"}', 404 );
		}

		if ( false === strpos( $url, 'https://api.github.com/repos/ronalfy/photo-block/releases/latest' ) ) {
			return $preempt;
		}

		return $this->mock_response( $this->body, $this->status_code );
	}

	/**
	 * Build a mocked HTTP response.
	 *
	 * @param string $body        Response body.
	 * @param int    $status_code Response status code.
	 * @return array|\WP_Error Mocked response.
	 */
	private function mock_response( $body, $status_code = 200 ) {
		++$this->request_count;

		if ( $this->timeout ) {
			return new \WP_Error( 'http_request_failed', 'Connection timed out.' );
		}

		return array(
			'headers'  => $this->headers,
			'body'     => $body,
			'response' => array(
				'code'    => $status_code,
				'message' => 'OK',
			),
			'cookies'  => array(),
			'filename' => null,
		);
	}

	/**
	 * A newer stable release should be offered.
	 *
	 * @return void
	 */
	private function test_newer_stable_release() {
		$this->prime_fixture( 'latest-stable.json' );
		$update = $this->get_update();
		$this->assert_true( is_array( $update ), 'Newer stable release returns update metadata.' );
		$this->assert_same( '2.1', $update['version'], 'Newer stable release version is 2.1.' );
		$this->assert_same( 'https://github.com/ronalfy/photo-block/releases/download/2.1/photo-block.zip', $update['package'], 'Newer stable release uses the uploaded ZIP asset.' );
		$this->assert_same( '', $update['requires'], 'Newer stable release does not advertise installed WordPress requirements.' );
		$this->assert_same( '', $update['requires_php'], 'Newer stable release does not advertise installed PHP requirements.' );
		$this->assert_true( ! empty( $update['icons']['1x'] ), 'Newer stable release includes a plugin icon.' );
		$this->assert_true( false !== strpos( $update['icons']['1x'], '/assets/shutter.png' ), 'Update icon uses the local shutter image.' );
		$this->assert_same( $update['icons']['1x'], $update['icons']['2x'], 'Retina update icon uses the same shutter image.' );
		$this->assert_same( $update['icons']['1x'], $update['icons']['default'], 'Default update icon uses the same shutter image.' );
	}

	/**
	 * A matching release should still return metadata.
	 *
	 * @return void
	 */
	private function test_matching_release() {
		$this->prime_fixture( 'matching.json' );
		$update = $this->get_update();
		$this->assert_true( is_array( $update ), 'Matching release still returns metadata.' );
		$this->assert_same( '2.0.0', $update['version'], 'Matching release version is 2.0.0.' );
	}

	/**
	 * An older remote release should not be treated as a missing response.
	 *
	 * @return void
	 */
	private function test_installed_version_newer_than_latest() {
		$this->prime_fixture( 'older.json' );
		$update = $this->get_update();
		$this->assert_true( is_array( $update ), 'Older remote release still returns metadata for no_update handling.' );
		$this->assert_same( '1.9.0', $update['version'], 'Older remote release reports version 1.9.0.' );
		$this->assert_true( version_compare( $update['version'], DLX_PHOTO_BLOCK_VERSION, '<' ), 'Older remote release is not newer than the installed version.' );
	}

	/**
	 * Leading v tags should normalize.
	 *
	 * @return void
	 */
	private function test_leading_v_tag() {
		$this->prime_fixture( 'v-prefix.json' );
		$update = $this->get_update();
		$this->assert_true( is_array( $update ), 'Leading v tag returns update metadata.' );
		$this->assert_same( '2.1', $update['version'], 'Leading v tag normalizes to 2.1.' );
		$this->assert_same( 'https://github.com/ronalfy/photo-block/releases/download/v2.1/photo-block.zip', $update['package'], 'Leading v tag keeps the original tag in the package URL.' );
	}

	/**
	 * Invalid versions should be rejected.
	 *
	 * @return void
	 */
	private function test_invalid_version() {
		$this->prime_fixture( 'invalid-version.json' );
		$this->assert_false( $this->get_update(), 'Invalid version is rejected.' );
	}

	/**
	 * Draft releases should be rejected.
	 *
	 * @return void
	 */
	private function test_draft_release() {
		$this->prime_fixture( 'draft.json' );
		$this->assert_false( $this->get_update(), 'Draft release is rejected.' );
	}

	/**
	 * Prereleases should be rejected.
	 *
	 * @return void
	 */
	private function test_prerelease() {
		$this->prime_fixture( 'prerelease.json' );
		$this->assert_false( $this->get_update(), 'Prerelease is rejected.' );
	}

	/**
	 * Successful responses should be cached.
	 *
	 * @return void
	 */
	private function test_successful_response_and_cache() {
		$this->prime_fixture( 'latest-stable.json' );
		$first  = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$count  = $this->request_count;
		$second = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();

		$this->assert_true( is_array( $first ), 'Successful API response returns normalized metadata.' );
		$this->assert_same( $count, $this->request_count, 'Cached response does not make a second HTTP request.' );
		$this->assert_same( $first['version'], $second['version'], 'Cached response reuses the normalized version.' );
		$this->assert_same( 'https://github.com/ronalfy/photo-block/releases/download/2.1/photo-block.zip', $first['package'], 'Normalized metadata stores the constructed package URL.' );
		$this->assert_same( 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', $first['sha256'], 'Normalized metadata stores the GitHub SHA-256 digest.' );
	}

	/**
	 * Clearing the cache should force a new lookup.
	 *
	 * @return void
	 */
	private function test_expired_cache() {
		$this->prime_fixture( 'latest-stable.json' );
		\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$count = $this->request_count;
		delete_site_transient( \DLXPlugins\PhotoBlock\GitHub_Updater::CACHE_KEY );
		\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$this->assert_same( $count + 1, $this->request_count, 'Expired cache triggers a new GitHub request.' );
	}

	/**
	 * Forced checks should clear the cache.
	 *
	 * @return void
	 */
	private function test_forced_check_clears_cache() {
		$this->prime_fixture( 'latest-stable.json' );
		\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$count         = $this->request_count;
		$original_get  = $_GET; // phpcs:ignore WordPress.Security.NonceVerification.Recommended,WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Test restores the original query args.
		$original_user = get_current_user_id();
		$admin_id      = $this->get_administrator_id();
		$subscriber_id = $this->get_subscriber_id();

		$this->assert_true(
			false !== has_action( 'load-update-core.php', array( \DLXPlugins\PhotoBlock\GitHub_Updater::class, 'maybe_clear_cache_on_force_check' ) ),
			'Forced update checks are registered on load-update-core.php.'
		);
		$this->assert_true( $admin_id > 0, 'An administrator account is available for forced-check tests.' );

		try {
			wp_set_current_user( $admin_id );
			$_GET['force-check'] = '1';
			\DLXPlugins\PhotoBlock\GitHub_Updater::maybe_clear_cache_on_force_check();
			\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
			$this->assert_same( $count + 1, $this->request_count, 'Forced check clears the cache for an authorized user.' );

			\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
			$count = $this->request_count;
			unset( $_GET['force-check'] );
			\DLXPlugins\PhotoBlock\GitHub_Updater::maybe_clear_cache_on_force_check();
			\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
			$this->assert_same( $count, $this->request_count, 'Update screen without force-check leaves the cache intact.' );

			$_GET['force-check'] = '0';
			\DLXPlugins\PhotoBlock\GitHub_Updater::maybe_clear_cache_on_force_check();
			\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
			$this->assert_same( $count, $this->request_count, 'Non-forcing force-check value leaves the cache intact.' );

			if ( $subscriber_id > 0 ) {
				wp_set_current_user( $subscriber_id );
				$_GET['force-check'] = '1';
				\DLXPlugins\PhotoBlock\GitHub_Updater::maybe_clear_cache_on_force_check();
				\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
				$this->assert_same( $count, $this->request_count, 'Unauthorized forced check leaves the cache intact.' );
			} else {
				wp_set_current_user( 0 );
				$_GET['force-check'] = '1';
				\DLXPlugins\PhotoBlock\GitHub_Updater::maybe_clear_cache_on_force_check();
				\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
				$this->assert_same( $count, $this->request_count, 'Logged-out forced check leaves the cache intact.' );
			}
		} finally {
			$_GET = $original_get; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Restores the original test request state.
			wp_set_current_user( $original_user );
		}
	}

	/**
	 * Optional release metadata should be used only when it is valid.
	 *
	 * @return void
	 */
	private function test_release_compatibility_metadata() {
		$this->prime_fixture( 'latest-stable.json' );
		$payload         = json_decode( $this->body, true );
		$payload['body'] = "## What's Changed\n* Maintenance release.\n<!-- photo-block-compatibility {\"requires\":\"8.1\",\"requires_php\":\"8.3\",\"tested\":\"8.2\"} -->";
		$this->body      = wp_json_encode( $payload );

		$update = $this->get_update();
		$this->assert_true( is_array( $update ), 'Release with compatibility metadata returns update metadata.' );
		$this->assert_same( '8.1', $update['requires'], 'Update payload uses release WordPress requirement metadata.' );
		$this->assert_same( '8.3', $update['requires_php'], 'Update payload uses release PHP requirement metadata.' );
		$this->assert_same( '8.2', $update['tested'], 'Update payload uses release tested metadata.' );

		$release = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$this->assert_true( is_array( $release ), 'Release with compatibility metadata still validates.' );
		$this->assert_false( false !== strpos( $release['changelog'], 'photo-block-compatibility' ), 'Changelog omits the compatibility metadata block.' );
		$this->assert_true( false !== strpos( $release['changelog'], 'Maintenance release' ), 'Changelog keeps the release notes.' );

		$this->prime_fixture( 'latest-stable.json' );
		$payload         = json_decode( $this->body, true );
		$payload['body'] = '<!-- photo-block-compatibility {"requires":"8.1","requires_php":"nope","tested":"8.2"} -->';
		$this->body      = wp_json_encode( $payload );
		$invalid         = $this->get_update();
		$this->assert_true( is_array( $invalid ), 'Release with invalid compatibility metadata still returns update metadata.' );
		$this->assert_same( '', $invalid['requires'], 'Invalid compatibility metadata does not fall back to installed WordPress requirements.' );
		$this->assert_same( '', $invalid['requires_php'], 'Invalid compatibility metadata does not fall back to installed PHP requirements.' );
	}

	/**
	 * HTTP 403 should be treated as a failed lookup.
	 *
	 * @return void
	 */
	private function test_rate_limit_403() {
		$this->reset_state();
		$this->status_code = 403;
		$this->headers     = array(
			'retry-after' => '120',
		);
		$this->body        = '{"message":"API rate limit exceeded"}';
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'HTTP 403 rate limiting fails closed.' );
		$this->assert_true( false !== get_site_transient( \DLXPlugins\PhotoBlock\GitHub_Updater::ERROR_CACHE_KEY ), 'HTTP 403 caches a failure response.' );
	}

	/**
	 * HTTP 429 should be treated as a failed lookup.
	 *
	 * @return void
	 */
	private function test_rate_limit_429() {
		$this->reset_state();
		$this->status_code = 429;
		$this->headers     = array(
			'retry-after' => '180',
		);
		$this->body        = '{"message":"Too many requests"}';
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'HTTP 429 rate limiting fails closed.' );
	}

	/**
	 * HTTP 404 should fail closed.
	 *
	 * @return void
	 */
	private function test_http_404() {
		$this->reset_state();
		$this->status_code = 404;
		$this->body        = '{"message":"Not Found"}';
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'HTTP 404 fails closed.' );
	}

	/**
	 * HTTP 500 should fail closed.
	 *
	 * @return void
	 */
	private function test_http_500() {
		$this->reset_state();
		$this->status_code = 500;
		$this->body        = '{"message":"Server Error"}';
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'HTTP 500 fails closed.' );
	}

	/**
	 * Timeouts should fail closed.
	 *
	 * @return void
	 */
	private function test_timeout() {
		$this->reset_state();
		$this->timeout = true;
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'Request timeout fails closed.' );
	}

	/**
	 * Invalid JSON should fail closed.
	 *
	 * @return void
	 */
	private function test_invalid_json() {
		$this->reset_state();
		$this->status_code = 200;
		$this->body        = '{not-json';
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'Invalid JSON fails closed.' );
	}

	/**
	 * Malformed metadata should fail closed.
	 *
	 * @return void
	 */
	private function test_malformed_metadata() {
		$this->prime_fixture( 'malformed.json' );
		$this->assert_false( \DLXPlugins\PhotoBlock\GitHub_Updater::get_release(), 'Malformed release metadata fails closed.' );
	}

	/**
	 * Missing ZIP assets should be rejected.
	 *
	 * @return void
	 */
	private function test_missing_zip_asset() {
		$this->prime_fixture( 'missing-zip.json' );
		$this->assert_false( $this->get_update(), 'Missing ZIP asset is rejected.' );
	}

	/**
	 * Incorrect ZIP filenames should be rejected.
	 *
	 * @return void
	 */
	private function test_incorrect_zip_filename() {
		$this->prime_fixture( 'wrong-filename.json' );
		$this->assert_false( $this->get_update(), 'Incorrect ZIP filename is rejected.' );
	}

	/**
	 * Malicious download URLs should be rejected.
	 *
	 * @return void
	 */
	private function test_malicious_download_url() {
		$this->prime_fixture( 'malicious-url.json' );
		$this->assert_false( $this->get_update(), 'Malicious download URL is rejected.' );
	}

	/**
	 * Package URLs for another repository should be rejected.
	 *
	 * @return void
	 */
	private function test_wrong_repository_url() {
		$this->prime_fixture( 'wrong-repo.json' );
		$this->assert_false( $this->get_update(), 'Download URL for another repository is rejected.' );
	}

	/**
	 * HTTP package URLs should be rejected.
	 *
	 * @return void
	 */
	private function test_http_package_url() {
		$this->prime_fixture( 'http-url.json' );
		$this->assert_false( $this->get_update(), 'HTTP package URL is rejected.' );
	}

	/**
	 * Releases without a SHA-256 digest should be rejected.
	 *
	 * @return void
	 */
	private function test_missing_digest() {
		$this->prime_fixture( 'missing-digest.json' );
		$this->assert_false( $this->get_update(), 'Release asset without a SHA-256 digest is rejected.' );
	}

	/**
	 * Releases with an invalid SHA-256 digest should be rejected.
	 *
	 * @return void
	 */
	private function test_invalid_digest() {
		$this->prime_fixture( 'invalid-digest.json' );
		$this->assert_false( $this->get_update(), 'Release asset with an invalid SHA-256 digest is rejected.' );
	}

	/**
	 * Release notes should be sanitized.
	 *
	 * @return void
	 */
	private function test_malicious_release_notes() {
		$this->prime_fixture( 'malicious-notes.json' );
		$release = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$this->assert_true( is_array( $release ), 'Release with HTML notes still validates.' );
		$this->assert_false( false !== strpos( $release['changelog'], '<script>' ), 'Changelog strips script tags.' );
		$this->assert_false( false !== strpos( $release['changelog'], 'onerror' ), 'Changelog strips event handlers.' );
		$this->assert_true( false !== strpos( $release['changelog'], 'Safe notes' ), 'Changelog keeps plain-text notes.' );

		$info = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_plugin_info(
			false,
			'plugin_information',
			(object) array( 'slug' => 'photo-block' )
		);
		$this->assert_true( is_object( $info ), 'Plugin information is returned for sanitized notes.' );
		$this->assert_false( false !== strpos( $info->sections['changelog'], '<script>' ), 'Plugin information changelog does not include script tags.' );
	}

	/**
	 * Other GitHub-hosted plugins should be ignored.
	 *
	 * @return void
	 */
	private function test_other_github_plugin_is_ignored() {
		$this->prime_fixture( 'latest-stable.json' );
		$update = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_update(
			false,
			array(
				'UpdateURI' => 'https://github.com/example/other-plugin',
				'Version'   => '1.0.0',
			),
			'other-plugin/other-plugin.php',
			array()
		);
		$this->assert_false( $update, 'Another plugin using the GitHub update hostname is ignored.' );
	}

	/**
	 * Existing update payloads for other plugins should remain unchanged.
	 *
	 * @return void
	 */
	private function test_other_plugin_update_response_is_preserved() {
		$existing = array(
			'slug'    => 'other-plugin',
			'version' => '2.0.0',
		);
		$update   = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_update(
			$existing,
			array(
				'UpdateURI' => 'https://github.com/example/other-plugin',
				'Version'   => '1.0.0',
			),
			'other-plugin/other-plugin.php',
			array()
		);
		$this->assert_same( $existing, $update, 'Existing unrelated plugin update responses remain unchanged.' );
	}

	/**
	 * A prefilled Photo Block update payload should be replaced.
	 *
	 * @return void
	 */
	private function test_hijacked_photo_block_update_is_replaced() {
		$this->prime_fixture( 'latest-stable.json' );
		$hijacked = array(
			'slug'    => 'photo-block',
			'version' => '9.9.9',
			'package' => 'https://evil.example/photo-block.zip',
		);
		$update   = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_update(
			$hijacked,
			array(
				'UpdateURI' => 'https://github.com/ronalfy/photo-block',
				'Version'   => DLX_PHOTO_BLOCK_VERSION,
			),
			'photo-block/photo-block.php',
			array()
		);

		$this->assert_true( is_array( $update ), 'Photo Block replaces a prefilled update payload.' );
		$this->assert_same( '2.1', $update['version'], 'Replaced Photo Block payload uses the GitHub release version.' );
		$this->assert_same( 'https://github.com/ronalfy/photo-block/releases/download/2.1/photo-block.zip', $update['package'], 'Replaced Photo Block payload uses the constructed GitHub package URL.' );
	}

	/**
	 * Plugin information should include the expected dialog fields.
	 *
	 * @return void
	 */
	private function test_plugin_information_dialog() {
		$this->prime_fixture( 'latest-stable.json' );
		$info = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_plugin_info(
			false,
			'plugin_information',
			(object) array( 'slug' => 'photo-block' )
		);

		$this->assert_true( is_object( $info ), 'Plugin information dialog returns an object.' );
		$this->assert_same( 'photo-block', $info->slug, 'Plugin information slug is photo-block.' );
		$this->assert_same( '2.1', $info->version, 'Plugin information version comes from the release.' );
		$this->assert_true( ! empty( $info->download_link ), 'Plugin information includes a download link.' );
		$this->assert_true( ! empty( $info->sections['changelog'] ), 'Plugin information includes a changelog.' );
		$this->assert_same( '', $info->requires, 'Plugin information omits WordPress requirements when release metadata is absent.' );
		$this->assert_same( '', $info->requires_php, 'Plugin information omits PHP requirements when release metadata is absent.' );
	}

	/**
	 * Photo Block plugin information should not fall through to WordPress.org.
	 *
	 * @return void
	 */
	private function test_plugin_information_does_not_fall_through() {
		$this->reset_state();
		$this->status_code = 500;
		$this->body        = '{"message":"Server Error"}';
		$info              = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_plugin_info(
			false,
			'plugin_information',
			(object) array( 'slug' => 'photo-block' )
		);
		$this->assert_true( is_wp_error( $info ), 'Failed plugin information lookup returns an error instead of WordPress.org data.' );

		$other = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_plugin_info(
			false,
			'plugin_information',
			(object) array( 'slug' => 'akismet' )
		);
		$this->assert_false( $other, 'Unrelated plugin information requests are left unchanged.' );
	}

	/**
	 * Photo Block plugin information should replace an earlier result.
	 *
	 * @return void
	 */
	private function test_plugin_information_replaces_earlier_result() {
		$this->prime_fixture( 'latest-stable.json' );
		$hijacked = (object) array(
			'slug'          => 'photo-block',
			'version'       => '9.9.9',
			'download_link' => 'https://evil.example/photo-block.zip',
		);
		$info     = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_plugin_info(
			$hijacked,
			'plugin_information',
			(object) array( 'slug' => 'photo-block' )
		);

		$this->assert_true( is_object( $info ), 'Photo Block plugin information replaces an earlier result.' );
		$this->assert_same( '2.1', $info->version, 'Replaced plugin information uses the GitHub release version.' );
		$this->assert_same( 'https://github.com/ronalfy/photo-block/releases/download/2.1/photo-block.zip', $info->download_link, 'Replaced plugin information uses the constructed GitHub package URL.' );
	}

	/**
	 * Download-time checks should reject a rewritten package URL.
	 *
	 * @return void
	 */
	private function test_download_rejects_rewritten_package_url() {
		$this->prime_fixture( 'latest-stable.json' );
		\DLXPlugins\PhotoBlock\GitHub_Updater::get_release();

		$result = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_pre_download(
			false,
			'https://evil.example/photo-block.zip',
			null,
			array(
				'plugin' => 'photo-block/photo-block.php',
				'type'   => 'plugin',
				'action' => 'update',
			)
		);

		$this->assert_true( is_wp_error( $result ), 'Rewritten package URL is rejected at download time.' );
		$this->assert_same( 'photo_block_untrusted_package', $result->get_error_code(), 'Rewritten package URL returns the untrusted package error.' );
	}

	/**
	 * Download-time checks should accept a package that matches the digest.
	 *
	 * @return void
	 */
	private function test_download_accepts_matching_hash() {
		$this->prime_fixture( 'latest-stable.json' );
		$release = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$file    = wp_tempnam( 'photo-block-hash-match.zip' );
		file_put_contents( $file, 'photo-block-package' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Local test package.

		$release['sha256'] = hash_file( 'sha256', $file );
		set_site_transient( \DLXPlugins\PhotoBlock\GitHub_Updater::CACHE_KEY, $release, \DLXPlugins\PhotoBlock\GitHub_Updater::SUCCESS_TTL );

		$result = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_pre_download(
			$file,
			$release['package'],
			null,
			array(
				'plugin' => 'photo-block/photo-block.php',
				'type'   => 'plugin',
				'action' => 'update',
			)
		);

		$this->assert_same( $file, $result, 'Package with a matching SHA-256 digest is accepted.' );
		if ( is_string( $file ) && file_exists( $file ) ) {
			wp_delete_file( $file );
		}
	}

	/**
	 * Download-time checks should reject a package with the wrong digest.
	 *
	 * @return void
	 */
	private function test_download_rejects_hash_mismatch() {
		$this->prime_fixture( 'latest-stable.json' );
		$release = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$file    = wp_tempnam( 'photo-block-hash-mismatch.zip' );
		file_put_contents( $file, 'tampered-package' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Local test package.

		$result = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_pre_download(
			$file,
			$release['package'],
			null,
			array(
				'plugin' => 'photo-block/photo-block.php',
				'type'   => 'plugin',
				'action' => 'update',
			)
		);

		$this->assert_true( is_wp_error( $result ), 'Package with a mismatched SHA-256 digest is rejected.' );
		$this->assert_same( 'photo_block_package_hash_mismatch', $result->get_error_code(), 'Mismatched package returns the hash mismatch error.' );
		$this->assert_false( file_exists( $file ), 'Mismatched package file is deleted.' );
	}

	/**
	 * A previously offered published release should still download after latest changes.
	 *
	 * @return void
	 */
	private function test_download_accepts_previous_published_release() {
		$this->prime_fixture( 'latest-stable.json' );
		$latest = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$file   = wp_tempnam( 'photo-block-previous-release.zip' );
		file_put_contents( $file, 'previous-photo-block-package' ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents -- Local test package.

		$previous                        = json_decode( (string) file_get_contents( __DIR__ . '/fixtures/matching.json' ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local test fixture.
		$previous['assets'][0]['digest'] = 'sha256:' . hash_file( 'sha256', $file );
		$this->tag_releases['2.0.0']     = wp_json_encode( $previous );

		$result = \DLXPlugins\PhotoBlock\GitHub_Updater::filter_pre_download(
			$file,
			'https://github.com/ronalfy/photo-block/releases/download/2.0.0/photo-block.zip',
			null,
			array(
				'plugin' => 'photo-block/photo-block.php',
				'type'   => 'plugin',
				'action' => 'update',
			)
		);

		$cached = \DLXPlugins\PhotoBlock\GitHub_Updater::get_release();
		$this->assert_same( $file, $result, 'Previously published package is accepted after latest changes.' );
		$this->assert_same( $latest['tag'], $cached['tag'], 'Tag lookup does not replace the latest-release cache.' );

		if ( is_string( $file ) && file_exists( $file ) ) {
			wp_delete_file( $file );
		}
	}

	/**
	 * Download redirects should stay on the GitHub allowlist.
	 *
	 * @return void
	 */
	private function test_download_host_allowlist() {
		$this->assert_true(
			\DLXPlugins\PhotoBlock\GitHub_Updater::is_allowed_download_request_url( 'https://github.com/ronalfy/photo-block/releases/download/2.1/photo-block.zip' ),
			'Expected GitHub package URL is allowed.'
		);
		$this->assert_true(
			\DLXPlugins\PhotoBlock\GitHub_Updater::is_allowed_download_request_url( 'https://objects.githubusercontent.com/github-production-release-asset/photo-block.zip?token=abc' ),
			'GitHub objects CDN redirect is allowed.'
		);
		$this->assert_true(
			\DLXPlugins\PhotoBlock\GitHub_Updater::is_allowed_download_request_url( 'https://release-assets.githubusercontent.com/github-production-release-asset/photo-block.zip?token=abc' ),
			'GitHub release-assets CDN redirect is allowed.'
		);
		$this->assert_false(
			\DLXPlugins\PhotoBlock\GitHub_Updater::is_allowed_download_request_url( 'https://evil.example/photo-block.zip' ),
			'Unexpected download host is rejected.'
		);
		$this->assert_false(
			\DLXPlugins\PhotoBlock\GitHub_Updater::is_allowed_download_request_url( 'http://objects.githubusercontent.com/photo-block.zip' ),
			'HTTP CDN download URL is rejected.'
		);

		$blocked = \DLXPlugins\PhotoBlock\GitHub_Updater::restrict_download_request( false, array(), 'https://evil.example/photo-block.zip' );
		$this->assert_false( $blocked, 'Download host restriction stays inactive outside a Photo Block package download.' );
	}

	/**
	 * Download redirects should be checked against the GitHub allowlist.
	 *
	 * @return void
	 */
	private function test_download_redirect_allowlist() {
		$this->assert_true(
			false !== has_action( 'requests-requests.before_redirect', array( \DLXPlugins\PhotoBlock\GitHub_Updater::class, 'restrict_download_redirect' ) ),
			'Download redirect host checks are registered.'
		);

		$inactive = true;
		try {
			\DLXPlugins\PhotoBlock\GitHub_Updater::restrict_download_redirect( 'https://evil.example/photo-block.zip' );
		} catch ( \Exception $e ) {
			$inactive = false;
		}
		$this->assert_true( $inactive, 'Redirect host restriction stays inactive outside a Photo Block package download.' );

		$this->set_download_host_enforcement( true );

		try {
			$allowed = true;
			try {
				\DLXPlugins\PhotoBlock\GitHub_Updater::restrict_download_redirect( 'https://release-assets.githubusercontent.com/github-production-release-asset/photo-block.zip?token=abc' );
			} catch ( \Exception $e ) {
				$allowed = false;
			}
			$this->assert_true( $allowed, 'GitHub CDN redirect remains allowed during a Photo Block package download.' );

			$blocked = false;
			try {
				\DLXPlugins\PhotoBlock\GitHub_Updater::restrict_download_redirect( 'https://evil.example/photo-block.zip' );
			} catch ( \Exception $e ) {
				$blocked = false !== strpos( $e->getMessage(), 'unexpected host' );
			}
			$this->assert_true( $blocked, 'Unexpected redirect host is rejected during a Photo Block package download.' );
		} finally {
			$this->set_download_host_enforcement( false );
		}
	}

	/**
	 * Toggle download host enforcement for redirect tests.
	 *
	 * @param bool $enabled Whether host enforcement should be active.
	 * @return void
	 */
	private function set_download_host_enforcement( $enabled ) {
		$property = new \ReflectionProperty( '\DLXPlugins\PhotoBlock\GitHub_Updater', 'enforce_download_hosts' );
		$property->setAccessible( true );
		$property->setValue( null, (bool) $enabled );
	}

	/**
	 * Load a fixture and reset updater state.
	 *
	 * @param string $filename Fixture filename.
	 * @return void
	 */
	private function prime_fixture( $filename ) {
		$this->reset_state();
		$path              = __DIR__ . '/fixtures/' . $filename;
		$this->body        = (string) file_get_contents( $path ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- Local test fixture.
		$this->status_code = 200;
	}

	/**
	 * Get an administrator user ID for capability tests.
	 *
	 * @return int User ID, or 0 if none exists.
	 */
	private function get_administrator_id() {
		$users = get_users(
			array(
				'role'   => 'administrator',
				'number' => 1,
				'fields' => 'ID',
			)
		);

		return empty( $users ) ? 0 : (int) $users[0];
	}

	/**
	 * Get a subscriber user ID for capability tests.
	 *
	 * @return int User ID, or 0 if none exists.
	 */
	private function get_subscriber_id() {
		$users = get_users(
			array(
				'role'   => 'subscriber',
				'number' => 1,
				'fields' => 'ID',
			)
		);

		return empty( $users ) ? 0 : (int) $users[0];
	}

	/**
	 * Reset mocks and caches.
	 *
	 * @return void
	 */
	private function reset_state() {
		\DLXPlugins\PhotoBlock\GitHub_Updater::clear_cache();
		$this->status_code   = 200;
		$this->body          = '';
		$this->headers       = array();
		$this->timeout       = false;
		$this->request_count = 0;
		$this->tag_releases  = array();
	}

	/**
	 * Request Photo Block update metadata.
	 *
	 * @return array|false Update metadata.
	 */
	private function get_update() {
		return \DLXPlugins\PhotoBlock\GitHub_Updater::filter_update(
			false,
			array(
				'UpdateURI' => 'https://github.com/ronalfy/photo-block',
				'Version'   => DLX_PHOTO_BLOCK_VERSION,
			),
			'photo-block/photo-block.php',
			array()
		);
	}

	/**
	 * Assert that a condition is true.
	 *
	 * @param bool   $condition Condition to assert.
	 * @param string $message   Assertion message.
	 * @return void
	 */
	private function assert_true( $condition, $message ) {
		if ( $condition ) {
			++$this->passes;
			echo 'PASS: ' . $message . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
			return;
		}

		++$this->failures;
		echo 'FAIL: ' . $message . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
	}

	/**
	 * Assert that a condition is false.
	 *
	 * @param bool   $condition Condition to assert.
	 * @param string $message   Assertion message.
	 * @return void
	 */
	private function assert_false( $condition, $message ) {
		$this->assert_true( ! $condition, $message );
	}

	/**
	 * Assert that two values are identical.
	 *
	 * @param mixed  $expected Expected value.
	 * @param mixed  $actual   Actual value.
	 * @param string $message  Assertion message.
	 * @return void
	 */
	private function assert_same( $expected, $actual, $message ) {
		if ( $expected === $actual ) {
			++$this->passes;
			echo 'PASS: ' . $message . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
			return;
		}

		++$this->failures;
		echo 'FAIL: ' . $message . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
		echo '  Expected: ' . wp_json_encode( $expected ) . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
		echo '  Actual: ' . wp_json_encode( $actual ) . "\n"; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CLI test output.
	}
}

$photo_block_github_updater_test      = new Photo_Block_GitHub_Updater_Test();
$photo_block_github_updater_exit_code = $photo_block_github_updater_test->run();

if ( class_exists( 'WP_CLI' ) ) {
	if ( $photo_block_github_updater_exit_code > 0 ) {
		\WP_CLI::halt( $photo_block_github_updater_exit_code );
	}
	\WP_CLI::success( 'GitHub updater tests passed.' );
}

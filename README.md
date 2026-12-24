# Photo Block

<img src="https://img.shields.io/badge/node-18.12.1-green" /> <img src="https://img.shields.io/badge/NPM-8.19.2-blue" /> <img src="https://img.shields.io/badge/Webpack-5.74.0-orange" /> <img src="https://img.shields.io/badge/webpack--cli-4.10.0-orange" /> <img src="https://img.shields.io/badge/%40wordpress%2Fscripts-%5E23.3.0-green" />

## Installation and updates

Photo Block is no longer distributed through WordPress.org. Download the packaged `photo-block.zip` file from [GitHub Releases](https://github.com/ronalfy/photo-block/releases).

Existing WordPress.org installations need a one-time manual upgrade to a version that contains the GitHub updater. Upload the ZIP from **Plugins → Add New → Upload Plugin** and replace the existing plugin. Do not uninstall Photo Block first, or saved settings and content may be harder to keep in place.

After that GitHub-distributed version is installed, later updates appear in the standard WordPress plugin update interface, including **Plugins** and **Dashboard → Updates**. Automatic updates remain controlled by WordPress. Photo Block periodically contacts GitHub to retrieve public release metadata. Successful lookups are cached for 12 hours.

GitHub updates are available while Photo Block is active. WordPress does not load inactive plugin code, so an inactive copy cannot check GitHub until it is activated again.

The update mechanism trusts GitHub and the publishers of this repository’s releases. Photo Block constructs the package URL itself, revalidates that URL immediately before download, allowlists GitHub download hosts, and checks the ZIP against GitHub’s SHA-256 asset digest. That is integrity checking against GitHub’s published digest. It is not independent package signature verification.

## Developers

1. Clone the `dev` branch locally.
2. Run `npm install` to install the development scripts.
3. Run `npm run start` to start the build scripts.
4. Run `npm run build` to do a production build.
5. Run `grunt` to create a plugin ZIP file.

Perform a Pull Request against the `dev` branch.

### Location of Block Scripts

```
.
└── src/
    └── index.js
```

```
.
└── src/
    └── blocks/
        └── photo-block/
            └── index.js
```

### Current Screens

The block has several screens, which can be found at:

```
.
└── src/
    └── screens/
```

## GitHub update architecture

Photo Block uses WordPress native update APIs:

- The plugin header includes `Update URI: https://github.com/ronalfy/photo-block`.
- WordPress then fires `update_plugins_github.com` during plugin update checks.
- [`includes/GitHub_Updater.php`](includes/GitHub_Updater.php) answers only for `photo-block/photo-block.php` and that exact Update URI.
- Photo Block owns that update response. An earlier `update_plugins_github.com` callback cannot substitute a different package URL.
- Release discovery uses `https://api.github.com/repos/ronalfy/photo-block/releases/latest`.
- The updater accepts a published, non-prerelease GitHub release that includes an uploaded `photo-block.zip` asset with a `sha256:` digest.
- The package URL is constructed as `https://github.com/ronalfy/photo-block/releases/download/{tag}/photo-block.zip` after the uploaded asset is confirmed.
- Immediately before install, Photo Block revalidates the package URL, follows redirects only to `github.com`, `objects.githubusercontent.com`, and `release-assets.githubusercontent.com`, and rejects the ZIP unless its SHA-256 hash matches the GitHub digest.
- WordPress compares versions, shows the update, and installs the ZIP through the normal upgrader.
- The Updates screen uses `assets/shutter.png` as the Photo Block plugin icon.

The updater does not use a GitHub token, custom cron schedule, or third-party updater library.

### Cache behavior

- Successful release lookups are stored in the `photo_block_github_release` site transient for 12 hours.
- Failed lookups are stored in `photo_block_github_release_error` for 15 minutes.
- Rate-limited responses honor GitHub `Retry-After` or `X-RateLimit-Reset` headers, bounded between 15 minutes and 12 hours.
- **Dashboard → Updates → Check again** clears the Photo Block GitHub cache.
- If GitHub is unavailable, Photo Block continues to function and WordPress simply shows no Photo Block update.

### Release asset requirements

Each published GitHub release must:

- Use a semantic version tag, with or without a leading `v`.
- Keep the plugin header version, `DLX_PHOTO_BLOCK_VERSION`, `readme.txt` stable tag, and release tag in agreement.
- Attach an uploaded asset named exactly `photo-block.zip`.
- Publish GitHub’s SHA-256 digest for that asset. GitHub adds this automatically for uploaded release files.
- Contain a single top-level `photo-block/` directory.
- Remain a published release, not a draft or prerelease.

Optional compatibility metadata can be included in the GitHub release notes as a single HTML comment:

```html
<!-- photo-block-compatibility {"requires":"7.2","requires_php":"8.0","tested":"7.2"} -->
```

Photo Block uses those values only when the JSON object is present and every field is a strict version string. If the block is missing or invalid, the updater leaves WordPress and PHP requirements empty instead of copying them from the installed plugin.

The updater never falls back to GitHub’s automatically generated source archives.

### Versioning conventions

Use stable semantic versions such as `1.9.5` or `v1.9.5`. Do not publish draft or prerelease builds as the latest release if sites should install them.

### How to build and publish a release

1. Bump the plugin header version, `DLX_PHOTO_BLOCK_VERSION`, and the `readme.txt` stable tag together.
2. Run `npm run build`.
3. Run `grunt`.
4. Confirm `photo-block.zip` contains `photo-block/photo-block.php`, `photo-block/includes/GitHub_Updater.php`, `photo-block/lib/autoload.php`, and `photo-block/LICENSE`.
5. Confirm the plugin header, version constant, and intended release tag agree.
6. Publish a GitHub release from that tag and upload `photo-block.zip`.
7. Do not mark the release as a draft or prerelease.

### How to test update discovery locally

Automated updater tests mock GitHub with WordPress HTTP filters and local fixtures:

```bash
wp eval-file wp-content/plugins/photo-block/tests/php/github-updater-test.php
```

Do not publish artificial production releases for testing. For a manual update check, install a local ZIP, then use **Dashboard → Updates → Check again** or WP-CLI after a mocked or later real release is available.

### Known limitations

- Inactive plugins do not load Photo Block’s updater, so inactive copies will not see GitHub updates until they are activated again.
- If WordPress cannot complete its WordPress.org update-check request, core may skip Update URI checks for that cycle.
- Update discovery depends on GitHub availability and the unauthenticated GitHub API rate limit.
- Sites still running a WordPress.org build without the updater must install a GitHub ZIP once by hand.

## Third-party libraries used

1. <a href="https://pqina.nl/filepond/">Filepond<a> - React Image uploader.
2. <a href="https://lucide.dev/icons">Lucide</a> - React Icon Library.
3. <a href="https://www.npmjs.com/package/react-image-crop">React Image Crop</a> - React Image Cropper.
4. <a href="https://react-hook-form.com/">React Hook Form</a> - React Forms.
5. <a href="https://fancyapps.com/">Fancybox</a> - Lightbox Library.

## How can I report security bugs?

You can report security bugs through the Patchstack Vulnerability Disclosure Program. The Patchstack team help validate, triage and handle any security vulnerabilities. [Report a security vulnerability.]( https://patchstack.com/database/vdp/279bc543-8c41-46dc-bae7-c826715e3071 )
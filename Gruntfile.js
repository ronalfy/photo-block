module.exports = function( grunt ) {
	const sharedZipFiles = [
		{ src: [ 'photo-block.php' ], dest: 'photo-block/', filter: 'isFile' },
		{ src: [ 'readme.txt' ], dest: 'photo-block/', filter: 'isFile' },
		{ src: [ 'LICENSE' ], dest: 'photo-block/', filter: 'isFile' },
		{ src: [ 'build/**' ], dest: 'photo-block/' },
		{ src: [ 'dist/**' ], dest: 'photo-block/' },
		{ src: [ 'assets/**' ], dest: 'photo-block/' },
		{ src: [ 'lib/**' ], dest: 'photo-block/' },
		{ src: [ 'includes/**' ], dest: 'photo-block/' },
	];

	grunt.initConfig( {
		zip: {
			production: {
				options: {
					archive: 'photo-block.zip',
				},
				files: sharedZipFiles,
			},
		},
	} );

	grunt.registerTask( 'default', [ 'zip:production' ] );

	grunt.loadNpmTasks( 'grunt-contrib-compress' );
	grunt.renameTask( 'compress', 'zip' );
};

import { cpSync, mkdirSync, rmSync } from 'node:fs';

const output = 'dist/apps/php-api';
mkdirSync(output, { recursive: true });
rmSync(output, { recursive: true, force: true });
cpSync('apps/php-api', output, {
	recursive: true,
	filter: (file) => file.endsWith('php-api') || /\.php$|db_encrypted_config\.txt$/.test(file)
});
cpSync('tmp/versioning/php-api/version.json', output + '/version.json');

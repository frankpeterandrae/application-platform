import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function packagePhp(source = 'apps/php-api', metadata = 'tmp/versioning/php-api/version.json', output = 'dist/apps/php-api'): void {
	mkdirSync(output, { recursive: true });
	rmSync(output, { recursive: true, force: true });
	cpSync(source, output, {
		recursive: true,
		filter: (file) => file.endsWith('php-api') || /\.php$|db_encrypted_config\.txt$/.test(file)
	});
	cpSync(metadata, output + '/version.json');
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
	packagePhp();
}

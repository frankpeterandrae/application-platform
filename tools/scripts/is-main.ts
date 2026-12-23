import { pathToFileURL } from 'node:url';

export function isMain(moduleUrl: string): boolean {
	return Boolean(process.argv[1]) && pathToFileURL(process.argv[1]).href === moduleUrl;
}

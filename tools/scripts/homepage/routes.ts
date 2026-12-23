import { readFileSync } from 'node:fs';

import ts from 'typescript';

export function productionRoutes(): string[] {
	const file = 'apps/homepage/src/app/app.routes.ts';
	const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
	const routes: string[] = [];
	function visit(node: ts.Node): void {
		if (ts.isArrayLiteralExpression(node)) {
			for (const element of node.elements) {
				if (!ts.isObjectLiteralExpression(element)) continue;
				const property = element.properties.find((prop) => prop.name?.getText(source) === 'path');
				if (!property || !ts.isPropertyAssignment(property) || !ts.isStringLiteralLike(property.initializer)) continue;
				const route = property.initializer.text;
				if (route !== '**' && !route.startsWith('dev')) routes.push(route);
			}
		}
		ts.forEachChild(node, visit);
	}
	visit(source);
	return routes;
}

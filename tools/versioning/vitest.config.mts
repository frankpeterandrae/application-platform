import { unitProject } from '../../vitest.project';

export default unitProject(import.meta.dirname, ['**/*.spec.ts'], ['**/*.ts']);

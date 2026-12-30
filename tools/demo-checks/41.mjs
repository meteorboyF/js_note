// The lesson prints the code of mockFetch. It must be exactly the code that the sandbox really has.
import { sameCode } from './demo-pages.mjs';
export default ({ id, ok }) => sameCode({ id, ok, example: 'mock-code', mark: 'mock' });

const fs = require('fs');
const path = require('path');

const root = process.cwd();
const targets = [
  path.join(root, '.next'),
  path.join(root, '.next-dev'),
  path.join(root, 'node_modules', '.cache', 'next')
];

for (const target of targets) {
  try {
    fs.rmSync(target, { recursive: true, force: true });
    // eslint-disable-next-line no-console
    console.log(`[clean-next-cache] removed: ${target}`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.log(`[clean-next-cache] skip: ${target} (${err.message})`);
  }
}

// Pre-create middleware manifest to avoid intermittent MODULE_NOT_FOUND
// when OneDrive delays file creation during Next dev bootstrap.
const distServerDir = path.join(root, '.next-dev', 'server');
const middlewareManifestPath = path.join(distServerDir, 'middleware-manifest.json');
try {
  fs.mkdirSync(distServerDir, { recursive: true });
  if (!fs.existsSync(middlewareManifestPath)) {
    fs.writeFileSync(
      middlewareManifestPath,
      JSON.stringify(
        {
          version: 3,
          middleware: {},
          functions: {},
          sortedMiddleware: []
        },
        null,
        2
      )
    );
    // eslint-disable-next-line no-console
    console.log(`[clean-next-cache] created: ${middlewareManifestPath}`);
  }
} catch (err) {
  // eslint-disable-next-line no-console
  console.log(`[clean-next-cache] manifest setup failed: ${err.message}`);
}

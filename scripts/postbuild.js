import fs from 'fs';
import path from 'path';

const distPath = 'dist';
const versions = ['v1', 'v2'];

try {
    versions.forEach(v => {
        const dir = path.join(distPath, v);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.copyFileSync(
            path.join(distPath, 'index.html'),
            path.join(dir, 'index.html')
        );
        console.log(`Created ${dir}/index.html`);
    });
    console.log('Post-build versioning completed successfully.');
} catch (err) {
    console.error('Post-build versioning failed:', err);
    process.exit(1);
}

import fs from 'node:fs';
import path from 'node:path';

const appGradle = path.join('android', 'app', 'build.gradle');
let gradle = fs.readFileSync(appGradle, 'utf8');

if (!gradle.includes('N3RAH_KEYSTORE_PATH')) {
  const signing = `
    signingConfigs {
        release {
            storeFile file(System.getenv("N3RAH_KEYSTORE_PATH"))
            storePassword System.getenv("N3RAH_KEYSTORE_PASSWORD")
            keyAlias System.getenv("N3RAH_KEY_ALIAS")
            keyPassword System.getenv("N3RAH_KEY_PASSWORD")
        }
    }
`;
  // signingConfigs must come before buildTypes
  gradle = gradle.replace(/\n(\s*)buildTypes \{/, `${signing}\n$1buildTypes {`);
  // use it in the release build type
  gradle = gradle.replace(
    /release \{\s*\n(\s*)minifyEnabled/,
    (m, indent) => `release {\n${indent}signingConfig signingConfigs.release\n${indent}minifyEnabled`
  );
  fs.writeFileSync(appGradle, gradle);
}

console.log('Android project configured for signed release.');

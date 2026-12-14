// Run with node --test tests/facebook.test.cjs. Mock the device bridge only.
const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const crypto = require('node:crypto');
const source = require('node:fs').readFileSync(require.resolve('../src/facebookAuth.native.ts'), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: {
  module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022
} }).outputText;

for (const OS of ['ios', 'android']) {
  test(OS + ' Facebook credentials and cancellation', async () => {
    const exports = {};
    const sdk = {
      Settings: { initializeSDK() {} },
      LoginManager: { logOut() {}, async logInWithPermissions(scopes, mode, nonce) {
        assert.deepEqual(scopes, ['public_profile', 'email']);
        if (OS === 'ios') {
          assert.equal(mode, 'limited');
          assert.equal(nonce, crypto.createHash('sha256').update('random').digest('hex'));
        }
        return { isCancelled: false };
      } },
      AuthenticationToken: { getAuthenticationTokenIOS: () => ({ authenticationToken: 'identity' }) },
      AccessToken: { getCurrentAccessToken: () => ({ accessToken: 'access' }) },
    };
    const mocks = { 'react-native': { Platform: { OS } }, 'react-native-fbsdk-next': sdk,
      'expo-crypto': { randomUUID: () => 'random', CryptoDigestAlgorithm: { SHA256: 'sha256' },
        digestStringAsync: (alg, raw) => crypto.createHash(alg).update(raw).digest('hex') } };
    new Function('exports', 'require', 'process', js)(exports, id => mocks[id] || require(id),
      { env: { EXPO_PUBLIC_FACEBOOK_APP_ID: '123', EXPO_PUBLIC_FACEBOOK_CLIENT_TOKEN: 'test' } });
    const credential = await exports.facebookCredential();
    assert.equal(credential.providerId, 'facebook.com');
    if (OS === 'ios') {
      assert.equal(credential.idToken, 'identity');
      assert.equal(credential.toJSON().nonce, 'random');
    } else assert.equal(credential.accessToken, 'access');
    sdk.LoginManager.logInWithPermissions = async () => ({ isCancelled: true });
    await assert.rejects(exports.facebookCredential(), /cancelled/);
  });
}

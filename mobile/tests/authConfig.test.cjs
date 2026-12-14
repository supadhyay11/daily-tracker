const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../app.config.js');
test('TestFlight requires a separate Google iOS callback for the right project', () => {
  const original = process.env;
  try {
    process.env = { ...original, EAS_BUILD_PLATFORM:'ios', EAS_BUILD_PROFILE:'production',
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID:'521984800225-web.apps.googleusercontent.com' };
    for (const id of ['bad','123-other.apps.googleusercontent.com',process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID]) {
      process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID = id;
      assert.throws(config,/Google iOS/);
    }
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID='521984800225-ios.apps.googleusercontent.com';
    const plugin=config().plugins.find(p=>p[0]==='@react-native-google-signin/google-signin');
    assert.equal(plugin[1].iosUrlScheme,'com.googleusercontent.apps.521984800225-ios');
  } finally { process.env=original; }
});
test('provider errors remain actionable without exposing raw credentials', () => {
  const { authMessage } = require('../src/authMessage.ts');
  assert.match(authMessage('Apple',{code:'auth/operation-not-allowed'}),/Apple sign-in is unavailable/);
  assert.equal(authMessage('Apple',{code:'ERR_REQUEST_CANCELED'}),null);
  assert.doesNotMatch(authMessage('Apple',new Error('private token')),/private token/);
});

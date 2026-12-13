// Both Health Connect permission screens must show a disclosure, even while
// the tracker is locked. Keep this activity separate from the React Native UI.
const { withAndroidManifest, withDangerousMod, AndroidConfig } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');
module.exports = (config) => {
  const pkg = config.android.package;
  const name = pkg + '.HealthPrivacyActivity';
  withAndroidManifest(config, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    const action = (value) => ({ $: { 'android:name': value } });
    app.activity = app.activity.filter((a) => a.$['android:name'] !== name);
    app.activity.push({
      $: { 'android:name': name, 'android:exported': 'true', 'android:excludeFromRecents': 'true' },
      'intent-filter': [{ action: [action('androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE')] }],
    });
    const alias = pkg + '.HealthUsage';
    app['activity-alias'] = (app['activity-alias'] || []).filter((a) => a.$['android:name'] !== alias);
    app['activity-alias'].push({
      $: {
        'android:name': alias,
        'android:exported': 'true',
        'android:targetActivity': name,
        'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
      },
      'intent-filter': [
        {
          action: [action('android.intent.action.VIEW_PERMISSION_USAGE')],
          category: [action('android.intent.category.HEALTH_PERMISSIONS')],
        },
      ],
    });
    return mod;
  });
  return withDangerousMod(config, [
    'android',
    async (mod) => {
      const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/java', ...pkg.split('.'));
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(
        path.join(dir, 'HealthPrivacyActivity.kt'),
        `package ${pkg}

class HealthPrivacyActivity : android.app.Activity() {
  override fun onCreate(state: android.os.Bundle?) {
    super.onCreate(state)
    android.app.AlertDialog.Builder(this)
      .setTitle("How Antwise uses Health Connect")
      .setMessage("With your permission, Antwise reads today’s steps and distance to display in You. These totals stay in memory on this device. They are never uploaded, used for advertising, or written back. To stop access, revoke the permissions in Health Connect.")
      .setPositiveButton("Close") { _, _ -> finish() }
      .setOnCancelListener { finish() }
      .show()
  }
}
`,
      );
      return mod;
    },
  ]);
};

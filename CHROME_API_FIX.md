# Chrome Storage API Fix

## Problem
Chrome storage API was showing as "not available" causing all workspace operations to fail.

## Root Cause
The `manifest.json` in the `dist` folder was outdated and missing critical permissions:
- ❌ Old: `"permissions": ["sidePanel"]`
- ✅ New: `"permissions": ["sidePanel", "tabs", "storage", "tabGroups"]`

## Solution Applied

### 1. Updated Vite Config
Added a custom plugin to copy `manifest.json` to dist on build:

```ts
// vite.config.ts
{
  name: 'copy-manifest',
  closeBundle() {
    copyFileSync('manifest.json', 'dist/manifest.json')
  }
}
```

### 2. Installed Chrome Types
```bash
pnpm add -D @types/chrome
```

### 3. Updated tsconfig.json
```json
{
  "compilerOptions": {
    "types": ["chrome"]
  }
}
```

### 4. Added Safety Checks
Both `storage.ts` and `tabs.ts` now check if Chrome APIs are available before use.

## How to Test

1. **Rebuild the extension:**
   ```bash
   just build
   ```

2. **Reload in Chrome:**
   - Go to `chrome://extensions/`
   - Click reload button on the SPACES extension
   - Or remove and re-add from the `dist` folder

3. **Verify permissions:**
   - Click "Details" on the extension
   - Check that permissions include: Side panel, Tabs, Storage

4. **Test functionality:**
   - Open the side panel
   - Create a new workspace (should save current tabs)
   - Click the workspace (should switch tabs)
   - No more "Chrome storage API not available" errors!

## Files Changed
- `vite.config.ts` - Added manifest copy plugin
- `tsconfig.json` - Added Chrome types
- `src/lib/services/storage.ts` - Added API availability checks
- `src/lib/services/tabs.ts` - Added API availability checks

## Verification
Run this to check your dist manifest:
```bash
cat dist/manifest.json | grep permissions
```

Should show:
```json
"permissions": ["sidePanel", "tabs", "storage", "tabGroups"]
```

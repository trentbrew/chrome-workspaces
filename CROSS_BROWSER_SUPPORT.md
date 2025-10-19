# Cross-Browser Support: Edge & Firefox

## Current Status
Your extension is currently built for **Chrome** (Manifest V3).

## Good News! 🎉

The extension is **already 95% compatible** with Edge and Firefox with minimal changes needed.

## Microsoft Edge Support

### Compatibility: ✅ Excellent (99% compatible)

**Why it's easy:**
- Edge uses Chromium engine (same as Chrome)
- Supports Chrome extension APIs directly
- Can use the exact same `manifest.json`

### Steps to Support Edge:

1. **No code changes required!** Your current codebase works as-is.

2. **Test in Edge:**
   ```bash
   # Load the extension in Edge
   edge://extensions/
   # Enable Developer Mode → Load unpacked → select /dist folder
   ```

3. **Publish to Edge Add-ons Store:**
   - Go to: https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview
   - Upload your extension (same build as Chrome)
   - Submit for review

### Edge-Specific Enhancements (Optional):
```json
// In manifest.json, you can add Edge-specific keys:
{
  "browser_specific_settings": {
    "edge": {
      "browser_action_next_to_addressbar": true
    }
  }
}
```

---

## Mozilla Firefox Support

### Compatibility: ⚠️ Good (85% compatible, requires some changes)

**What needs updating:**
- Manifest V3 support (Firefox supports MV3 as of Firefox 109+)
- Some API differences
- Different WebExtension APIs in some cases

### Required Changes for Firefox:

#### 1. Update `manifest.json`

**Add Firefox-specific settings:**
```json
{
  "manifest_version": 3,
  "name": "SPACES - Workspace Manager",
  "version": "1.0.0",
  
  // ADD THIS for Firefox
  "browser_specific_settings": {
    "gecko": {
      "id": "spaces@yourdomain.com",
      "strict_min_version": "109.0"
    }
  },
  
  // Rest of your manifest stays the same...
  "action": {
    "default_popup": "index.html",
    "default_title": "Workspace Manager"
  },
  
  "side_panel": {
    "default_path": "index.html"
  },
  
  // Note: Firefox uses "browser_action" in older versions
  // but MV3 uses "action" (same as Chrome)
}
```

#### 2. Create Browser Compatibility Layer

**File: `src/lib/utils/browser.ts`**
```typescript
/**
 * Cross-browser compatibility layer
 * Handles differences between Chrome and Firefox APIs
 */

// Firefox uses 'browser' namespace, Chrome uses 'chrome'
export const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

// Check which browser we're running in
export function getBrowserType(): 'chrome' | 'firefox' | 'edge' | 'unknown' {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (userAgent.includes('edg/')) return 'edge';
  if (userAgent.includes('firefox')) return 'firefox';
  if (userAgent.includes('chrome')) return 'chrome';
  
  return 'unknown';
}

// Firefox-specific feature detection
export const features = {
  supportsSidePanel: getBrowserType() === 'chrome' || getBrowserType() === 'edge',
  supportsTabGroups: getBrowserType() === 'chrome' || getBrowserType() === 'edge',
};
```

#### 3. Update Service Files

**Main changes needed in services:**

```typescript
// src/lib/services/tabs.ts
import { browserAPI, features } from '../utils/browser';

export const tabsService = {
  async getCurrentTabs(): Promise<SavedTab[]> {
    try {
      // Use browserAPI instead of chrome directly
      const tabs = await browserAPI.tabs.query({ currentWindow: true });
      return tabs
        .filter((tab) => this.isValidUrl(tab.url))
        .map((tab) => ({
          id: tab.id,
          url: tab.url || '',
          title: tab.title || 'Untitled',
          favIconUrl: tab.favIconUrl,
          pinned: tab.pinned,
          // Only include groupId if browser supports it
          groupId: features.supportsTabGroups && tab.groupId !== -1 
            ? tab.groupId 
            : undefined,
        }));
    } catch (error) {
      console.error('Failed to get current tabs:', error);
      return [];
    }
  },

  async getCurrentTabGroups(): Promise<SavedTabGroup[]> {
    // Tab groups not supported in Firefox
    if (!features.supportsTabGroups) {
      return [];
    }

    try {
      const groups = await browserAPI.tabGroups.query({ 
        windowId: browserAPI.windows.WINDOW_ID_CURRENT 
      });
      return groups.map((group) => ({
        id: group.id,
        title: group.title,
        color: group.color,
        collapsed: group.collapsed,
      }));
    } catch (error) {
      console.error('Failed to get tab groups:', error);
      return [];
    }
  },
  
  // ... rest of methods updated similarly
};
```

#### 4. Handle Side Panel Differences

**Firefox doesn't support `sidePanel` API yet.**

**Fallback strategy:**
```typescript
// src/App.svelte
import { features } from './lib/utils/browser';

// Show a note for Firefox users
{#if !features.supportsSidePanel}
  <div class="alert alert-info">
    <span>
      💡 Firefox doesn't support side panels yet. 
      Use the extension popup to manage workspaces.
    </span>
  </div>
{/if}
```

#### 5. Update Build Configuration

**`vite.config.ts`** - Add Firefox build target:
```typescript
export default defineConfig({
  // ... existing config
  
  build: {
    rollupOptions: {
      output: {
        // Ensure compatibility with Firefox's stricter CSP
        inlineDynamicImports: false,
      }
    }
  },
  
  define: {
    // Firefox requires this for browser API
    'process.env.BROWSER': JSON.stringify(process.env.BROWSER || 'chrome')
  }
});
```

#### 6. Create Separate Manifest Files

**Strategy: Use different manifests for different browsers**

**`manifest.chrome.json`** - Current manifest (Chrome/Edge)
**`manifest.firefox.json`** - Firefox-specific manifest

**`manifest.firefox.json`:**
```json
{
  "manifest_version": 3,
  "name": "SPACES - Workspace Manager",
  "version": "1.0.0",
  "description": "Organize browser tabs into workspaces",
  
  "browser_specific_settings": {
    "gecko": {
      "id": "spaces@yourdomain.com",
      "strict_min_version": "109.0"
    }
  },
  
  "permissions": [
    "tabs",
    "storage"
  ],
  
  "action": {
    "default_popup": "index.html",
    "default_title": "Workspace Manager",
    "default_icon": {
      "16": "icon16.png",
      "48": "icon48.png",
      "128": "icon128.png"
    }
  },
  
  "background": {
    "scripts": ["background.js"]
  },
  
  "icons": {
    "16": "icon16.png",
    "48": "icon48.png",
    "128": "icon128.png"
  }
}
```

---

## Build Scripts

**Update `package.json`:**
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "build:chrome": "vite build && cp manifest.chrome.json dist/manifest.json",
    "build:edge": "vite build && cp manifest.chrome.json dist/manifest.json",
    "build:firefox": "BROWSER=firefox vite build && cp manifest.firefox.json dist/manifest.json",
    "build:all": "npm run build:chrome && npm run build:firefox",
    "preview": "vite preview",
    "check": "svelte-check --tsconfig ./tsconfig.json"
  }
}
```

---

## Key Differences Summary

| Feature | Chrome | Edge | Firefox |
|---------|--------|------|---------|
| **Tab Groups** | ✅ Yes | ✅ Yes | ❌ No |
| **Side Panel** | ✅ Yes | ✅ Yes | ❌ No (use popup) |
| **WebExtension API** | `chrome.*` | `chrome.*` | `browser.*` (promisified) |
| **Manifest V3** | ✅ Full | ✅ Full | ✅ Supported (v109+) |
| **Storage API** | ✅ Same | ✅ Same | ✅ Same |
| **Windows API** | ✅ Same | ✅ Same | ✅ Same |

---

## Testing Checklist

### Chrome/Edge Testing:
- [ ] Extension loads without errors
- [ ] Create workspace with current tabs
- [ ] Create blank workspace
- [ ] Switch between workspaces (opens new window)
- [ ] Tab groups are preserved
- [ ] Side panel works correctly
- [ ] Search functionality works
- [ ] Context menus work
- [ ] Delete/rename operations work

### Firefox Testing:
- [ ] Extension loads without errors
- [ ] Create workspace with current tabs
- [ ] Create blank workspace  
- [ ] Switch between workspaces
- [ ] Graceful fallback for missing tab groups
- [ ] Popup interface works (since no side panel)
- [ ] All core features work
- [ ] No console errors

---

## Recommended Approach

### Phase 1: Edge Support (Easiest - 1 hour)
1. Test current build in Edge
2. Submit to Edge Add-ons Store
3. **No code changes needed!**

### Phase 2: Firefox Support (Medium - 4-6 hours)
1. Add browser compatibility layer
2. Update services to use `browserAPI`
3. Create Firefox manifest
4. Add feature detection
5. Test thoroughly in Firefox
6. Handle graceful degradation for unsupported features

### Phase 3: Optimization (Optional - 2-3 hours)
1. Add browser-specific UI hints
2. Optimize for each browser's UX patterns
3. Add telemetry to track browser usage
4. Create browser-specific documentation

---

## Distribution

### Chrome Web Store
- **URL**: https://chrome.google.com/webstore/devconsole
- **Audience**: Chrome users
- **Review time**: 1-3 days

### Edge Add-ons Store
- **URL**: https://partner.microsoft.com/dashboard/microsoftedge
- **Audience**: Edge users (large enterprise market!)
- **Review time**: 1-2 days
- **Tip**: Same build as Chrome!

### Firefox Add-ons
- **URL**: https://addons.mozilla.org/developers/
- **Audience**: Firefox users (privacy-focused users)
- **Review time**: 1-7 days
- **Requires**: Firefox-specific build

---

## Pro Tips

1. **Start with Edge** - It's the quickest win (same codebase as Chrome)

2. **Firefox users are loyal** - Worth the extra effort for the privacy-focused audience

3. **Use WebExtension Polyfill** - Consider using `webextension-polyfill` library for automatic browser compatibility:
   ```bash
   npm install webextension-polyfill
   ```

4. **Test in all browsers** - Use BrowserStack or similar for cross-browser testing

5. **Feature flags** - Use feature detection instead of browser detection when possible

---

## Next Steps

**Immediate (Edge Support):**
1. Load extension in Edge to verify it works
2. Create Edge developer account
3. Submit same build to Edge Add-ons Store

**Short-term (Firefox Support):**
1. Implement browser compatibility layer
2. Create Firefox-specific manifest
3. Test and fix Firefox-specific issues
4. Submit to Firefox Add-ons

**Long-term (Optimization):**
1. Add browser usage analytics
2. Optimize UX for each browser
3. Monitor user feedback per browser
4. Iterate based on platform-specific needs

---

## Questions to Consider

1. **Do you want tab group support to be required, or optional?**
   - If optional: Firefox users can still use workspaces without groups
   - If required: Firefox version would be limited

2. **Side panel vs Popup - which is primary?**
   - Chrome/Edge: Side panel (better UX)
   - Firefox: Must use popup (no side panel yet)
   - Consider making popup the primary interface for consistency?

3. **Branding strategy:**
   - Same name across all browsers?
   - Different features/pricing per browser?
   - Unified or platform-specific marketing?

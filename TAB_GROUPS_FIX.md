# Tab Groups Restoration - Bug Fix

## Problem Identified

When creating a workspace with **10 tabs in colored groups**, only **2 tabs** were restored when opening the workspace.

### Root Causes:

1. **Index Mismatch Bug**
   - Old code used array index matching: `savedTabs[index]?.groupId`
   - When first tab was created separately, indices got misaligned
   - Tab-to-group associations were lost

2. **Poor Tab Tracking**
   - No proper mapping between new tabs and saved tab data
   - Groups couldn't find their tabs after creation

3. **Chrome API Type Issues**
   - Incorrect handling of `chrome.tabs.group()` parameters
   - Missing proper type safety

## Solution Implemented

### 1. Explicit Tab Mapping (`Map<tabId, SavedTab>`)

**Before:**
```typescript
// Relied on fragile index matching
const tabsInGroup = newTabs.filter((tab, index) => {
  return savedTabs[index]?.groupId === savedGroup.id;
});
```

**After:**
```typescript
// Explicit mapping that survives reordering
const tabMapping: Map<number, SavedTab> = new Map();
for (const savedTab of validTabs) {
  const newTab = await chrome.tabs.create({ ... });
  if (newTab.id) {
    tabMapping.set(newTab.id, savedTab); // Track relationship
  }
}

// Later: Find tabs by looking up their saved data
for (const newTab of newTabs) {
  const savedTab = tabMapping.get(newTab.id);
  if (savedTab && savedTab.groupId === savedGroup.id) {
    tabIdsInGroup.push(newTab.id);
  }
}
```

### 2. Consistent Tab Creation

**Before:**
```typescript
// First tab created separately with window
const newWindow = await chrome.windows.create({
  url: firstTab.url,  // Creates implicit tab
});

// Remaining tabs created in loop
for (let i = 1; i < validTabs.length; i++) { ... }
// ❌ Index mismatch! First tab at index 0, but created differently
```

**After:**
```typescript
// Create window with blank page
const newWindow = await chrome.windows.create({
  url: 'about:blank',  // We'll remove this later
});

// Create ALL tabs consistently
for (let i = 0; i < validTabs.length; i++) {
  const savedTab = validTabs[i];
  const newTab = await chrome.tabs.create({
    windowId: newWindow.id,
    url: savedTab.url,
    pinned: savedTab.pinned,
    active: i === 0,  // First tab is active
  });
  // Track mapping
  if (newTab.id) {
    tabMapping.set(newTab.id, savedTab);
  }
}

// Remove the blank tab
// Now all indices align perfectly!
```

### 3. Proper Chrome API Usage

**Before:**
```typescript
// ❌ Type error - Chrome expects specific format
const newGroupId = await chrome.tabs.group({ 
  tabIds: tabIdsInGroup  // Wrong! Could be empty array
});
```

**After:**
```typescript
// ✅ Proper validation and typing
if (tabIdsInGroup.length === 0) {
  console.warn(`No tabs found for group ${savedGroup.title}`);
  continue;  // Skip empty groups
}

const groupOptions: chrome.tabs.GroupOptions = {
  tabIds: tabIdsInGroup.length === 1 
    ? tabIdsInGroup[0]  // Single number
    : tabIdsInGroup as [number, ...number[]]  // Tuple
};

const newGroupId = await chrome.tabs.group(groupOptions);
```

### 4. Added Debug Logging

```typescript
console.log('Restoring tab groups:', savedGroups);
console.log('Created tabs:', newTabs.length);
console.log('Tab mapping size:', tabMapping.size);
console.log(`Processing group: ${savedGroup.title} (ID: ${savedGroup.id})`);
console.log(`Found ${tabIdsInGroup.length} tabs for group ${savedGroup.title}`);
console.log(`Created group ${newGroupId} for ${savedGroup.title}`);
```

Now you can see exactly what's happening in the console!

## Files Changed

- ✅ `src/lib/services/tabs.ts`
  - `openWorkspaceInNewWindow()` - Fixed tab creation
  - `switchToWorkspace()` - Fixed tab mapping
  - `restoreTabGroups()` - Complete rewrite with proper mapping

## Testing Checklist

### Before Opening Workspace:
1. Open Chrome DevTools Console (`F12`)
2. Look for these logs:
   ```
   Restoring tab groups: [...]
   Created tabs: 10
   Tab mapping size: 10
   Processing group: Music (ID: 123)
   Found 5 tabs for group Music
   Created group 456 for Music
   Updated group 456 properties
   ```

### Test Steps:

#### Test 1: Create Workspace with Tab Groups
1. Create some tab groups in Chrome:
   - 🟢 Green group with 3 Spotify tabs
   - 🔴 Red group with 2 YouTube tabs
   - 🔵 Blue group with 5 other tabs
   
2. Create workspace called "Tunes"
   - Should show "10 tabs will be saved"
   - Modal should preview tabs with colored group indicators

3. Check saved data (optional):
   ```javascript
   // In console:
   chrome.storage.local.get(null, console.log)
   // Look for workspace.tabGroups array
   ```

#### Test 2: Open Workspace
1. Click "Tunes" workspace
2. **NEW WINDOW should open** with:
   - ✅ All 10 tabs
   - ✅ 3 colored groups (green, red, blue)
   - ✅ Tabs in correct groups
   - ✅ Group colors preserved
   - ✅ Group titles preserved

3. Check console for debug logs (should show no errors)

#### Test 3: Pinned Tabs
1. Pin some tabs in groups
2. Save workspace
3. Open workspace
4. ✅ Pinned tabs should remain pinned
5. ✅ Groups should still work correctly

#### Test 4: Collapsed Groups
1. Collapse some groups
2. Save workspace
3. Open workspace
4. ✅ Groups should restore in collapsed state

## Expected Behavior Now

### When Saving:
```
✅ Captures all tabs
✅ Records tab group membership
✅ Saves group metadata (color, title, collapsed state)
```

### When Opening:
```
✅ Creates new window
✅ Opens ALL tabs (not just 2!)
✅ Recreates groups with original colors
✅ Assigns tabs to correct groups
✅ Restores group titles
✅ Restores collapsed state
```

## Console Output (Success Case)

```
Restoring tab groups: [
  { id: 123, title: "Green Music", color: "green", collapsed: false },
  { id: 124, title: "Red Videos", color: "red", collapsed: false },
  { id: 125, title: "Blue Research", color: "blue", collapsed: true }
]
Created tabs: 10
Tab mapping size: 10
Processing group: Green Music (ID: 123)
Found 3 tabs for group Green Music
Created group 456 for Green Music
Updated group 456 properties
Processing group: Red Videos (ID: 124)
Found 2 tabs for group Red Videos
Created group 457 for Red Videos
Updated group 457 properties
Processing group: Blue Research (ID: 125)
Found 5 tabs for group Blue Research
Created group 458 for Blue Research
Updated group 458 properties
Tab groups restoration complete
```

## If Issues Still Occur

### Check Console for:

**Empty Group Warning:**
```
⚠️ No tabs found for group [name]
```
**Solution:** The saved tab data might not have `groupId` set. Delete workspace and recreate.

**Type Errors:**
```
❌ TypeError: Cannot read property 'id' of undefined
```
**Solution:** Clear extension data and reload:
```javascript
chrome.storage.local.clear()
```

**API Errors:**
```
❌ Error: Invalid value for argument 1. Property 'tabIds': Value must not be empty.
```
**Solution:** This was the original bug - should be fixed now!

## Technical Details

### Chrome Tab Groups API Used:

1. **`chrome.tabs.group(options)`**
   - Groups tabs together
   - Returns: `Promise<groupId: number>`
   - Options: `{ tabIds: number | [number, ...number[]] }`

2. **`chrome.tabGroups.update(groupId, properties)`**
   - Updates group appearance
   - Properties: `{ title?, color?, collapsed? }`
   - Colors: `grey`, `blue`, `red`, `yellow`, `green`, `pink`, `purple`, `cyan`, `orange`

3. **`chrome.tabGroups.query(queryInfo)`**
   - Finds existing groups
   - Used when saving workspace

### Data Structure:

```typescript
interface SavedTab {
  url: string;
  title: string;
  favIconUrl?: string;
  pinned: boolean;
  groupId?: number;  // Links to SavedTabGroup.id
}

interface SavedTabGroup {
  id: number;        // Original group ID (becomes key for mapping)
  title?: string;    // Group name
  color: string;     // One of 9 Chrome colors
  collapsed: boolean; // Whether group is collapsed
}

interface Workspace {
  id: string;
  name: string;
  tabs: SavedTab[];
  tabGroups?: SavedTabGroup[];  // NEW: Group metadata
  createdAt: number;
  updatedAt: number;
}
```

## Verification

After fix, the flow should be:

1. **Save:** 10 tabs → Captures all with `groupId` references → Saves to storage ✅
2. **Open:** Reads 10 tabs → Creates 10 new tabs → Maps each tab → Groups them → All visible ✅

Previously:
1. **Save:** 10 tabs → Captured correctly ✅
2. **Open:** Reads 10 tabs → Index mismatch → Only 2 tabs matched → **ONLY 2 OPENED** ❌

---

## Next Steps

1. **Test the fix** with your "Tunes" workspace
2. **Delete the old "Tunes" workspace** (it has old data without proper groupId)
3. **Create a new "Tunes" workspace** with fresh tab groups
4. **Open it** and verify all 10 tabs appear in their groups
5. **Check console** for debug logs

The fix is **deployed and ready to test**! 🚀

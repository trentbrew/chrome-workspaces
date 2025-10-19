# SPACES - Workspace Manager for Chrome

A Chrome extension that replicates Microsoft Edge's Workspace feature with enhanced functionality including nested folders and search capabilities.

## Features

✨ **Core Functionality**
- 🗂️ **Workspace Management** - Save and organize your browser tabs into workspaces
- 📁 **Nested Folders** - Organize workspaces into folders and subfolders
- 🔍 **Search** - Quickly find workspaces by name
- 🎨 **Modern UI** - Built with Svelte 5, TailwindCSS, and DaisyUI
- 🌓 **Theme Support** - Light/dark theme toggle

## Installation

1. **Build the extension**
   ```bash
   pnpm install
   pnpm run build
   ```

2. **Load in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (top right)
   - Click "Load unpacked"
   - Select the `dist` folder from this project

3. **Open the extension**
   - Click the extension icon in your toolbar
   - Or use the keyboard shortcut (if configured)

## Usage

### Creating a Workspace

1. Click the **"New"** button in the header
2. Select **"New Workspace"**
3. Enter a name for your workspace
4. Click **"Create Workspace"**
   - This will save all currently open tabs to the workspace

### Creating a Folder

1. Click the **"New"** button
2. Select **"New Folder"**
3. Enter a name for your folder
4. Click **"Create Folder"**

### Switching Workspaces

- Click on any workspace in the list
- Your current tabs will be replaced with the workspace's saved tabs

### Managing Workspaces

**Right-click (or click the ⋮ menu) on any workspace or folder to:**
- **Rename** - Change the name
- **Save Current Tabs** (workspace only) - Update the workspace with your current tabs
- **Delete** - Remove the workspace/folder
  - Deleting a folder moves its contents to the parent level

### Search

- Use the search bar at the top to filter workspaces and folders
- Search results automatically expand folders to show matches

### Organizing with Folders

- **Drag and drop** functionality (coming soon)
- Folders can contain both workspaces and other folders
- Click a folder to expand/collapse its contents

## Architecture

### Tech Stack

- **Svelte 5** - UI framework with runes for reactive state
- **TypeScript** - Type safety
- **Vite** - Build tool
- **TailwindCSS** - Styling
- **DaisyUI** - Component library
- **Chrome Extension APIs** - Tabs, storage, and side panel APIs

### Project Structure

```
src/
├── lib/
│   ├── components/
│   │   ├── WorkspaceManager.svelte      # Main container
│   │   ├── WorkspaceHeader.svelte       # Header with actions
│   │   ├── SearchBar.svelte             # Search functionality
│   │   ├── WorkspaceTree.svelte         # Tree view
│   │   ├── WorkspaceTreeNode.svelte     # Individual tree nodes
│   │   ├── CreateWorkspaceModal.svelte  # Create workspace modal
│   │   ├── CreateFolderModal.svelte     # Create folder modal
│   │   ├── ContextMenu.svelte           # Right-click menu
│   │   ├── Nav.svelte                   # Bottom navigation
│   │   └── ThemeToggle.svelte           # Theme switcher
│   ├── services/
│   │   ├── storage.ts                   # Chrome storage API wrapper
│   │   ├── tabs.ts                      # Tab management
│   │   └── workspaces.ts                # Workspace & folder operations
│   ├── stores/
│   │   ├── workspace.svelte.ts          # Workspace state (Svelte 5 runes)
│   │   └── theme.ts                     # Theme state
│   └── types/
│       └── index.ts                     # TypeScript definitions
├── App.svelte                           # Root component
└── main.ts                              # Entry point
```

### Key Concepts

**Workspaces** - Collections of saved tabs
- Each workspace has a unique ID
- Contains an array of tabs (URL, title, favicon, etc.)
- Can belong to a folder or exist at root level

**Folders** - Organizational containers
- Can contain workspaces and other folders (nested)
- Track which items they contain via IDs
- Have an expanded/collapsed state

**Tree Structure** - Hierarchical display
- Built dynamically from the storage data
- Supports filtering via search
- Renders recursively for nested folders

## Data Storage

All data is stored in Chrome's local storage using the `chrome.storage.local` API:

```typescript
{
  workspaces: Record<string, Workspace>,
  folders: Record<string, Folder>,
  rootFolderIds: string[],
  rootWorkspaceIds: string[],
  activeWorkspaceId?: string
}
```

## Development

### Run Dev Server

```bash
pnpm run dev
```

### Build for Production

```bash
pnpm run build
```

### Type Checking

```bash
pnpm run check
```

## Future Enhancements

- [ ] Drag and drop reordering
- [ ] Workspace colors/icons
- [ ] Export/import workspaces
- [ ] Sync across devices
- [ ] Keyboard shortcuts
- [ ] Tab previews
- [ ] Workspace templates
- [ ] Statistics and analytics
- [ ] Tab grouping within workspaces

## Troubleshooting

**Extension not showing tabs**
- Make sure you've granted the necessary permissions
- Check that the extension has access to the tabs API

**Workspaces not saving**
- Check the browser console for errors
- Ensure Chrome storage isn't full

**Search not working**
- Clear the search field and try again
- Check that workspace names don't have special characters

## Contributing

Feel free to open issues or submit pull requests!

## License

MIT

# World Info Debugger Extension for SillyTavern

A powerful debugging extension that allows you to test text against World Info entries and visualize which entries are activated based on their keywords and triggers.

## Features

- ✅ **Visual Testing**: Test any text against your World Info lorebook entries
- ✅ **Highlighted Preview**: See exactly which parts of your text trigger World Info entries
- ✅ **Activation List**: View all activated entries with their matched keywords
- ✅ **Real-time Sync**: Automatically tracks the currently displayed lorebook
- ✅ **Click-to-Navigate**: Click on activated entries to scroll to them in the World Info editor
- ✅ **Performance Warnings**: Get notified if activation calculation takes too long
- ✅ **Auto/Manual Mode**: Choose between automatic testing or manual trigger

## Installation

1. Open SillyTavern → **Extensions** → **Install Extension**
2. Paste your `REPO_URL` and confirm to install
3. Restart or reload SillyTavern, then look for the 🔍 icon in World Info

## Compatibility

- SillyTavern ≥ 1.11 (release branch or newer)
- Modern browsers with ES6 module support
- No known conflicts with other extensions

## Usage

### Opening the Debugger

1. Navigate to the **World Info** screen in SillyTavern
2. Look for the **🔍 magnifying glass icon** next to the help icon
3. Click it to open/close the debugger panel

### Testing Text

1. **Enter text manually** in the text area, or
2. **Use quick actions**:
   - **Last Message**: Load the last user message from chat
   - **Context**: Load recent chat history (last 10 messages)
   - **Append**: Add the last message to existing text
   - **Reset**: Clear all text

3. The extension will show:
   - **Current lorebook name** at the top
   - **Highlighted preview** showing which text parts trigger entries
   - **List of activated entries** with matched keywords
   - **Performance warning** if calculation takes > 1 second

### Visual Feedback

- **Green highlighting** in the preview shows text that triggered World Info
- **Green border** on World Info entries indicates they were activated
- **Hover** over highlighted text to see which entries it triggered
- **Click** on an activated entry to scroll to it in the World Info list

### Auto Mode vs Manual Mode

- **Auto Mode** (default): Automatically tests text as you type (with 500ms debounce)
- **Manual Mode**: Click the "Test Text" button to run the test

## How It Works (Technical Implementation)

This extension follows a robust three-tier approach to retrieve World Info data, as specified in [task.md](task.md):

### 1. Primary Method: API Integration

The extension uses SillyTavern's internal API as the **source of truth**:

```javascript
POST /api/worldinfo/get
Body: { name: selectedLorebookName }
```

This provides:
- Complete lorebook data
- All entry UIDs, keys, regex patterns, and flags
- Secondary keys and selective logic settings

### 2. UI Synchronization

The extension monitors the World Info interface:

- Reads the selected lorebook from the `#world_info` dropdown
- Watches the World Info popup (`#world_popup_name_button`)
- Displays the current lorebook name in the debugger panel
- Uses this value as the payload for API calls

### 3. DOM Fallback

If the API fails or is unavailable, the extension falls back to reading directly from the DOM:

```javascript
document.querySelectorAll('.world_entry[uid]')
```

This extracts:
- Entry UIDs
- Keys and secondary keys
- Content and comments
- Flags (case sensitivity, whole word matching)

**Limitation**: DOM fallback may not have access to all advanced settings like selective logic.

### Recalculation Triggers

The extension automatically recalculates when:

- The lorebook dropdown selection changes
- World Info settings are updated (via SillyTavern events)
- The World Info editor popup is displayed or hidden
- You manually click "Test Text" in manual mode

## File Structure

```
world-info-debugger/
├── index.js                    # Extension entry point
├── manifest.json              # Extension metadata
├── style.css                  # All extension styles
├── README.md                  # This file
├── task.md                    # Implementation requirements
├── spec.md                    # Functional specification
├── core/
│   └── DebuggerCore.js       # Core matching logic
├── managers/
│   └── UIManager.js          # UI management
└── utils/
    ├── logger.js             # Logging utilities
    └── html.js               # HTML helper functions
```

## API Reference

### DebuggerCore

Main class for World Info matching logic.

#### Methods

- `loadCurrentLorebook()` - Load entries from the currently displayed lorebook
- `getCurrentLorebookName()` - Get the name of the current lorebook
- `getEntries()` - Get all loaded entries
- `testText(text)` - Test text against all entries and return activation results
- `getLastUserMessage()` - Get the last user message from chat
- `getCurrentContext()` - Get recent chat context

### UIManager

Manages the debugger user interface.

#### Methods

- `init()` - Initialize the UI and event listeners
- `togglePanel()` - Open/close the debugger panel

## Troubleshooting

### No entries showing as activated

- Ensure a lorebook is selected in the World Info dropdown
- Check that your test text contains the trigger keywords
- Verify that entries are not disabled in the World Info editor

### Performance warnings

If you see performance warnings (> 1 second calculation time):

- Reduce the number of active World Info entries
- Simplify complex regex patterns
- Consider using more specific triggers

### API errors

If the `/api/worldinfo/get` endpoint fails:

- The extension will automatically fall back to DOM reading
- Check the browser console for detailed error messages
- Ensure you're using a compatible version of SillyTavern

## Credits

Developed following the [task.md](task.md) requirements for robust lorebook retrieval and the [spec.md](spec.md) functional specification.

## License

MIT License. See [LICENSE](LICENSE).

## Contributing

Issues and PRs are welcome. Please keep pull requests small and focused on a single change.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.

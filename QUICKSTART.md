# Quick Start Guide: World Info Debugger

## Installation & Setup

1. **Locate your extensions folder**:
   ```
   SillyTavern/data/default-user/extensions/
   ```

2. **Verify the extension is present**:
   ```
   📁 world-info-debugger/
   ├── 📄 index.js
   ├── 📄 manifest.json
   ├── 📄 style.css
   ├── 📄 README.md
   ├── 📄 IMPLEMENTATION.md
   ├── 📄 task.md
   ├── 📄 spec.md
   ├── 📁 core/
   ├── 📁 managers/
   └── 📁 utils/
   ```

3. **Restart SillyTavern** or reload the page

4. **Verify installation**: Look for the 🔍 icon next to the help icon in World Info

---

## Basic Usage (5-Minute Tutorial)

### Step 1: Open World Info
- Click the **"World Info"** button in SillyTavern
- Make sure you have a lorebook selected

### Step 2: Open the Debugger
- Click the **🔍 magnifying glass icon** next to the help icon
- The debugger panel will slide in from the left

### Step 3: Test Your Text
- **Option A**: Type or paste text into the text area
- **Option B**: Click **"Last Message"** to load your last chat message
- **Option C**: Click **"Context"** to load recent chat history

### Step 4: See the Results
- **Preview section**: Text with green highlights shows triggered keywords
- **Results section**: List of activated entries
- **World Info list**: Activated entries have green borders

### Step 5: Interact
- **Hover** over highlighted text → See which entries it triggered
- **Click** an activated entry → Scroll to it in the World Info list

---

## Understanding the Interface

```
┌─────────────────────────────────────────────────────────┐
│ 🔍 World Info Debugger                              [X] │ ← Header
├─────────────────────────────────────────────────────────┤
│ Lorebook: My Fantasy World                             │ ← Current Lorebook
├─────────────────────────────────────────────────────────┤
│ Test Text:                                              │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ The wizard cast a spell...                          │ │ ← Input Area
│ └─────────────────────────────────────────────────────┘ │
│ [Last Message] [Context] [Append] [Reset]              │ ← Quick Actions
├─────────────────────────────────────────────────────────┤
│ ☑ Auto Mode     [ Test Text ]                          │ ← Mode Toggle
├─────────────────────────────────────────────────────────┤
│ Preview (Highlighted Triggers):                         │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ The wizard cast a spell...                          │ │ ← Preview
│ │      ^^^^^^         ^^^^^                           │ │   (highlighted)
│ └─────────────────────────────────────────────────────┘ │
├─────────────────────────────────────────────────────────┤
│ Activated Entries: 2                                    │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ 📝 Magic System                                     │ │
│ │    wizard, spell, magic                             │ │ ← Results List
│ │ 📝 Spellcasting Rules                               │ │   (clickable)
│ │    cast, spell                                      │ │
│ └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

---

## Common Use Cases

### Use Case 1: Testing New Entry Keywords

**Problem**: You created a new World Info entry and want to verify it triggers correctly.

**Solution**:
1. Open the debugger
2. Type a test message that should trigger the entry
3. Check if it appears in the "Activated Entries" list
4. If not, adjust your keywords and test again

---

### Use Case 2: Debugging Over-Triggering

**Problem**: Too many entries are activating in your chats.

**Solution**:
1. Load your last message using **"Last Message"**
2. See which entries activated in the results list
3. Review the highlighted text to understand why
4. Refine your keywords to be more specific

---

### Use Case 3: Testing Regex Patterns

**Problem**: You're using regex patterns and want to verify they work.

**Solution**:
1. Enter test text with various patterns
2. See if the regex triggers in the preview (green highlight)
3. Hover over highlights to confirm the right entry triggered
4. Adjust regex and re-test until perfect

---

### Use Case 4: Performance Optimization

**Problem**: World Info is slowing down your chats.

**Solution**:
1. Load a typical message using **"Context"**
2. Check if you see the performance warning (⚠️)
3. See which entries are activating
4. Disable less important entries or optimize regex patterns

---

## Tips & Tricks

### 💡 Tip 1: Use Auto Mode for Live Testing
- Keep Auto Mode enabled while editing entries
- Type in the debugger to see instant feedback
- Great for iterative refinement

### 💡 Tip 2: Combine Quick Actions
- Click **"Context"** to load chat history
- Click **"Append"** to add more test scenarios
- Build complex test cases incrementally

### 💡 Tip 3: Navigate Quickly
- Click on activated entries in the results list
- The World Info list will scroll to that entry
- Flash animation helps you spot it instantly

### 💡 Tip 4: Understand the Highlights
- **Green in preview** = Text that triggered an entry
- **Green border in World Info** = Entry was activated
- **Hover highlight** = Which entry this text triggered

### 💡 Tip 5: Test Different Lorebooks
- Switch lorebooks in the World Info dropdown
- The debugger will automatically reload
- Compare activation patterns across lorebooks

---

## Troubleshooting

### ❌ "None selected" shows as lorebook
**Cause**: No lorebook is selected in World Info  
**Fix**: Select a lorebook from the dropdown

### ❌ No entries are activating
**Cause**: Text doesn't contain trigger keywords  
**Fix**: Check your entry keywords match the test text

### ❌ Panel won't open
**Cause**: Extension not loaded  
**Fix**: Refresh page, check browser console for errors

### ❌ Performance warning appears
**Cause**: Too many entries or complex regex  
**Fix**: Disable some entries, simplify regex patterns

### ❌ Highlights don't appear in preview
**Cause**: Auto Mode is disabled  
**Fix**: Enable Auto Mode or click "Test Text"

---

## Keyboard Shortcuts

Currently, the extension doesn't have custom keyboard shortcuts, but you can use:

- **Tab**: Navigate between buttons
- **Enter**: Activate focused button
- **Esc**: (Future) Close panel

---

## Advanced Features

### Understanding Selective Logic

The extension correctly handles all World Info selective logic modes:

- **AND_ANY** (0): Primary key AND any secondary key
- **NOT_ALL** (1): Primary key AND NOT all secondary keys
- **NOT_ANY** (2): Primary key AND NOT any secondary key  
- **AND_ALL** (3): Primary key AND all secondary keys

### Understanding Match Modes

The extension respects all match settings:

- **Case Sensitive**: Matches exact case
- **Match Whole Words**: Only matches complete words
- **Regex Patterns**: Patterns wrapped in `/pattern/flags`

---

## Next Steps

After mastering the basics:

1. **Read [README.md](README.md)** for technical details
2. **Read [IMPLEMENTATION.md](IMPLEMENTATION.md)** for architecture
3. **Experiment** with complex test scenarios
4. **Optimize** your World Info for better performance

---

## Support & Feedback

For issues or suggestions:
- Check the browser console for error messages
- Verify your SillyTavern version is up to date
- Review the extension files for any modifications

Enjoy debugging your World Info! 🎉

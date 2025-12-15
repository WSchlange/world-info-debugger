/**
 * DebuggerCore - Core logic for World Info debugging
 * 
 * Handles the matching logic to determine which World Info entries
 * would be activated for a given input text.
 * 
 * ═══════════════════════════════════════════════════════════════
 * IMPLEMENTATION APPROACH (per task.md requirements):
 * ═══════════════════════════════════════════════════════════════
 * 
 * 1. PRIMARY METHOD: /api/worldinfo/get API
 *    - Mirrors SillyTavern's internal API (source of truth)
 *    - Fetches lorebook data by name via POST to /api/worldinfo/get
 *    - Provides complete entry data including UIDs, keys, regex, flags
 * 
 * 2. UI SYNC: Read selected lorebook from World Info dropdown
 *    - Query #world_info select element or #world_popup_name_button
 *    - Display lorebook name in debugger panel
 *    - Use this value as payload for API call
 * 
 * 3. FALLBACK: DOM-based entry extraction
 *    - If API fails or returns no data
 *    - Read .world_entry[uid] elements from World Info editor
 *    - Extract uid, keys, content, and flags from DOM
 *    - Limitation: may not have access to all regex/flags
 * 
 * 4. RECALCULATION TRIGGERS:
 *    - Lorebook dropdown selection change (#world_info)
 *    - World Info settings updated (eventSource)
 *    - World editor popup display changes
 *    - Never cache across lorebooks
 * 
 * See task.md for complete requirements and rationale.
 * ═══════════════════════════════════════════════════════════════
 */

import { Logger } from '../utils/logger.js';

export class DebuggerCore {
    constructor(context) {
        this.context = context;
        this._currentLorebook = null;
        this._currentLorebookName = null;
        this._entries = [];
    }
    
    /**
     * Get the currently displayed lorebook name
     * @returns {string|null}
     */
    getCurrentLorebookName() {
        return this._currentLorebookName;
    }
    
    /**
     * Get the current lorebook entries
     * @returns {Array}
     */
    getEntries() {
        return this._entries;
    }
    
    /**
     * Load entries from the currently displayed lorebook
     * @returns {Promise<boolean>} Whether loading was successful
     */
    async loadCurrentLorebook() {
        try {
            // Get the currently edited lorebook from the UI
            const selectedWorldName = this._getSelectedWorldName();
            
            if (!selectedWorldName) {
                Logger.debug('No lorebook currently selected');
                this._currentLorebookName = null;
                this._currentLorebook = null;
                this._entries = [];
                return false;
            }
            
            // Primary method: Load via API (source of truth)
            const lorebookData = await this._loadLorebookData(selectedWorldName);
            
            if (!lorebookData || !lorebookData.entries) {
                Logger.warn('API failed to load lorebook data for:', selectedWorldName);
                Logger.info('Attempting DOM fallback method...');
                
                // Fallback: Read from DOM
                const domEntries = this._loadEntriesFromDOM();
                
                if (domEntries.length > 0) {
                    this._currentLorebookName = selectedWorldName;
                    this._currentLorebook = { name: selectedWorldName, entries: domEntries };
                    this._entries = domEntries;
                    Logger.info('Loaded', domEntries.length, 'entries from DOM fallback');
                    return true;
                }
                
                this._currentLorebookName = null;
                this._currentLorebook = null;
                this._entries = [];
                return false;
            }
            
            this._currentLorebookName = selectedWorldName;
            this._currentLorebook = lorebookData;
            this._entries = Object.values(lorebookData.entries).filter(e => e && typeof e === 'object');
            
            Logger.info('Loaded lorebook:', selectedWorldName, 'with', this._entries.length, 'entries');
            return true;
        } catch (error) {
            Logger.error('Failed to load current lorebook:', error);
            
            // Fallback to DOM on exception
            try {
                const selectedWorldName = this._getSelectedWorldName();
                if (selectedWorldName) {
                    const domEntries = this._loadEntriesFromDOM();
                    if (domEntries.length > 0) {
                        this._currentLorebookName = selectedWorldName;
                        this._currentLorebook = { name: selectedWorldName, entries: domEntries };
                        this._entries = domEntries;
                        Logger.info('Exception recovery: Loaded', domEntries.length, 'entries from DOM');
                        return true;
                    }
                }
            } catch (fallbackError) {
                Logger.error('DOM fallback also failed:', fallbackError);
            }
            
            this._currentLorebookName = null;
            this._currentLorebook = null;
            this._entries = [];
            return false;
        }
    }
    
    /**
     * Get the selected world name from the UI
     * @private
     */
    _getSelectedWorldName() {
        Logger.debug('[DebuggerCore] Attempting to get selected world name...');
        
        // 1) Preferred: World Info editor select (native select)
        const editorSelect = document.querySelector('#world_editor_select');
        if (editorSelect?.selectedOptions?.length) {
            const option = editorSelect.selectedOptions[0];
            const editorName = option.textContent?.trim();
            if (editorName) {
                Logger.info('[DebuggerCore] Selected world from editor select: %s', editorName);
                return editorName;
            }
            Logger.debug('[DebuggerCore] Editor select present but selected option has no text');
        } else {
            Logger.debug('[DebuggerCore] Editor select not present or no selected options');
        }
        
        // 2) select2-rendered text (shown in the editor dropdown)
        const select2Rendered = document.querySelector('#select2-world_editor_select-container');
        const select2Name = select2Rendered?.textContent?.trim();
        if (select2Name) {
            Logger.info('[DebuggerCore] Selected world from select2 container: %s', select2Name);
            return select2Name;
        } else {
            Logger.debug('[DebuggerCore] select2 container missing or empty');
        }
        
        // 3) World editor popup name button (fallback when popup is open)
        const worldPopup = document.querySelector('#world_editor_popup');
        if (worldPopup && worldPopup.style.display !== 'none') {
            Logger.debug('[DebuggerCore] World editor popup is open');
            const nameButton = worldPopup.querySelector('#world_popup_name_button');
            if (nameButton) {
                const name = nameButton.textContent?.trim() || null;
                if (name) {
                    Logger.info('[DebuggerCore] Selected world from popup button: %s', name);
                    return name;
                }
                Logger.debug('[DebuggerCore] Popup button exists but has no text');
            }
            Logger.debug('[DebuggerCore] Popup name button not found');
        }
        
        // 4) Last resort: global world_info select (may include "Active World(s) for all chats")
        const worldSelect = document.querySelector('#world_info');
        Logger.debug('[DebuggerCore] World select element found: %s', !!worldSelect);
        
        if (worldSelect) {
            const selectedOptions = Array.from(worldSelect.selectedOptions || []);
            for (const option of selectedOptions) {
                if (option.value && option.value.trim()) {
                    Logger.info('[DebuggerCore] Selected world from world_info select: %s', option.value);
                    return option.value;
                }
            }
            if (worldSelect.value && worldSelect.value.trim()) {
                Logger.info('[DebuggerCore] Selected world (single value) from world_info select: %s', worldSelect.value);
                return worldSelect.value;
            }
            Logger.debug('[DebuggerCore] world_info select present but no usable value');
        }
        
        Logger.warn('[DebuggerCore] No lorebook currently selected (all selection sources empty)');
        return null;
    }
    
    /**
     * Load lorebook data by name
     * @private
     */
    async _loadLorebookData(name) {
        try {
            const response = await fetch('/api/worldinfo/get', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...this.context.getRequestHeaders?.() || {}
                },
                body: JSON.stringify({ name })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            
            return await response.json();
        } catch (error) {
            Logger.error('Failed to fetch lorebook data:', error);
            return null;
        }
    }
    
    /**
     * Fallback method: Load entries by reading the DOM
     * This reads World Info entries from the currently visible World Info editor
     * @private
     * @returns {Array} Array of entry objects extracted from DOM
     */
    _loadEntriesFromDOM() {
        Logger.debug('[DOM Fallback] Attempting to read entries from World Info editor...');
        
        const entries = [];
        
        // Query all visible World Info entries in the editor popup list first
        let entryElements = document.querySelectorAll('#world_popup_entries_list .world_entry[uid]');
        Logger.debug('[DOM Fallback] Using popup entries list selector, found count: %d', entryElements.length);
        
        // Fallback to any world_entry if popup is not present
        if (!entryElements.length) {
            entryElements = document.querySelectorAll('.world_entry[uid]');
            Logger.debug('[DOM Fallback] Popup list empty; falling back to all world_entry nodes, found count: %d', entryElements.length);
        }
        
        Logger.debug('[DOM Fallback] Found', entryElements.length, 'entry elements');
        
        entryElements.forEach((entryEl, index) => {
            try {
                const uid = entryEl.getAttribute('uid');
                
                if (!uid) {
                    Logger.warn('[DOM Fallback] Entry missing uid attribute, skipping');
                    return;
                }
                
                // Extract entry data from DOM
                const commentEl = entryEl.querySelector('.world_entry_form_comment');
                const comment = commentEl?.value || commentEl?.textContent || `Entry ${uid}`;
                
                const contentEl = entryEl.querySelector('.world_entry_form_content');
                const content = contentEl?.value || contentEl?.textContent || '';
                
                // Try to get keys from textarea
                const keysEl = entryEl.querySelector('.world_entry_form_key');
                const keysText = keysEl?.value || keysEl?.textContent || '';
                const keys = keysText
                    .split(',')
                    .map(k => k.trim())
                    .filter(k => k.length > 0);
                
                // Try to get secondary keys
                const secondaryKeysEl = entryEl.querySelector('.world_entry_form_keysecondary');
                const secondaryKeysText = secondaryKeysEl?.value || secondaryKeysEl?.textContent || '';
                const secondaryKeys = secondaryKeysText
                    .split(',')
                    .map(k => k.trim())
                    .filter(k => k.length > 0);
                
                // Check if entry is disabled (has class 'disabled' or checkbox unchecked)
                const disabledCheckbox = entryEl.querySelector('.world_entry_disable');
                const disable = disabledCheckbox?.checked || entryEl.classList.contains('disabled') || false;
                
                // Extract other flags if possible
                const caseSensitiveCheckbox = entryEl.querySelector('.world_entry_case_sensitive');
                const caseSensitive = caseSensitiveCheckbox?.checked || false;
                
                const matchWholeWordsCheckbox = entryEl.querySelector('.world_entry_match_whole_words');
                const matchWholeWords = matchWholeWordsCheckbox?.checked || false;
                
                // Create entry object
                const entry = {
                    uid: Number(uid) || uid,
                    comment,
                    content,
                    key: keys,
                    keysecondary: secondaryKeys,
                    disable,
                    caseSensitive,
                    matchWholeWords,
                    selectiveLogic: 0 // Default to AND_ANY, we can't easily extract this from DOM
                };
                
                entries.push(entry);
                Logger.debug('[DOM Fallback] Extracted entry:', uid, '-', comment);
                
            } catch (error) {
                Logger.warn('[DOM Fallback] Failed to extract entry data:', error);
            }
        });
        
        Logger.info('[DOM Fallback] Successfully extracted', entries.length, 'entries from DOM');
        
        return entries;
    }
    
    /**
     * Test text against all entries and return activation results
     * @param {string} text - The text to test
     * @returns {Object} Result with activated entries and match details
     */
    testText(text) {
        const startTime = performance.now();
        
        if (!text || !this._entries.length) {
            return {
                activatedEntries: [],
                matchDetails: [],
                text: text,
                duration: 0
            };
        }
        
        const activatedEntries = [];
        const matchDetails = [];
        
        for (const entry of this._entries) {
            if (!entry || entry.disable) continue;
            
            const result = this._testEntryAgainstText(entry, text);
            
            if (result.activated) {
                activatedEntries.push({
                    uid: entry.uid,
                    comment: entry.comment || `Entry ${entry.uid}`,
                    content: entry.content,
                    keys: entry.key,
                    secondaryKeys: entry.keysecondary,
                    matchedKeys: result.matchedKeys,
                    matchPositions: result.matchPositions
                });
                
                matchDetails.push({
                    uid: entry.uid,
                    positions: result.matchPositions
                });
            }
        }
        
        const duration = performance.now() - startTime;
        
        return {
            activatedEntries,
            matchDetails,
            text,
            duration
        };
    }
    
    /**
     * Test a single entry against the text
     * @private
     */
    _testEntryAgainstText(entry, text) {
        const keys = Array.isArray(entry.key) ? entry.key : [];
        const secondaryKeys = Array.isArray(entry.keysecondary) ? entry.keysecondary : [];
        const selectiveLogic = entry.selectiveLogic ?? 0;
        
        // Get entry-specific settings or fall back to globals
        const caseSensitive = entry.caseSensitive ?? false;
        const matchWholeWords = entry.matchWholeWords ?? false;
        
        const matchedKeys = [];
        const matchPositions = [];
        
        // Test primary keys
        let primaryMatches = 0;
        for (const key of keys) {
            if (!key) continue;
            
            const positions = this._findKeyInText(key, text, { caseSensitive, matchWholeWords });
            if (positions.length > 0) {
                primaryMatches++;
                matchedKeys.push(key);
                matchPositions.push(...positions.map(p => ({ ...p, key })));
            }
        }
        
        // No primary keys matched = not activated
        if (primaryMatches === 0 && keys.length > 0) {
            return { activated: false, matchedKeys: [], matchPositions: [] };
        }
        
        // If no secondary keys, activation depends only on primary
        if (secondaryKeys.length === 0) {
            return {
                activated: primaryMatches > 0 || keys.length === 0,
                matchedKeys,
                matchPositions
            };
        }
        
        // Test secondary keys
        let secondaryMatches = 0;
        for (const key of secondaryKeys) {
            if (!key) continue;
            
            const positions = this._findKeyInText(key, text, { caseSensitive, matchWholeWords });
            if (positions.length > 0) {
                secondaryMatches++;
                matchedKeys.push(key);
                matchPositions.push(...positions.map(p => ({ ...p, key, secondary: true })));
            }
        }
        
        // Apply selective logic
        // 0 = AND_ANY: Primary AND any secondary
        // 1 = NOT_ALL: Primary AND NOT all secondary
        // 2 = NOT_ANY: Primary AND NOT any secondary
        // 3 = AND_ALL: Primary AND all secondary
        
        let activated = false;
        
        switch (selectiveLogic) {
            case 0: // AND_ANY
                activated = primaryMatches > 0 && secondaryMatches > 0;
                break;
            case 1: // NOT_ALL
                activated = primaryMatches > 0 && secondaryMatches < secondaryKeys.length;
                break;
            case 2: // NOT_ANY
                activated = primaryMatches > 0 && secondaryMatches === 0;
                break;
            case 3: // AND_ALL
                activated = primaryMatches > 0 && secondaryMatches === secondaryKeys.length;
                break;
            default:
                activated = primaryMatches > 0;
        }
        
        return { activated, matchedKeys, matchPositions };
    }
    
    /**
     * Find all positions of a key in text
     * @private
     */
    _findKeyInText(key, text, options = {}) {
        const { caseSensitive = false, matchWholeWords = false } = options;
        const positions = [];
        
        // Check if it's a regex pattern (starts and ends with /)
        const regexMatch = key.match(/^\/(.+)\/([gimsuy]*)$/);
        
        if (regexMatch) {
            try {
                let flags = regexMatch[2] || '';
                if (!flags.includes('g')) flags += 'g';
                if (!caseSensitive && !flags.includes('i')) flags += 'i';
                
                const regex = new RegExp(regexMatch[1], flags);
                let match;
                
                while ((match = regex.exec(text)) !== null) {
                    positions.push({
                        start: match.index,
                        end: match.index + match[0].length,
                        matchedText: match[0]
                    });
                    
                    // Prevent infinite loop for zero-length matches
                    if (match[0].length === 0) regex.lastIndex++;
                }
            } catch (e) {
                Logger.warn('Invalid regex pattern:', key, e);
            }
        } else {
            // Plain text matching
            const searchText = caseSensitive ? text : text.toLowerCase();
            const searchKey = caseSensitive ? key : key.toLowerCase();
            
            if (matchWholeWords) {
                // Word boundary matching
                const escapedKey = searchKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const regex = new RegExp(`(?:^|\\W)(${escapedKey})(?:$|\\W)`, caseSensitive ? 'g' : 'gi');
                let match;
                
                while ((match = regex.exec(text)) !== null) {
                    const keyStart = match.index + match[0].indexOf(match[1]);
                    positions.push({
                        start: keyStart,
                        end: keyStart + match[1].length,
                        matchedText: match[1]
                    });
                }
            } else {
                // Simple substring matching
                let startIndex = 0;
                let index;
                
                while ((index = searchText.indexOf(searchKey, startIndex)) !== -1) {
                    positions.push({
                        start: index,
                        end: index + key.length,
                        matchedText: text.substring(index, index + key.length)
                    });
                    startIndex = index + 1;
                }
            }
        }
        
        return positions;
    }
    
    /**
     * Get the last user message from chat
     * @returns {string}
     */
    getLastUserMessage() {
        try {
            const chat = this.context.chat || [];
            for (let i = chat.length - 1; i >= 0; i--) {
                if (chat[i].is_user && chat[i].mes) {
                    return chat[i].mes;
                }
            }
        } catch (e) {
            Logger.warn('Failed to get last user message:', e);
        }
        return '';
    }
    
    /**
     * Get the current context (recent chat messages)
     * @returns {string}
     */
    getCurrentContext() {
        try {
            const chat = this.context.chat || [];
            const depth = 10; // Get last 10 messages
            const messages = chat.slice(-depth);
            
            return messages
                .map(m => {
                    const name = m.is_user ? 'User' : (m.name || 'Assistant');
                    return `${name}: ${m.mes || ''}`;
                })
                .join('\n\n');
        } catch (e) {
            Logger.warn('Failed to get current context:', e);
        }
        return '';
    }
}

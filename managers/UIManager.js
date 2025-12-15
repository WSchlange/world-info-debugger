/**
 * UIManager - Manages the World Info Debugger UI
 */

import { Logger } from '../utils/logger.js';
import { escapeHtml } from '../utils/html.js';

const PANEL_ID = 'wi-debugger-panel';
const BUTTON_ID = 'wi-debugger-button';
const DEBOUNCE_MS = 500;
const PERFORMANCE_WARNING_MS = 1000;

export class UIManager {
    constructor(debuggerCore, context) {
        this.debuggerCore = debuggerCore;
        this.context = context;
        this.isAutoMode = true;
        this.isPanelOpen = false;
        this._debounceTimer = null;
        this._lastTestResult = null;
        this._readyToHighlight = false; // gating highlights until refresh or lorebook change
    }
    
    /**
     * Initialize the UI
     */
    init() {
        this._injectDebuggerButton();
        this._createPanel();
        this._observeLorebookChanges();
    }
    
    /**
     * Inject the debugger button next to the help icon in World Info
     * @private
     */
    _injectDebuggerButton() {
        // Wait for the World Info UI to be ready
        const checkInterval = setInterval(() => {
            const helpIcon = document.querySelector('#WorldInfo .notes-link');
            
            if (helpIcon && !document.getElementById(BUTTON_ID)) {
                const button = document.createElement('span');
                button.id = BUTTON_ID;
                button.className = 'fa-solid fa-magnifying-glass-chart wi-debugger-btn';
                button.title = 'World Info Debugger';
                button.style.cursor = 'pointer';
                button.style.marginLeft = '5px';
                
                button.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.togglePanel();
                });
                
                helpIcon.insertAdjacentElement('afterend', button);
                Logger.info('Debugger button injected');
                clearInterval(checkInterval);
            }
        }, 500);
        
        // Stop checking after 30 seconds
        setTimeout(() => clearInterval(checkInterval), 30000);
    }
    
    /**
     * Create the debugger side panel
     * @private
     */
    _createPanel() {
        if (document.getElementById(PANEL_ID)) return;
        
        const panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.className = 'wi-debugger-panel';
        panel.innerHTML = this._getPanelHtml();
        
        document.body.appendChild(panel);
        this._attachPanelListeners(panel);
    }
    
    /**
     * Get panel HTML
     * @private
     */
    _getPanelHtml() {
        return `
            <div class="wi-debugger-header">
                <div class="wi-debugger-title">
                    <span class="fa-solid fa-magnifying-glass-chart"></span>
                    World Info Debugger
                </div>
                <button class="wi-debugger-close" title="Close">
                    <span class="fa-solid fa-xmark"></span>
                </button>
            </div>
            
            <div class="wi-debugger-lorebook-name">
                <span class="label">Lorebook:</span>
                <span class="name">None selected</span>
                <button id="wi-debugger-refresh" class="menu_button" title="Refresh lorebook" style="margin-left:8px; padding:4px 8px; font-size:11px;">
                    <span class="fa-solid fa-rotate"></span> Refresh
                </button>
            </div>
            
            <div class="wi-debugger-body">
                <div class="wi-debugger-input-section">
                    <label>Test Text:</label>
                    <textarea 
                        id="wi-debugger-input" 
                        placeholder="Paste or write text here to test World Info activation..."
                        rows="6"
                    ></textarea>
                    
                    <div class="wi-debugger-utilities">
                        <button id="wi-debugger-use-last-user" class="menu_button" title="Use last user message">
                            <span class="fa-solid fa-user"></span> Last Message
                        </button>
                        <button id="wi-debugger-use-context" class="menu_button" title="Use current context">
                            <span class="fa-solid fa-comments"></span> Context
                        </button>
                        <button id="wi-debugger-append" class="menu_button" title="Append to text">
                            <span class="fa-solid fa-plus"></span> Append
                        </button>
                        <button id="wi-debugger-reset" class="menu_button" title="Clear text">
                            <span class="fa-solid fa-eraser"></span> Reset
                        </button>
                    </div>
                </div>
                
                <div class="wi-debugger-mode-section">
                    <label class="checkbox_label">
                        <input type="checkbox" id="wi-debugger-auto" checked>
                        <span>Auto Mode</span>
                    </label>
                    <button id="wi-debugger-test" class="menu_button" style="display: none;">
                        <span class="fa-solid fa-play"></span> Test Text
                    </button>
                </div>
                
                <div class="wi-debugger-warning" style="display: none;">
                    <span class="fa-solid fa-triangle-exclamation"></span>
                    <span class="message">Calculation exceeds 1s. Consider disabling some World Info entries.</span>
                </div>
                
                <div class="wi-debugger-preview-section">
                    <label>Preview (Highlighted Triggers):</label>
                    <div id="wi-debugger-preview" class="wi-debugger-preview">
                        <span class="placeholder">Enter text above to see highlighted triggers</span>
                    </div>
                </div>
                
                <div class="wi-debugger-results-section">
                    <label>Activated Entries: <span id="wi-debugger-count">0</span></label>
                    <div id="wi-debugger-results" class="wi-debugger-results">
                        <span class="placeholder">No entries activated</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    /**
     * Attach event listeners to panel elements
     * @private
     */
    _attachPanelListeners(panel) {
        // Close button
        panel.querySelector('.wi-debugger-close').addEventListener('click', () => {
            this.togglePanel();
        });
        
        // Input text change
        const input = panel.querySelector('#wi-debugger-input');
        input.addEventListener('input', () => {
            this._onInputChange();
        });
        
        // Auto mode toggle
        const autoCheckbox = panel.querySelector('#wi-debugger-auto');
        const testButton = panel.querySelector('#wi-debugger-test');
        
        autoCheckbox.addEventListener('change', () => {
            this.isAutoMode = autoCheckbox.checked;
            testButton.style.display = this.isAutoMode ? 'none' : '';
            
            if (this.isAutoMode) {
                this._runTest();
            }
        });
        
        // Test button (manual mode)
        testButton.addEventListener('click', () => {
            this._runTest();
        });
        
        // Utility buttons
        panel.querySelector('#wi-debugger-use-last-user').addEventListener('click', () => {
            input.value = this.debuggerCore.getLastUserMessage();
            this._onInputChange();
        });
        
        panel.querySelector('#wi-debugger-use-context').addEventListener('click', () => {
            input.value = this.debuggerCore.getCurrentContext();
            this._onInputChange();
        });
        
        panel.querySelector('#wi-debugger-append').addEventListener('click', () => {
            const lastMsg = this.debuggerCore.getLastUserMessage();
            if (lastMsg) {
                input.value = input.value + (input.value ? '\n\n' : '') + lastMsg;
                this._onInputChange();
            }
        });
        
        panel.querySelector('#wi-debugger-reset').addEventListener('click', () => {
            input.value = '';
            this._onInputChange();
        });

        // Refresh button: ensure we latch onto current lorebook selection before highlighting
        panel.querySelector('#wi-debugger-refresh').addEventListener('click', async () => {
            Logger.info('[UIManager] Refresh button clicked');
            this._readyToHighlight = true;
            await this._runTest();
        });
    }
    
    /**
     * Handle input text change with debounce
     * @private
     */
    _onInputChange() {
        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
        }
        
        if (this.isAutoMode) {
            this._debounceTimer = setTimeout(() => {
                this._runTest();
            }, DEBOUNCE_MS);
        }
    }
    
    /**
     * Run the test against current input
     * @private
     */
    async _runTest() {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;

        if (!this._readyToHighlight) {
            Logger.debug('[UIManager] Highlight skipped: waiting for refresh or lorebook change');
            return;
        }
        
        const input = panel.querySelector('#wi-debugger-input');
        const text = input.value;
        
        Logger.debug('[UIManager] Running test with text length: %d', text?.length || 0);
        
        // Load current lorebook if needed
        const loaded = await this.debuggerCore.loadCurrentLorebook();
        Logger.debug('[UIManager] Lorebook loaded: %s', loaded);
        
        this._updateLorebookName();

        // If text is empty, reuse last result if available; otherwise clear the UI explicitly
        if (!text || text.trim().length === 0) {
            if (this._lastTestResult) {
                Logger.debug('[UIManager] No text provided; reapplying last test result');
                this._updatePreview(this._lastTestResult.text, this._lastTestResult.matchDetails);
                this._updateResults(this._lastTestResult.activatedEntries);
                this._highlightWorldInfoEntries(this._lastTestResult.activatedEntries);
                return;
            }
            Logger.debug('[UIManager] No text provided and no previous result; clearing preview/results/highlights');
            this._updatePreview('', []);
            this._updateResults([]);
            this._highlightWorldInfoEntries([]);
            return;
        }

        // Run the test
        const result = this.debuggerCore.testText(text);
        this._lastTestResult = result;
        
        Logger.debug('[UIManager] Test completed: %d entries activated, duration: %dms', 
            result.activatedEntries.length, result.duration);
        
        // Show performance warning if needed
        const warning = panel.querySelector('.wi-debugger-warning');
        if (result.duration > PERFORMANCE_WARNING_MS) {
            warning.style.display = '';
        } else {
            warning.style.display = 'none';
        }
        
        // Update preview with highlights
        this._updatePreview(text, result.matchDetails);
        
        // Update results list
        this._updateResults(result.activatedEntries);
        
        // Highlight entries in the World Info list
        this._highlightWorldInfoEntries(result.activatedEntries);
    }
    
    /**
     * Update the lorebook name display
     * @private
     */
    _updateLorebookName() {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        
        const nameEl = panel.querySelector('.wi-debugger-lorebook-name .name');
        const lorebookName = this.debuggerCore.getCurrentLorebookName();
        nameEl.textContent = lorebookName || 'None selected';
    }
    
    /**
     * Update the preview with highlighted text
     * @private
     */
    _updatePreview(text, matchDetails) {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        
        const preview = panel.querySelector('#wi-debugger-preview');
        
        if (!text) {
            preview.innerHTML = '<span class="placeholder">Enter text above to see highlighted triggers</span>';
            return;
        }
        
        if (matchDetails.length === 0) {
            preview.innerHTML = escapeHtml(text);
            return;
        }
        
        // Collect all match positions
        const allPositions = [];
        for (const detail of matchDetails) {
            for (const pos of detail.positions) {
                allPositions.push({
                    ...pos,
                    uid: detail.uid
                });
            }
        }
        
        // Sort by start position
        allPositions.sort((a, b) => a.start - b.start);
        
        // Merge overlapping positions
        const mergedPositions = this._mergeOverlappingPositions(allPositions);
        
        // Build highlighted HTML
        let html = '';
        let lastEnd = 0;
        
        for (const pos of mergedPositions) {
            // Text before this highlight
            if (pos.start > lastEnd) {
                html += escapeHtml(text.substring(lastEnd, pos.start));
            }
            
            // Highlighted text
            const highlightedText = text.substring(pos.start, pos.end);
            const uids = pos.uids.join(',');
            html += `<span class="wi-highlight" data-uids="${uids}">${escapeHtml(highlightedText)}</span>`;
            
            lastEnd = pos.end;
        }
        
        // Remaining text
        if (lastEnd < text.length) {
            html += escapeHtml(text.substring(lastEnd));
        }
        
        preview.innerHTML = html;
        
        // Add hover listeners for tooltips
        this._attachHighlightListeners(preview);
    }
    
    /**
     * Merge overlapping positions
     * @private
     */
    _mergeOverlappingPositions(positions) {
        if (positions.length === 0) return [];
        
        const merged = [];
        let current = { ...positions[0], uids: [positions[0].uid] };
        
        for (let i = 1; i < positions.length; i++) {
            const pos = positions[i];
            
            if (pos.start <= current.end) {
                // Overlapping, merge
                current.end = Math.max(current.end, pos.end);
                if (!current.uids.includes(pos.uid)) {
                    current.uids.push(pos.uid);
                }
            } else {
                // No overlap, push current and start new
                merged.push(current);
                current = { ...pos, uids: [pos.uid] };
            }
        }
        
        merged.push(current);
        return merged;
    }
    
    /**
     * Attach hover listeners to highlighted text
     * @private
     */
    _attachHighlightListeners(preview) {
        const highlights = preview.querySelectorAll('.wi-highlight');
        
        highlights.forEach(el => {
            el.addEventListener('mouseenter', (e) => {
                this._showTooltip(e, el);
                this._accentRelatedEntries(el.dataset.uids);
            });
            
            el.addEventListener('mouseleave', () => {
                this._hideTooltip();
                this._clearAccentedEntries();
            });
        });
    }
    
    /**
     * Show tooltip with entry names
     * @private
     */
    _showTooltip(event, element) {
        const uids = element.dataset.uids.split(',').map(Number);
        const entries = this._lastTestResult?.activatedEntries?.filter(e => uids.includes(e.uid)) || [];
        
        if (entries.length === 0) return;
        
        let tooltip = document.getElementById('wi-debugger-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.id = 'wi-debugger-tooltip';
            tooltip.className = 'wi-debugger-tooltip';
            document.body.appendChild(tooltip);
        }
        
        tooltip.innerHTML = entries.map(e => escapeHtml(e.comment || `Entry ${e.uid}`)).join('<br>');
        tooltip.style.display = 'block';
        
        // Position near the cursor
        const rect = element.getBoundingClientRect();
        tooltip.style.left = `${rect.left}px`;
        tooltip.style.top = `${rect.bottom + 5}px`;
    }
    
    /**
     * Hide tooltip
     * @private
     */
    _hideTooltip() {
        const tooltip = document.getElementById('wi-debugger-tooltip');
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    }
    
    /**
     * Accent related entries in the World Info list
     * @private
     */
    _accentRelatedEntries(uidString) {
        const uids = uidString.split(',');
        uids.forEach(uid => {
            const entry = document.querySelector(`#world_popup_entries_list .world_entry[uid="${uid}"]`) ||
                document.querySelector(`.world_entry[uid="${uid}"]`);
            if (entry) {
                entry.classList.add('wi-debugger-accented');
            }
        });
    }
    
    /**
     * Clear accented entries
     * @private
     */
    _clearAccentedEntries() {
        const accented = document.querySelectorAll('#world_popup_entries_list .world_entry.wi-debugger-accented, .world_entry.wi-debugger-accented');
        accented.forEach(el => {
            el.classList.remove('wi-debugger-accented');
        });
    }
    
    /**
     * Update the results list
     * @private
     */
    _updateResults(activatedEntries) {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        
        const results = panel.querySelector('#wi-debugger-results');
        const countEl = panel.querySelector('#wi-debugger-count');
        
        countEl.textContent = activatedEntries.length;
        
        if (activatedEntries.length === 0) {
            results.innerHTML = '<span class="placeholder">No entries activated</span>';
            return;
        }
        
        results.innerHTML = activatedEntries.map(entry => `
            <div class="wi-debugger-result-item" data-uid="${entry.uid}">
                <span class="name">${escapeHtml(entry.comment || `Entry ${entry.uid}`)}</span>
                <span class="keys">${escapeHtml(entry.matchedKeys.join(', '))}</span>
            </div>
        `).join('');
        
        // Add click listener to scroll to entry
        results.querySelectorAll('.wi-debugger-result-item').forEach(item => {
            item.addEventListener('click', () => {
                const uid = item.dataset.uid;
                const entry = document.querySelector(`#world_popup_entries_list .world_entry[uid="${uid}"]`) ||
                    document.querySelector(`.world_entry[uid="${uid}"]`);
                if (entry) {
                    entry.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    entry.classList.add('wi-debugger-flash');
                    setTimeout(() => entry.classList.remove('wi-debugger-flash'), 1000);
                }
            });
        });
    }
    
    /**
     * Highlight activated entries in the World Info list
     * @private
     */
    _highlightWorldInfoEntries(activatedEntries) {
        // Clear previous highlights
        const highlighted = document.querySelectorAll('#world_popup_entries_list .world_entry.wi-debugger-activated, .world_entry.wi-debugger-activated');
        highlighted.forEach(el => {
            el.classList.remove('wi-debugger-activated');
        });
        
        // Add new highlights
        const activatedUids = new Set(activatedEntries.map(e => String(e.uid)));

        const entryNodes = document.querySelectorAll('#world_popup_entries_list .world_entry, .world_entry');
        entryNodes.forEach(el => {
            const uid = el.getAttribute('uid');
            if (activatedUids.has(uid)) {
                el.classList.add('wi-debugger-activated');
            }
        });
    }
    
    /**
     * Toggle panel visibility
     */
    togglePanel() {
        const panel = document.getElementById(PANEL_ID);
        if (!panel) return;
        
        this.isPanelOpen = !this.isPanelOpen;
        panel.classList.toggle('open', this.isPanelOpen);
        
        if (this.isPanelOpen) {
            this._onPanelOpen();
        } else {
            this._onPanelClose();
        }
    }
    
    /**
     * Handle panel open
     * @private
     */
    async _onPanelOpen() {
        Logger.info('[UIManager] Panel opened');

        // Reset readiness; user must refresh or change lorebook to start highlighting
        this._readyToHighlight = false;
        Logger.debug('[UIManager] Waiting for refresh or lorebook selection before highlighting');
        this._updateLorebookName();
    }
    
    /**
     * Handle panel close
     * @private
     */
    _onPanelClose() {
        // Clear highlights in World Info list
        document.querySelectorAll('#world_popup_entries_list .world_entry.wi-debugger-activated, .world_entry.wi-debugger-activated').forEach(el => {
            el.classList.remove('wi-debugger-activated');
        });
        
        this._hideTooltip();
        this._clearAccentedEntries();
    }
    
    /**
     * Observe changes to the displayed lorebook
     * @private
     */
    _observeLorebookChanges() {
        Logger.info('[UIManager] Setting up lorebook change observers');
        
        // Watch for changes to the World Info select
        const worldSelect = document.querySelector('#world_info');
        if (worldSelect) {
            Logger.debug('[UIManager] Found world_info select element');
            worldSelect.addEventListener('change', () => {
                Logger.info('[Event] World Info select changed');
                if (this.isPanelOpen) {
                    setTimeout(() => {
                        this._runTest();
                    }, 100);
                }
            });
        } else {
            Logger.warn('[UIManager] World Info select element not found');
        }

        // Watch for changes to the World Info editor select (select2-backed)
        const worldEditorSelect = document.querySelector('#world_editor_select');
        if (worldEditorSelect) {
            Logger.debug('[UIManager] Found world_editor_select element');
            worldEditorSelect.addEventListener('change', () => {
                Logger.info('[Event] World Info editor select changed');
                this._readyToHighlight = true;
                if (this.isPanelOpen) {
                    setTimeout(() => {
                        this._runTest();
                    }, 100);
                }
            });
        } else {
            Logger.warn('[UIManager] World Info editor select element not found');
        }
        
        // Listen to SillyTavern events if available
        if (this.context?.eventSource && this.context?.event_types) {
            Logger.debug('[UIManager] Setting up SillyTavern event listeners');
            
            // Listen for world info events
            if (this.context.event_types.WORLDINFO_SETTINGS_UPDATED) {
                this.context.eventSource.on(this.context.event_types.WORLDINFO_SETTINGS_UPDATED, () => {
                    Logger.info('[Event] WORLDINFO_SETTINGS_UPDATED');
                    if (this.isPanelOpen) {
                        setTimeout(() => this._runTest(), 100);
                    }
                });
            }
            
            if (this.context.event_types.WORLDINFO_FORCE_ACTIVATE) {
                this.context.eventSource.on(this.context.event_types.WORLDINFO_FORCE_ACTIVATE, () => {
                    Logger.info('[Event] WORLDINFO_FORCE_ACTIVATE');
                });
            }
        }
        
        // Also watch for the world editor popup
        const observer = new MutationObserver((mutations) => {
            if (!this.isPanelOpen) return;
            
            for (const mutation of mutations) {
                if (mutation.type === 'childList') {
                    const hasPopupChange = Array.from(mutation.addedNodes).some(
                        node => node.id === 'world_editor_popup'
                    ) || Array.from(mutation.removedNodes).some(
                        node => node.id === 'world_editor_popup'
                    );
                    
                    if (hasPopupChange) {
                        Logger.info('[Event] World editor popup changed');
                        setTimeout(() => {
                            this._runTest();
                        }, 200);
                    }
                }
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
        Logger.debug('[UIManager] MutationObserver attached');
    }
}

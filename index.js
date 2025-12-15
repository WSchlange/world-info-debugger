/**
 * World Info Debugger Extension for SillyTavern
 * 
 * Allows users to test text against World Info entries and visualize which entries
 * are activated based on their keywords/triggers.
 */

import { DebuggerCore } from './core/DebuggerCore.js';
import { UIManager } from './managers/UIManager.js';
import { Logger } from './utils/logger.js';

(async () => {
    const context = SillyTavern?.getContext();
    
    if (!context) {
        console.error('[World Info Debugger] SillyTavern context not available');
        return;
    }
    
    Logger.info('Initializing World Info Debugger extension...');
    
    // Initialize core components
    const debuggerCore = new DebuggerCore(context);
    const uiManager = new UIManager(debuggerCore, context);
    
    // Initialize UI
    uiManager.init();
    
    Logger.info('World Info Debugger initialized successfully');
})();

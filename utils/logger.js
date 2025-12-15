/**
 * Logger utility for World Info Debugger
 */
const PREFIX = '[WI-Debugger]';

export const Logger = {
    info: (...args) => console.log(PREFIX, ...args),
    warn: (...args) => console.warn(PREFIX, ...args),
    error: (...args) => console.error(PREFIX, ...args),
    debug: (...args) => console.debug(PREFIX, ...args),
};

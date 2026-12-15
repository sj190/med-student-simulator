/// <reference types="vite/client" />

/** Set per build in vite.config.ts; used to fetch fresh maps and tiles after an update. */
declare const __BUILD__: string;
/** The git commit the build was made from (vite.config.ts); attached to feedback reports. */
declare const __COMMIT__: string;
